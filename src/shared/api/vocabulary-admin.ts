import { query, request } from './client'
import type { AdminDeck, DeckRequest, DeckStatus, ImportResult, Page, Word, WordRequest } from './types'

// Reading needs VOCABULARY_VIEW. Changing needs VOCABULARY_MANAGE, and is a 403 without it.

type Paging = { page?: number; size?: number }

export const getAdminWords = (params: { search?: string } & Paging) =>
  request<Page<Word>>(`/api/admin/words${query(params)}`)
export const getAdminWord = (id: number) => request<Word>(`/api/admin/words/${id}`)
export const createWord = (body: WordRequest) => request<Word>('/api/admin/words', { method: 'POST', body })
/** Replaces the whole word, so send every meaning. */
export const updateWord = (id: number, body: WordRequest) =>
  request<Word>(`/api/admin/words/${id}`, { method: 'PUT', body })
export const deleteWord = (id: number) => request<void>(`/api/admin/words/${id}`, { method: 'DELETE' })
/** All or nothing. The server checks each row, so rows are sent as they were written. */
export const importWords = (body: { deckId: number | null; words: unknown[] }) =>
  request<ImportResult>('/api/admin/words/import', { method: 'POST', body })

export const getAdminDecks = (params: { status?: DeckStatus | '' } & Paging) =>
  request<Page<AdminDeck>>(`/api/admin/decks${query(params)}`)
export const getAdminDeck = (id: number) => request<AdminDeck>(`/api/admin/decks/${id}`)
export const createDeck = (body: DeckRequest) => request<AdminDeck>('/api/admin/decks', { method: 'POST', body })
export const updateDeck = (id: number, body: DeckRequest) =>
  request<AdminDeck>(`/api/admin/decks/${id}`, { method: 'PUT', body })
export const deleteDeck = (id: number) => request<void>(`/api/admin/decks/${id}`, { method: 'DELETE' })
export const publishDeck = (id: number) => request<AdminDeck>(`/api/admin/decks/${id}/publish`, { method: 'POST' })
export const unpublishDeck = (id: number) => request<AdminDeck>(`/api/admin/decks/${id}/unpublish`, { method: 'POST' })
export const getAdminDeckWords = (id: number, params: Paging) =>
  request<Page<Word>>(`/api/admin/decks/${id}/words${query(params)}`)
/** Adds to the end of the deck. */
export const addDeckWords = (id: number, wordIds: number[]) =>
  request<AdminDeck>(`/api/admin/decks/${id}/words`, { method: 'POST', body: { wordIds } })
/** Needs every word of the deck, in the new order. */
export const reorderDeckWords = (id: number, wordIds: number[]) =>
  request<AdminDeck>(`/api/admin/decks/${id}/words`, { method: 'PUT', body: { wordIds } })
export const removeDeckWord = (id: number, wordId: number) =>
  request<void>(`/api/admin/decks/${id}/words/${wordId}`, { method: 'DELETE' })
