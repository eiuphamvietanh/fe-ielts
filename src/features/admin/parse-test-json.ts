import type {
  AnswerFormat,
  GroupDto,
  Option,
  Paragraph,
  QuestionDto,
  QuestionType,
  SectionDto,
  Skill,
  TestRequest,
} from '../../shared/api/types'
import { TYPE_RULES } from './type-rules'

export type ParsedTest = { test: TestRequest; errors: [] } | { test: null; errors: string[] }

/**
 * Checks pasted JSON before it reaches the server, which gives no useful message for a misspelled question
 * type and ignores misspelled field names. Whether the test is complete is left to the publish check.
 */
export function parseTestJson(source: string): ParsedTest {
  let value: unknown
  try {
    value = JSON.parse(source)
  } catch (error) {
    return { test: null, errors: [`This is not valid JSON. ${(error as Error).message}`] }
  }
  const reader = new Reader()
  const test = readTest(reader, value)
  return reader.errors.length > 0 ? { test: null, errors: reader.errors } : { test, errors: [] }
}

type Fields = Record<string, unknown>

class Reader {
  readonly errors: string[] = []

  fail(path: string, message: string) {
    this.errors.push(path ? `${path}: ${message}` : message)
  }

  object(value: unknown, path: string, allowed: string[]): Fields {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      this.fail(path, 'must be an object')
      return {}
    }
    for (const key of Object.keys(value)) {
      if (!allowed.includes(key)) this.fail(path, `unknown field "${key}"`)
    }
    return value as Fields
  }

  text(fields: Fields, key: string, path: string, max: number): string | null {
    const value = fields[key] ?? null
    if (value === null) return null
    if (typeof value !== 'string') this.fail(`${path}.${key}`, 'must be text')
    else if (value.length > max) this.fail(`${path}.${key}`, `must be at most ${max} characters`)
    else return value
    return null
  }

  url(fields: Fields, key: string, path: string): string | null {
    const value = this.text(fields, key, path, 500)
    if (value && !/^https?:\/\/.+/.test(value)) this.fail(`${path}.${key}`, 'must start with http:// or https://')
    return value
  }

  whole(fields: Fields, key: string, path: string, min: number, max = Number.MAX_SAFE_INTEGER): number | null {
    const value = fields[key] ?? null
    if (value === null) return null
    if (typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max) return value
    this.fail(`${path}.${key}`, max < 1000 ? `must be a whole number from ${min} to ${max}` : `must be a whole number from ${min}`)
    return null
  }

  flag(fields: Fields, key: string, path: string): boolean {
    const value = fields[key] ?? false
    if (typeof value !== 'boolean') this.fail(`${path}.${key}`, 'must be true or false')
    return value === true
  }

  choice<T extends string>(fields: Fields, key: string, path: string, allowed: readonly T[]): T {
    const value = fields[key]
    if (!allowed.includes(value as T)) {
      const given = value === undefined ? 'is missing' : `"${String(value)}" is not valid`
      this.fail(path ? `${path}.${key}` : key, `${given}. Use one of: ${allowed.join(', ')}`)
      return allowed[0]
    }
    return value as T
  }

  list<T>(fields: Fields, key: string, path: string, read: (item: unknown, path: string) => T): T[] {
    const value = fields[key] ?? []
    const at = path ? `${path}.${key}` : key
    if (!Array.isArray(value)) {
      this.fail(at, 'must be a list')
      return []
    }
    return value.map((item, i) => read(item, `${at}[${i}]`))
  }
}

const SKILLS: Skill[] = ['READING', 'LISTENING']
const FORMATS: AnswerFormat[] = ['TEXT', 'SINGLE_CHOICE', 'MULTI_CHOICE']

function readTest(r: Reader, value: unknown): TestRequest {
  const fields = r.object(value, '', ['title', 'skill', 'sections'])
  const title = r.text(fields, 'title', 'test', 200)
  if (!title?.trim()) r.fail('title', 'is missing')
  const skill = r.choice(fields, 'skill', '', SKILLS)
  const sections = r.list(fields, 'sections', '', (item, path) => readSection(r, item, path, skill))
  if (sections.length > 4) r.fail('sections', 'a test has at most 4')
  return { title: title ?? '', skill, sections }
}

function readSection(r: Reader, value: unknown, path: string, skill: Skill): SectionDto {
  const fields = r.object(value, path, ['title', 'audioUrl', 'transcript', 'paragraphs', 'groups'])
  return {
    title: r.text(fields, 'title', path, 200),
    audioUrl: r.url(fields, 'audioUrl', path),
    transcript: r.text(fields, 'transcript', path, 50_000),
    paragraphs: r.list(fields, 'paragraphs', path, (item, at): Paragraph => {
      const p = r.object(item, at, ['label', 'text'])
      return { label: r.text(p, 'label', at, 5), text: r.text(p, 'text', at, 20_000) }
    }),
    groups: r.list(fields, 'groups', path, (item, at) => readGroup(r, item, at, skill)),
  }
}

function readGroup(r: Reader, value: unknown, path: string, skill: Skill): GroupDto {
  const fields = r.object(value, path, [
    ...['questionType', 'answerFormat', 'instructions', 'firstNumber', 'lastNumber', 'optionReuse', 'maxWords'],
    ...['numberAllowed', 'imageUrl', 'template', 'audioStart', 'audioEnd', 'options', 'questions'],
  ])
  const questionType = r.choice(fields, 'questionType', path, Object.keys(TYPE_RULES) as QuestionType[])
  const answerFormat = r.choice(fields, 'answerFormat', path, FORMATS)
  if (fields.questionType === questionType) {
    const rule = TYPE_RULES[questionType]
    if (!rule.skills.includes(skill)) r.fail(path, `${questionType} is not a ${skill} question type`)
    if (fields.answerFormat === answerFormat && !rule.formats.includes(answerFormat)) {
      r.fail(path, `${questionType} cannot use the answer format ${answerFormat}`)
    }
  }
  return {
    questionType,
    answerFormat,
    instructions: r.text(fields, 'instructions', path, 5000),
    firstNumber: r.whole(fields, 'firstNumber', path, 1, 40),
    lastNumber: r.whole(fields, 'lastNumber', path, 1, 40),
    optionReuse: r.flag(fields, 'optionReuse', path),
    maxWords: r.whole(fields, 'maxWords', path, 0, 10),
    numberAllowed: r.flag(fields, 'numberAllowed', path),
    imageUrl: r.url(fields, 'imageUrl', path),
    template: r.text(fields, 'template', path, 20_000),
    audioStart: r.whole(fields, 'audioStart', path, 0),
    audioEnd: r.whole(fields, 'audioEnd', path, 0),
    options: readOptions(r, fields, path),
    questions: r.list(fields, 'questions', path, (item, at) => readQuestion(r, item, at)),
  }
}

function readOptions(r: Reader, fields: Fields, path: string): Option[] {
  return r.list(fields, 'options', path, (item, at) => {
    const o = r.object(item, at, ['key', 'text'])
    const key = r.text(o, 'key', at, 10)
    if (!key?.trim()) r.fail(`${at}.key`, 'is missing')
    return { key: key ?? '', text: r.text(o, 'text', at, 1000) }
  })
}

function readQuestion(r: Reader, value: unknown, path: string): QuestionDto {
  const fields = r.object(value, path, [
    ...['number', 'prompt', 'options', 'acceptedAnswers', 'explanation', 'evidenceQuote', 'evidenceParagraph'],
    ...['evidenceStart', 'evidenceEnd', 'wrongOptionReasons', 'anyOrderSet'],
  ])
  const number = r.whole(fields, 'number', path, 1, 40)
  if ((fields.number ?? null) === null) r.fail(`${path}.number`, 'is missing')
  const reasons = fields.wrongOptionReasons ?? {}
  const wrongOptionReasons: Record<string, string> = {}
  if (typeof reasons !== 'object' || Array.isArray(reasons)) {
    r.fail(`${path}.wrongOptionReasons`, 'must be an object such as {"B": "Why B is wrong"}')
  } else {
    for (const key of Object.keys(reasons as Fields)) {
      const reason = r.text(reasons as Fields, key, `${path}.wrongOptionReasons`, 2000)
      if (reason) wrongOptionReasons[key] = reason
    }
  }
  return {
    number: number ?? 1,
    prompt: r.text(fields, 'prompt', path, 2000),
    options: readOptions(r, fields, path),
    acceptedAnswers: r.list(fields, 'acceptedAnswers', path, (item, at) => {
      if (typeof item === 'string' && item.trim() && item.length <= 200) return item
      r.fail(at, 'must be text of 1 to 200 characters')
      return ''
    }),
    explanation: r.text(fields, 'explanation', path, 5000),
    evidenceQuote: r.text(fields, 'evidenceQuote', path, 5000),
    evidenceParagraph: r.text(fields, 'evidenceParagraph', path, 5),
    evidenceStart: r.whole(fields, 'evidenceStart', path, 0),
    evidenceEnd: r.whole(fields, 'evidenceEnd', path, 0),
    wrongOptionReasons,
    anyOrderSet: r.whole(fields, 'anyOrderSet', path, 0),
  }
}
