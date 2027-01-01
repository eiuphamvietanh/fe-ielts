import type { CefrLevel, PartOfSpeech, Word, WordRequest } from '../../shared/api/types'

/** Every field as text. Synonyms and antonyms have one word on each line. */
export type MeaningForm = { definition: string; meaningVi: string; example: string; synonyms: string; antonyms: string }
export type WordForm = {
  word: string
  partOfSpeech: PartOfSpeech | ''
  ipa: string
  audioUrl: string
  cefrLevel: CefrLevel | ''
  meanings: MeaningForm[]
}

export const EMPTY_MEANING: MeaningForm = { definition: '', meaningVi: '', example: '', synonyms: '', antonyms: '' }
export const EMPTY_WORD: WordForm = { word: '', partOfSpeech: '', ipa: '', audioUrl: '', cefrLevel: '', meanings: [EMPTY_MEANING] }

export const toWordForm = (word: Word): WordForm => ({
  word: word.word,
  partOfSpeech: word.partOfSpeech,
  ipa: word.ipa ?? '',
  audioUrl: word.audioUrl ?? '',
  cefrLevel: word.cefrLevel ?? '',
  meanings: word.meanings.map((m) => ({
    definition: m.definition,
    meaningVi: m.meaningVi ?? '',
    example: m.example ?? '',
    synonyms: m.synonyms.join('\n'),
    antonyms: m.antonyms.join('\n'),
  })),
})

const lines = (text: string) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

export const toWordRequest = (form: WordForm): WordRequest => ({
  word: form.word.trim(),
  partOfSpeech: form.partOfSpeech as PartOfSpeech, // the form does not submit without it
  ipa: form.ipa.trim() || null,
  audioUrl: form.audioUrl.trim() || null,
  cefrLevel: form.cefrLevel || null,
  meanings: form.meanings.map((m) => ({
    definition: m.definition.trim(),
    meaningVi: m.meaningVi.trim() || null,
    example: m.example.trim() || null,
    synonyms: lines(m.synonyms),
    antonyms: lines(m.antonyms),
  })),
})
