import type { Attempt } from '../../shared/api/types'
import { QUESTION_TYPE_NAMES } from '../../shared/config/labels'
import { skillInfo } from '../../shared/config/skills'

export function attemptTitle(a: Pick<Attempt, 'skill' | 'testTitle' | 'questionType'>) {
  if (a.questionType) return `${skillInfo(a.skill).name}: ${QUESTION_TYPE_NAMES[a.questionType]}`
  return a.testTitle ?? skillInfo(a.skill).name
}
