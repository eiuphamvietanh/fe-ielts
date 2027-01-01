import type {
  AdminTest,
  GroupDto,
  Option,
  QuestionDto,
  QuestionType,
  SectionDto,
  Skill,
  TestRequest,
} from '../../shared/api/types'
import { sharedOptions } from './preview'
import { optionOwner, TYPE_RULES, typesFor } from './type-rules'

const ROMAN = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii', 'xiii', 'xiv', 'xv']

export function nextOption(options: Option[], type: QuestionType): Option {
  const keys = type === 'MATCHING_HEADINGS' ? ROMAN : [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']
  const used = options.map((o) => o.key)
  return { key: keys.find((key) => !used.includes(key)) ?? '', text: '' }
}

const blankOptions = (count: number): Option[] => [...'ABCD'].slice(0, count).map((key) => ({ key, text: '' }))

export function newQuestion(number: number, group: Pick<GroupDto, 'questionType' | 'answerFormat'>, skill: Skill): QuestionDto {
  return {
    number,
    prompt: null,
    options: optionOwner(group) === 'question' ? blankOptions(skill === 'LISTENING' ? 3 : 4) : [],
    acceptedAnswers: [],
    explanation: null,
    evidenceQuote: null,
    evidenceParagraph: null,
    evidenceStart: null,
    evidenceEnd: null,
    wrongOptionReasons: {},
    anyOrderSet: null,
  }
}

export function newGroup(skill: Skill, firstNumber: number): GroupDto {
  const group: GroupDto = {
    questionType: typesFor(skill)[0],
    answerFormat: 'SINGLE_CHOICE',
    instructions: null,
    firstNumber: null,
    lastNumber: null,
    optionReuse: false,
    maxWords: null,
    numberAllowed: false,
    imageUrl: null,
    template: null,
    audioStart: null,
    audioEnd: null,
    options: [],
    questions: [],
  }
  return { ...group, questions: [newQuestion(firstNumber, group, skill)] }
}

export function newSection(skill: Skill): SectionDto {
  return {
    title: null,
    audioUrl: null,
    transcript: null,
    paragraphs: skill === 'READING' ? [{ label: 'A', text: null }] : [],
    groups: [],
  }
}

export const nextNumber = (sections: SectionDto[]) =>
  Math.min(40, Math.max(0, ...sections.flatMap((s) => s.groups.flatMap((g) => g.questions.map((q) => q.number)))) + 1)

/** Changes the type or format, and fits the rest of the group to it. */
export function changeType(group: GroupDto, change: Partial<GroupDto>, skill: Skill): GroupDto {
  const next = { ...group, ...change }
  const { formats } = TYPE_RULES[next.questionType]
  if (!formats.includes(next.answerFormat)) next.answerFormat = formats[0]
  if (optionOwner(next) === 'question') {
    next.questions = next.questions.map((q) =>
      q.options.length > 0 ? q : { ...q, options: newQuestion(q.number, next, skill).options },
    )
  }
  return next
}

export const toForm = (test: AdminTest): TestRequest => ({
  title: test.title,
  skill: test.skill,
  sections: test.sections,
})

const text = (value: string | null) => (value?.trim() ? value : null)

/**
 * What to send. Empty fields become null, and anything the chosen type does not use is left out, such as
 * options written before the type was changed. The form still shows them until the page is closed.
 */
export function toRequest(test: TestRequest): TestRequest {
  const listening = test.skill === 'LISTENING'
  return {
    title: test.title.trim(),
    skill: test.skill,
    sections: test.sections.map((s) => ({
      title: text(s.title),
      audioUrl: listening ? text(s.audioUrl) : null,
      transcript: listening ? text(s.transcript) : null,
      paragraphs: listening ? [] : s.paragraphs.map((p) => ({ label: text(p.label), text: text(p.text) })),
      groups: s.groups.map((g) => groupRequest(g, s, listening)),
    })),
  }
}

function groupRequest(g: GroupDto, section: SectionDto, listening: boolean): GroupDto {
  const owner = optionOwner(g)
  const typed = g.answerFormat === 'TEXT'
  const clean = (options: Option[]) => options.map((o) => ({ key: o.key.trim(), text: text(o.text) }))
  const numbers = g.questions.map((q) => q.number)
  return {
    questionType: g.questionType,
    answerFormat: g.answerFormat,
    instructions: text(g.instructions),
    firstNumber: numbers.length > 0 ? Math.min(...numbers) : null,
    lastNumber: numbers.length > 0 ? Math.max(...numbers) : null,
    optionReuse: !typed && g.optionReuse,
    maxWords: typed ? g.maxWords : null,
    numberAllowed: typed && g.numberAllowed,
    imageUrl: text(g.imageUrl),
    template: text(g.template),
    audioStart: listening ? g.audioStart : null,
    audioEnd: listening ? g.audioEnd : null,
    options: owner === 'group' ? clean(g.options) : [],
    questions: g.questions.map((q) => {
      const keys = answerKeys(g, q, section)
      return {
        number: q.number,
        prompt: text(q.prompt),
        options: owner === 'question' ? clean(q.options) : [],
        acceptedAnswers: q.acceptedAnswers.map((a) => a.trim()).filter(Boolean),
        explanation: text(q.explanation),
        evidenceQuote: text(q.evidenceQuote),
        evidenceParagraph: listening ? null : text(q.evidenceParagraph),
        evidenceStart: listening ? q.evidenceStart : null,
        evidenceEnd: listening ? q.evidenceEnd : null,
        wrongOptionReasons: typed
          ? {}
          : Object.fromEntries(
              Object.entries(q.wrongOptionReasons).filter(
                ([key, reason]) => reason.trim() && keys.includes(key) && !q.acceptedAnswers.includes(key),
              ),
            ),
        anyOrderSet: typed ? q.anyOrderSet : null,
      }
    }),
  }
}

/** The keys that can be the answer to a question that is not typed. */
export function answerKeys(group: GroupDto, question: QuestionDto, section: SectionDto): string[] {
  const options = optionOwner(group) === 'question' ? question.options : sharedOptions(group, section.paragraphs)
  return options.map((o) => o.key).filter(Boolean)
}

// ---- Finding the place a problem is about ----

/** Element ids in the editor: "edit-0" is the first section, "edit-0-1-2" the third question of its second group. */
export const placeId = (...indexes: number[]) => ['edit', ...indexes].join('-')
export const TOP = 'edit-top'

/** Publish problems are text such as "Question 9: explanation is missing". */
export function placeOfProblem(problem: string, sections: SectionDto[]): string {
  const sectionNumber = problem.match(/^Section (\d+):/)
  if (sectionNumber) return placeId(Number(sectionNumber[1]) - 1)
  const range = problem.match(/^Questions (\d+|null)-(\d+|null):/)
  const question = problem.match(/^Question (\d+):/)
  for (const [s, section] of sections.entries()) {
    for (const [g, group] of section.groups.entries()) {
      const numbers = group.questions.map((q) => q.number)
      if (range) {
        const first = numbers.length > 0 ? String(Math.min(...numbers)) : 'null'
        const last = numbers.length > 0 ? String(Math.max(...numbers)) : 'null'
        if (first === range[1] && last === range[2]) return placeId(s, g)
      }
      if (question && numbers.includes(Number(question[1]))) {
        return placeId(s, g, numbers.indexOf(Number(question[1])))
      }
    }
  }
  return TOP
}

/** Field errors have paths such as "sections[0].groups[1].questions[2].prompt". */
export function placeOfField(path: string): string {
  const match = path.match(/^sections\[(\d+)\](?:\.groups\[(\d+)\](?:\.questions\[(\d+)\])?)?/)
  return match ? placeId(...match.slice(1).filter((i) => i !== undefined).map(Number)) : TOP
}

export function describeField(path: string, sections: SectionDto[]): string {
  const [, s, g, q] = placeOfField(path).split('-').map(Number)
  const field = path.split('.').at(-1)
  const number = sections[s]?.groups[g]?.questions[q]?.number
  const where = [
    !Number.isNaN(s) && s !== undefined && `Section ${s + 1}`,
    g !== undefined && `group ${g + 1}`,
    number !== undefined && `question ${number}`,
  ].filter(Boolean)
  return [...where, field].join(', ')
}
