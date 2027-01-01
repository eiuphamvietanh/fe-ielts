import { query, request } from './client'
import type {
  DeckSummary,
  LearnResult,
  MyWord,
  Page,
  Rating,
  ReviewQueue,
  ReviewState,
  SaveWordRequest,
  StudentWord,
  VocabularyStatistics,
} from './types'

// Every call here is a 409 while the student has an exam running.
// `wordId` is a dictionary word. `myWordId` is the student's saved copy of it.

type Paging = { page?: number; size?: number }

export const getDecks = (params: Paging) => request<Page<DeckSummary>>(`/api/vocabulary/decks${query(params)}`)
export const getDeckWords = (deckId: number, page: number) =>
  request<Page<StudentWord>>(`/api/vocabulary/decks/${deckId}/words${query({ page })}`)
export const learnFromDeck = (deckId: number, count: number) =>
  request<LearnResult>(`/api/vocabulary/decks/${deckId}/learn${query({ count })}`, { method: 'POST' })

/** Words that start with the search. At most 60 searches a minute. */
export const searchWords = (params: { search: string } & Paging) =>
  request<Page<StudentWord>>(`/api/vocabulary/words${query(params)}`)
export const getWord = (wordId: number) => request<StudentWord>(`/api/vocabulary/words/${wordId}`)

export type MyWordFilter = { state?: ReviewState | ''; deckId?: string; search?: string }
export const getMyWords = (params: MyWordFilter & Paging) =>
  request<Page<MyWord>>(`/api/vocabulary/mine${query(params)}`)
export const getMyWord = (myWordId: number) => request<MyWord>(`/api/vocabulary/mine/${myWordId}`)
export const saveWord = (body: SaveWordRequest) => request<MyWord>('/api/vocabulary/mine', { method: 'POST', body })
/** Replaces both fields, so a missing one would be erased. */
export const editMyWord = (myWordId: number, body: { note: string | null; context: string | null }) =>
  request<MyWord>(`/api/vocabulary/mine/${myWordId}`, { method: 'PUT', body })
export const removeMyWord = (myWordId: number) =>
  request<void>(`/api/vocabulary/mine/${myWordId}`, { method: 'DELETE' })

export const getReviews = () => request<ReviewQueue>('/api/vocabulary/reviews?size=20')
export const reviewWord = (myWordId: number, rating: Rating) =>
  request<MyWord>(`/api/vocabulary/mine/${myWordId}/reviews`, { method: 'POST', body: { rating }, timeoutMs: 15_000 })
export const getStatistics = () => request<VocabularyStatistics>('/api/vocabulary/statistics')

/** Loads a whole list, 100 items at a time. */
export async function allPages<T>(load: (params: { page: number; size: number }) => Promise<Page<T>>): Promise<T[]> {
  const items: T[] = []
  for (let page = 0; ; page++) {
    const result = await load({ page, size: 100 })
    items.push(...result.items)
    if (page + 1 >= result.totalPages) return items
  }
}
