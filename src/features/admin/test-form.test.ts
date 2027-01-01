import type { AdminTest } from '../../shared/api/types'
import { listeningTest, readingTest } from '../../test/fixtures'
import { parseTestJson } from './parse-test-json'
import { toStudentSections } from './preview'
import { changeType, describeField, placeOfField, placeOfProblem, toForm, toRequest } from './test-form'

const copy = () => structuredClone(readingTest)

describe('toRequest', () => {
  it.each([readingTest, listeningTest])('sends a complete test back unchanged', (test) => {
    expect(toRequest(toForm({ ...test, id: 1 } as unknown as AdminTest))).toEqual(test)
  })

  it('turns empty fields into null, and drops what the chosen type does not use', () => {
    const test = copy()
    const choice = test.sections[0].groups[2]
    const typed = changeType(choice, { questionType: 'SHORT_ANSWER' }, 'READING')
    expect(typed.answerFormat).toBe('TEXT')
    typed.questions[0] = { ...typed.questions[0], prompt: '  ', acceptedAnswers: [' two ', ''] }
    test.sections[0].groups[2] = typed
    const sent = toRequest(test).sections[0].groups[2]
    expect(sent.questions[0]).toMatchObject({
      prompt: null,
      options: [],
      acceptedAnswers: ['two'],
      wrongOptionReasons: {},
    })
    expect(sent).toMatchObject({ firstNumber: 9, lastNumber: 10 })
  })
})

describe('finding problems in the form', () => {
  const { sections } = readingTest
  it.each([
    ['Test: missing question numbers [3]', 'edit-top'],
    ['Section 2: a paragraph has no text', 'edit-1'],
    ['Questions 5-8: instructions are missing', 'edit-0-1'],
    ['Question 10: explanation is missing', 'edit-0-2-1'],
    ['Something new: unknown', 'edit-top'],
  ])('links "%s" to %s', (problem, place) => expect(placeOfProblem(problem, sections)).toBe(place))

  it('links field errors', () => {
    expect(placeOfField('title')).toBe('edit-top')
    expect(placeOfField('sections[0].groups[1].imageUrl')).toBe('edit-0-1')
    expect(describeField('sections[0].groups[2].questions[1].prompt', sections)).toBe(
      'Section 1, group 3, question 10, prompt',
    )
    expect(describeField('title', sections)).toBe('title')
  })
})

describe('parseTestJson', () => {
  const errorsOf = (change: (test: Record<string, never> & ReturnType<typeof copy>) => void) => {
    const test = copy()
    change(test as never)
    return parseTestJson(JSON.stringify(test)).errors
  }

  it('accepts both samples and the short example in content.md', () => {
    expect(parseTestJson(JSON.stringify(readingTest))).toEqual({ test: readingTest, errors: [] })
    expect(parseTestJson(JSON.stringify(listeningTest)).errors).toEqual([])
    const short = { title: 'T', skill: 'LISTENING', sections: [{ groups: [{ questionType: 'NOTE_COMPLETION', answerFormat: 'TEXT' }] }] }
    expect(parseTestJson(JSON.stringify(short)).test?.sections[0].groups[0]).toMatchObject({
      optionReuse: false,
      numberAllowed: false,
      questions: [],
    })
  })

  it('reports broken JSON, and every wrong field with its place', () => {
    expect(parseTestJson('{"title": ').errors[0]).toMatch(/^This is not valid JSON/)
    expect(parseTestJson('[]').errors[0]).toBe('must be an object')
    expect(errorsOf((t) => (t.sections[0].groups[0].questionType = 'TRUE_FALSE' as never))[0]).toMatch(
      /^sections\[0\]\.groups\[0\]\.questionType: "TRUE_FALSE" is not valid/,
    )
    expect(errorsOf((t) => Object.assign(t.sections[0].groups[0].questions[0], { explanaton: 'x' }))).toEqual([
      'sections[0].groups[0].questions[0]: unknown field "explanaton"',
    ])
    expect(errorsOf((t) => (t.sections[0].groups[0].answerFormat = 'TEXT'))).toEqual([
      'sections[0].groups[0]: TRUE_FALSE_NOT_GIVEN cannot use the answer format TEXT',
    ])
    expect(errorsOf((t) => (t.sections[0].groups[0].questions[0].number = 41))).toEqual([
      'sections[0].groups[0].questions[0].number: must be a whole number from 1 to 40',
    ])
  })
})

it('never puts answers or explanations in what students see', () => {
  const text = JSON.stringify(toStudentSections(listeningTest.sections, { id: 1, title: 'T' }))
  expect(text).not.toMatch(/EXPLANATION|acceptedAnswers|evidence|transcript|wrongOption/)
})
