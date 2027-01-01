import type { GroupView, Option, QuestionType, QuestionView, SectionView } from '../../shared/api/types'

/** Answers by question id. Numbers repeat across tests in question type practice, ids never do. */
export type Answers = Record<number, string | null>

const RADIO_TYPES: QuestionType[] = [
  'MULTIPLE_CHOICE',
  'TRUE_FALSE_NOT_GIVEN',
  'YES_NO_NOT_GIVEN',
  'MATCHING_INFORMATION',
]
export const usesRadios = (group: GroupView) => RADIO_TYPES.includes(group.questionType)

export const optionsFor = (group: GroupView, question: QuestionView): Option[] =>
  question.options.length > 0 ? question.options : group.options

export const questionsOf = (sections: SectionView[]) => sections.flatMap((s) => s.groups.flatMap((g) => g.questions))

export const savedAnswers = (sections: SectionView[]): Answers =>
  Object.fromEntries(questionsOf(sections).map((q) => [q.id, q.answer]))

/** Questions that must always be saved in the same request: one list per "Choose TWO" group. */
export const saveUnits = (sections: SectionView[]) =>
  sections.flatMap((s) =>
    s.groups.flatMap((g) =>
      g.answerFormat === 'MULTI_CHOICE' ? [g.questions.map((q) => q.id)] : g.questions.map((q) => [q.id]),
    ),
  )

/** Spreads the chosen letters of a "Choose TWO" over its questions, one letter each. */
export function toggleLetter(group: GroupView, answers: Answers, letter: string): Answers {
  const chosen = group.questions.map((q) => answers[q.id]).filter((a): a is string => a != null)
  const next = chosen.includes(letter) ? chosen.filter((a) => a !== letter) : [...chosen, letter]
  if (next.length > group.questions.length) return {}
  const order = group.options.map((o) => o.key)
  next.sort((a, b) => order.indexOf(a) - order.indexOf(b))
  return Object.fromEntries(group.questions.map((q, i) => [q.id, next[i] ?? null]))
}
