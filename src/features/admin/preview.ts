import type { GroupDto, Option, Paragraph, QuestionType, SectionDto, SectionView } from '../../shared/api/types'

export const FIXED_VALUES: Partial<Record<QuestionType, string[]>> = {
  TRUE_FALSE_NOT_GIVEN: ['TRUE', 'FALSE', 'NOT GIVEN'],
  YES_NO_NOT_GIVEN: ['YES', 'NO', 'NOT GIVEN'],
}

/** The options a student gets for a group, worked out as the backend does it. */
export function sharedOptions(group: GroupDto, paragraphs: Paragraph[]): Option[] {
  if (group.answerFormat === 'TEXT') return []
  const keys =
    FIXED_VALUES[group.questionType] ??
    (group.questionType === 'MATCHING_INFORMATION' ? paragraphs.map((p) => p.label ?? '') : null)
  return group.options.length > 0 || !keys ? group.options : keys.map((key) => ({ key, text: null }))
}

/** Turns admin content into what students see, without answers. Drafts have no ids, so it numbers them. */
export function toStudentSections(sections: SectionDto[], test: { id: number; title: string }): SectionView[] {
  let id = 1
  return sections.map((section, index) => ({
    id: id++,
    testId: test.id,
    testTitle: test.title,
    order: index + 1,
    title: section.title,
    audioUrl: section.audioUrl,
    paragraphs: section.paragraphs,
    groups: section.groups.map((group) => ({
      id: id++,
      questionType: group.questionType,
      answerFormat: group.answerFormat,
      instructions: group.instructions,
      firstNumber: group.firstNumber,
      lastNumber: group.lastNumber,
      optionReuse: group.optionReuse,
      maxWords: group.maxWords,
      numberAllowed: group.numberAllowed,
      imageUrl: group.imageUrl,
      template: group.template,
      audioStart: group.audioStart,
      audioEnd: group.audioEnd,
      options: sharedOptions(group, section.paragraphs),
      questions: group.questions.map((q) => ({
        id: id++,
        number: q.number,
        prompt: q.prompt,
        options: q.options,
        answer: null,
      })),
    })),
  }))
}
