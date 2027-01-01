import type { MyWord, Page, Word } from '../shared/api/types'

/** Made-up dictionary words. */
export function makeWord(id: number, changes: Partial<Word> = {}): Word {
  return {
    id,
    word: `word${id}`,
    partOfSpeech: 'NOUN',
    ipa: null,
    audioUrl: null,
    cefrLevel: 'B2',
    meanings: [{ definition: `definition ${id}`, meaningVi: `nghĩa ${id}`, example: null, synonyms: [], antonyms: [] }],
    createdAt: '2026-01-01T09:00:00Z',
    updatedAt: '2026-01-01T09:00:00Z',
    ...changes,
  }
}

/** A saved copy. Its id is the word's id plus 500, so mixing the two up fails a test. */
export function makeMyWord(wordId: number, changes: Partial<MyWord> = {}): MyWord {
  return {
    id: wordId + 500,
    word: makeWord(wordId),
    deckId: null,
    note: null,
    context: null,
    sectionId: null,
    createdAt: '2026-01-01T09:00:00Z',
    state: 'NEW',
    dueAt: '2026-01-01T09:00:00Z',
    lastReviewAt: null,
    reviewCount: 0,
    lapseCount: 0,
    ...changes,
  }
}

export const pageOf = <T,>(items: T[], changes: Partial<Page<T>> = {}): Page<T> => ({
  items,
  page: 0,
  size: 20,
  totalItems: items.length,
  totalPages: 1,
  ...changes,
})
