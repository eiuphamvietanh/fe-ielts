import type { AnswerFormat, GroupDto, QuestionType, Skill } from '../../shared/api/types'

type Rule = { skills: Skill[]; formats: AnswerFormat[] }

const BOTH: Skill[] = ['READING', 'LISTENING']
const WORD_LIST: AnswerFormat[] = ['TEXT', 'SINGLE_CHOICE']

/** The same table as QuestionType.java. */
export const TYPE_RULES: Record<QuestionType, Rule> = {
  MULTIPLE_CHOICE: { skills: BOTH, formats: ['SINGLE_CHOICE', 'MULTI_CHOICE'] },
  SENTENCE_COMPLETION: { skills: BOTH, formats: ['TEXT'] },
  SUMMARY_COMPLETION: { skills: BOTH, formats: WORD_LIST },
  NOTE_COMPLETION: { skills: BOTH, formats: WORD_LIST },
  TABLE_COMPLETION: { skills: BOTH, formats: WORD_LIST },
  FLOW_CHART_COMPLETION: { skills: BOTH, formats: WORD_LIST },
  SHORT_ANSWER: { skills: BOTH, formats: ['TEXT'] },
  TRUE_FALSE_NOT_GIVEN: { skills: ['READING'], formats: ['SINGLE_CHOICE'] },
  YES_NO_NOT_GIVEN: { skills: ['READING'], formats: ['SINGLE_CHOICE'] },
  MATCHING_INFORMATION: { skills: ['READING'], formats: ['SINGLE_CHOICE'] },
  MATCHING_HEADINGS: { skills: ['READING'], formats: ['SINGLE_CHOICE'] },
  MATCHING_FEATURES: { skills: ['READING'], formats: ['SINGLE_CHOICE'] },
  MATCHING_SENTENCE_ENDINGS: { skills: ['READING'], formats: ['SINGLE_CHOICE'] },
  DIAGRAM_LABEL_COMPLETION: { skills: ['READING'], formats: ['TEXT'] },
  MATCHING: { skills: ['LISTENING'], formats: ['SINGLE_CHOICE'] },
  PLAN_MAP_DIAGRAM_LABELLING: { skills: ['LISTENING'], formats: ['SINGLE_CHOICE'] },
  FORM_COMPLETION: { skills: ['LISTENING'], formats: WORD_LIST },
}

export const FORMAT_NAMES: Record<AnswerFormat, string> = {
  TEXT: 'Typed answer',
  SINGLE_CHOICE: 'One option',
  MULTI_CHOICE: 'Several options ("Choose TWO")',
}

export const typesFor = (skill: Skill) =>
  (Object.keys(TYPE_RULES) as QuestionType[]).filter((type) => TYPE_RULES[type].skills.includes(skill))

/** Who owns the option list. Some types have fixed answers, so nobody writes one. */
export function optionOwner(group: Pick<GroupDto, 'questionType' | 'answerFormat'>): 'group' | 'question' | 'none' {
  if (group.answerFormat === 'TEXT') return 'none'
  if (['TRUE_FALSE_NOT_GIVEN', 'YES_NO_NOT_GIVEN', 'MATCHING_INFORMATION'].includes(group.questionType)) return 'none'
  return group.questionType === 'MULTIPLE_CHOICE' && group.answerFormat === 'SINGLE_CHOICE' ? 'question' : 'group'
}

export const needsImage = (type: QuestionType) =>
  type === 'DIAGRAM_LABEL_COMPLETION' || type === 'PLAN_MAP_DIAGRAM_LABELLING'
