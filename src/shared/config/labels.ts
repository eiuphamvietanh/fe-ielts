import type { AttemptMode, AttemptScope, QuestionType, TestStatus, WrongReason } from '../api/types'

export const QUESTION_TYPE_NAMES: Record<QuestionType, string> = {
  MULTIPLE_CHOICE: 'Multiple choice',
  SENTENCE_COMPLETION: 'Sentence completion',
  SUMMARY_COMPLETION: 'Summary completion',
  NOTE_COMPLETION: 'Note completion',
  TABLE_COMPLETION: 'Table completion',
  FLOW_CHART_COMPLETION: 'Flow chart completion',
  SHORT_ANSWER: 'Short answer',
  TRUE_FALSE_NOT_GIVEN: 'True, False, Not Given',
  YES_NO_NOT_GIVEN: 'Yes, No, Not Given',
  MATCHING_INFORMATION: 'Matching information',
  MATCHING_HEADINGS: 'Matching headings',
  MATCHING_FEATURES: 'Matching features',
  MATCHING_SENTENCE_ENDINGS: 'Matching sentence endings',
  DIAGRAM_LABEL_COMPLETION: 'Diagram label completion',
  MATCHING: 'Matching',
  PLAN_MAP_DIAGRAM_LABELLING: 'Plan, map or diagram labelling',
  FORM_COMPLETION: 'Form completion',
}

export const SCOPE_NAMES: Record<AttemptScope, string> = {
  FULL_TEST: 'Full test',
  SECTION: 'One section',
  QUESTION_TYPE: 'Question type',
}

export const MODE_NAMES: Record<AttemptMode, string> = { EXAM: 'Exam', PRACTICE: 'Practice' }

export const STATUS_NAMES: Record<TestStatus, string> = {
  DRAFT: 'Draft',
  PUBLISHED: 'Published',
  ARCHIVED: 'Archived',
}

export const WRONG_REASONS: Record<WrongReason, string> = {
  BLANK: 'You left this blank.',
  OVER_WORD_LIMIT: 'Your answer is over the word limit.',
  INCORRECT: 'Your answer is incorrect.',
}

const dateTime = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
export const formatDate = (iso: string) => dateTime.format(new Date(iso))

/** 75 -> "1:15" */
export function formatSeconds(total: number) {
  const seconds = Math.max(0, Math.ceil(total))
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

/** "Question 4" or "Questions 4-7" */
export function questionRange(numbers: number[]) {
  if (numbers.length === 0) return 'Questions'
  const first = numbers[0]
  const last = numbers[numbers.length - 1]
  return first === last ? `Question ${first}` : `Questions ${first}-${last}`
}
