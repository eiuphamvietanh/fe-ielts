import listeningJson from '../../samples/listening.json'
import readingJson from '../../samples/reading.json'
import { toStudentSections } from '../features/admin/preview'
import type { Attempt, GroupView, QuestionType, Skill, TestRequest } from '../shared/api/types'

export const readingTest = readingJson as unknown as TestRequest
export const listeningTest = listeningJson as unknown as TestRequest

/** An attempt on a whole sample test. Together the two samples use every question type. */
export function makeAttempt(skill: Skill, changes: Partial<Attempt> = {}): Attempt {
  const test = skill === 'READING' ? readingTest : listeningTest
  return {
    id: 7,
    skill,
    scope: 'FULL_TEST',
    mode: 'PRACTICE',
    status: 'IN_PROGRESS',
    testId: 1,
    testTitle: test.title,
    sectionId: null,
    questionType: null,
    startedAt: '2026-01-01T10:00:00Z',
    deadline: null,
    serverTime: '2026-01-01T10:00:00Z',
    submittedAt: null,
    sections: toStudentSections(test.sections, { id: 1, title: test.title }),
    ...changes,
  }
}

export function findGroup(skill: Skill, type: QuestionType, format?: GroupView['answerFormat']): GroupView {
  const group = makeAttempt(skill)
    .sections.flatMap((s) => s.groups)
    .find((g) => g.questionType === type && (!format || g.answerFormat === format))
  if (!group) throw new Error(`No ${type} in the ${skill} sample`)
  return group
}
