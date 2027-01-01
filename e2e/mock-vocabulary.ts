import type { AdminDeck, MyWord, Rating, ReviewState, Word, WordRequest } from '../src/shared/api/types.ts'

type Reply = { status: number; body?: unknown }
type Deck = AdminDeck & { wordIds: number[] }

const DAILY_LIMIT = 20
const MINUTE = 60_000
const PARTS = ['NOUN', 'VERB', 'ADJECTIVE', 'ADVERB', 'PRONOUN', 'PREPOSITION', 'CONJUNCTION', 'DETERMINER', 'INTERJECTION', 'PHRASE']
/** Made-up waits. The real ones come from the server's scheduler. */
const AFTER: Record<Rating, { state: ReviewState; minutes: number }> = {
  AGAIN: { state: 'LEARNING', minutes: 1 },
  HARD: { state: 'LEARNING', minutes: 6 },
  GOOD: { state: 'LEARNING', minutes: 10 },
  EASY: { state: 'REVIEW', minutes: 16 * 24 * 60 },
}

/** The vocabulary part of the mock backend: dictionary, decks, one student's words, reviews and the admin side. */
export class MockVocabulary {
  words: Word[] = []
  decks: Deck[] = []
  mine: MyWord[] = []
  reviews: { rating: Rating; at: number }[] = []
  learnedToday = 0
  private readonly now: () => number

  constructor(now: () => number) {
    this.now = now
    for (const word of ['hive', 'hived', 'honey', 'meadow', 'pollen']) this.add(word)
    this.decks.push({ ...this.deck(1, 'Bee words'), status: 'PUBLISHED', wordIds: [1, 3, 4], wordCount: 3 })
  }

  respond(method: string, url: URL, body: unknown): Reply | null {
    const path = url.pathname
    if (!/^\/api\/(admin\/(words|decks)|vocabulary)/.test(path)) return null
    const [first, second] = [...path.matchAll(/\/(\d+)/g)].map((m) => Number(m[1]))
    const param = (name: string) => url.searchParams.get(name) ?? ''
    const page = (items: unknown[]) => {
      const [number, size] = [Number(param('page')), Number(param('size') || 20)]
      return ok({
        items: items.slice(number * size, (number + 1) * size),
        page: number,
        size,
        totalItems: items.length,
        totalPages: Math.ceil(items.length / size),
      })
    }
    const startsWith = (word: Word) => word.word.toLowerCase().startsWith(param('search').toLowerCase())
    const route = `${method} ${path.replace('/api/', '').replace(/\/\d+/g, '/:id')}`

    const word = this.words.find((w) => w.id === first)
    const saved = this.mine.find((m) => m.id === first)
    const deck = this.decks.find((d) => d.id === first)
    const wordsOf = (d: Deck) => d.wordIds.map((id) => this.words.find((w) => w.id === id)!)
    if (/words\/:id/.test(route) && !route.includes('decks') && !word) return missing('Word not found')
    if (/mine\/:id/.test(route) && !saved) return missing('This word is not in your vocabulary')
    if (/decks\/:id/.test(route) && !deck) return missing('Deck not found')

    switch (route) {
      case 'GET vocabulary/decks':
        return page(this.decks.filter((d) => d.status === 'PUBLISHED').map((d) => ({ ...d, savedCount: d.wordIds.filter((id) => this.has(id)).length })))
      case 'GET vocabulary/decks/:id/words':
        return page(wordsOf(deck!).map((w) => this.student(w)))
      case 'POST vocabulary/decks/:id/learn': {
        const left = DAILY_LIMIT - this.learnedToday
        if (left === 0) return conflict('You have learned 20 new words today. Come back tomorrow for more')
        const added = wordsOf(deck!)
          .filter((w) => !this.has(w.id))
          .slice(0, Math.min(Number(param('count')), left))
          .map((w) => this.save(w, { deckId: deck!.id }))
        this.learnedToday += added.length
        return ok({ added, remainingToday: DAILY_LIMIT - this.learnedToday })
      }
      case 'GET vocabulary/words':
        return page(this.words.filter(startsWith).map((w) => this.student(w)))
      case 'GET vocabulary/words/:id':
        return ok(this.student(word!))
      case 'GET vocabulary/mine':
        return page(
          this.mine.filter(
            (m) => startsWith(m.word) && (!param('state') || m.state === param('state')) && (!param('deckId') || m.deckId === Number(param('deckId'))),
          ),
        )
      case 'POST vocabulary/mine': {
        const { wordId, ...rest } = body as { wordId: number }
        if (this.has(wordId)) return conflict('This word is already in your vocabulary')
        return { status: 201, body: this.save(this.words.find((w) => w.id === wordId)!, rest) }
      }
      case 'GET vocabulary/mine/:id':
        return ok(saved)
      case 'PUT vocabulary/mine/:id': {
        const { note = null, context = null } = body as Partial<MyWord>
        return ok(Object.assign(saved!, { note, context }))
      }
      case 'DELETE vocabulary/mine/:id':
        this.mine = this.mine.filter((m) => m !== saved)
        return { status: 204 }
      case 'GET vocabulary/reviews': {
        const due = this.mine.filter((m) => this.isDue(m))
        return ok({ totalDue: due.length, items: due.slice(0, Number(param('size') || 20)) })
      }
      case 'POST vocabulary/mine/:id/reviews': {
        if (!this.isDue(saved!)) return conflict('This word is not due for review yet')
        const { rating } = body as { rating: Rating }
        const { state, minutes } = AFTER[rating]
        this.reviews.push({ rating, at: this.now() })
        return ok(Object.assign(saved!, { state, dueAt: this.iso(minutes * MINUTE), lastReviewAt: this.iso(), reviewCount: saved!.reviewCount + 1 }))
      }
      case 'GET vocabulary/statistics': {
        const count = (state: ReviewState) => this.mine.filter((m) => m.state === state).length
        const good = this.reviews.filter((r) => r.rating !== 'AGAIN').length
        return ok({
          total: this.mine.length,
          dueNow: this.mine.filter((m) => this.isDue(m)).length,
          byState: { NEW: count('NEW'), LEARNING: count('LEARNING'), REVIEW: count('REVIEW'), RELEARNING: count('RELEARNING') },
          reviewsToday: this.reviews.length,
          successRate: this.reviews.length === 0 ? null : Math.round((good * 1000) / this.reviews.length) / 10,
        })
      }

      case 'GET admin/words':
        return page(this.words.filter(startsWith))
      case 'POST admin/words': {
        const request = body as WordRequest
        if (this.same(request)) return conflict('This word already exists with this part of speech')
        return { status: 201, body: this.add(request.word, request) }
      }
      case 'GET admin/words/:id':
        return ok(word)
      case 'PUT admin/words/:id':
        return ok(Object.assign(word!, body))
      case 'DELETE admin/words/:id':
        if (this.has(first)) return conflict('A student has saved this word, so it cannot be deleted')
        this.words = this.words.filter((w) => w !== word)
        for (const d of this.decks) this.setWords(d, d.wordIds.filter((id) => id !== first))
        return { status: 204 }
      case 'POST admin/words/import':
        return this.import(body as { deckId: number | null; words: WordRequest[] })

      case 'GET admin/decks':
        return page(this.decks.filter((d) => !param('status') || d.status === param('status')))
      case 'POST admin/decks': {
        const created = { ...this.deck(Math.max(...this.decks.map((d) => d.id)) + 1, ''), ...(body as object) }
        this.decks.push(created)
        return { status: 201, body: created }
      }
      case 'GET admin/decks/:id':
        return ok(deck)
      case 'PUT admin/decks/:id':
        return ok(Object.assign(deck!, body))
      case 'DELETE admin/decks/:id':
        this.decks = this.decks.filter((d) => d !== deck)
        return { status: 204 }
      case 'POST admin/decks/:id/publish':
        if (deck!.wordIds.length === 0) return conflict('Add at least one word before publishing')
        return ok(Object.assign(deck!, { status: 'PUBLISHED' }))
      case 'POST admin/decks/:id/unpublish':
        return ok(Object.assign(deck!, { status: 'DRAFT' }))
      case 'GET admin/decks/:id/words':
        return page(wordsOf(deck!))
      case 'POST admin/decks/:id/words':
        this.setWords(deck!, [...new Set([...deck!.wordIds, ...(body as { wordIds: number[] }).wordIds])])
        return ok(deck)
      case 'PUT admin/decks/:id/words': {
        const { wordIds } = body as { wordIds: number[] }
        if (String([...wordIds].sort()) !== String([...deck!.wordIds].sort())) {
          return { status: 400, body: { message: 'Send every word in the deck exactly once' } }
        }
        this.setWords(deck!, wordIds)
        return ok(deck)
      }
      case 'DELETE admin/decks/:id/words/:id':
        if (deck!.status === 'PUBLISHED' && deck!.wordIds.length === 1) {
          return conflict('A published deck needs at least one word. Unpublish it first')
        }
        this.setWords(deck!, deck!.wordIds.filter((id) => id !== second))
        return { status: 204 }
    }
    return { status: 404, body: { message: `Not mocked: ${route}` } }
  }

  private import({ deckId, words }: { deckId: number | null; words: WordRequest[] }): Reply {
    const problems = words.flatMap((w, i) => [
      ...(w.word ? [] : [{ row: i + 1, message: 'word: must not be blank' }]),
      ...(PARTS.includes(w.partOfSpeech) ? [] : [{ row: i + 1, message: `partOfSpeech: must be one of [${PARTS.join(', ')}]` }]),
      ...(w.meanings?.length ? [] : [{ row: i + 1, message: 'meanings: must not be empty' }]),
    ])
    if (problems.length > 0) {
      return { status: 400, body: { message: 'Nothing was imported because some rows are invalid', problems } }
    }
    const old = words.filter((w) => this.same(w)).length
    const ids = words.map((w) => {
      const existing = this.same(w)
      return (existing ? Object.assign(existing, w) : this.add(w.word, w)).id
    })
    const deck = this.decks.find((d) => d.id === deckId)
    const fresh = ids.filter((id) => !deck?.wordIds.includes(id))
    if (deck) this.setWords(deck, [...deck.wordIds, ...fresh])
    return ok({ created: words.length - old, updated: old, addedToDeck: deck ? fresh.length : 0 })
  }

  private add(word: string, changes: Partial<Word> = {}): Word {
    const created: Word = {
      id: Math.max(0, ...this.words.map((w) => w.id)) + 1,
      word,
      partOfSpeech: 'NOUN',
      ipa: null,
      audioUrl: null,
      cefrLevel: 'B2',
      meanings: [{ definition: `The meaning of ${word}`, meaningVi: `nghĩa của ${word}`, example: null, synonyms: [], antonyms: [] }],
      createdAt: this.iso(),
      updatedAt: this.iso(),
      ...changes,
    }
    this.words.push(created)
    return created
  }

  /** Saved copies have ids from 501, so they are never the id of a word. */
  private save(word: Word, changes: Partial<MyWord>): MyWord {
    const saved: MyWord = {
      id: Math.max(500, ...this.mine.map((m) => m.id)) + 1,
      word,
      deckId: null,
      note: null,
      context: null,
      sectionId: null,
      createdAt: this.iso(),
      state: 'NEW',
      dueAt: this.iso(),
      lastReviewAt: null,
      reviewCount: 0,
      lapseCount: 0,
      ...changes,
    }
    this.mine.push(saved)
    return saved
  }

  private deck(id: number, name: string): Deck {
    return { id, name, description: null, status: 'DRAFT', wordCount: 0, createdAt: this.iso(), updatedAt: this.iso(), wordIds: [] }
  }

  private setWords(deck: Deck, wordIds: number[]) {
    deck.wordIds = wordIds
    deck.wordCount = wordIds.length
  }

  private has = (wordId: number) => this.mine.some((m) => m.word.id === wordId)
  private student = (word: Word) => ({ word, myWordId: this.mine.find((m) => m.word.id === word.id)?.id ?? null })
  private same = (w: WordRequest) => this.words.find((x) => x.word === w.word && x.partOfSpeech === w.partOfSpeech)
  private isDue = (saved: MyWord) => Date.parse(saved.dueAt) <= this.now()
  private iso = (plusMs = 0) => new Date(this.now() + plusMs).toISOString()
}

const ok = (body: unknown): Reply => ({ status: 200, body })
const conflict = (message: string): Reply => ({ status: 409, body: { message } })
const missing = (message: string): Reply => ({ status: 404, body: { message } })
