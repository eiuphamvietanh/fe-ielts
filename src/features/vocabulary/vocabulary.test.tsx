import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { mockApi, renderApp } from '../../test/render'
import { makeMyWord, makeWord, pageOf } from '../../test/vocabulary'

const DECK = {
  id: 3,
  name: 'Academic words',
  description: 'Based on a list, CC BY-SA 4.0: https://creativecommons.org/licenses/by-sa/4.0/.',
  wordCount: 30,
  savedCount: 12,
}
const STATISTICS = {
  total: 12,
  dueNow: 4,
  byState: { NEW: 5, LEARNING: 1, REVIEW: 6, RELEARNING: 0 },
  reviewsToday: 9,
  successRate: 87.5,
}
type Handlers = Parameters<typeof mockApi>[0]

const open = (path: string, handlers: Handlers = {}) => {
  const api = mockApi({
    'GET /api/vocabulary/decks': () => ({ body: pageOf([DECK]) }),
    'GET /api/vocabulary/statistics': () => ({ body: STATISTICS }),
    'GET /api/vocabulary/decks/3/words': () => ({
      body: pageOf([
        { word: makeWord(1), myWordId: 501 },
        { word: makeWord(2), myWordId: null },
      ]),
    }),
    ...handlers,
  })
  return { api, ...renderApp(path) }
}
const count = (api: ReturnType<typeof mockApi>, path: string) => api.calls.filter((c) => c.path.startsWith(path)).length

beforeEach(() => {
  document.cookie = 'XSRF-TOKEN=token'
})

describe('home', () => {
  it('shows what is due, the statistics and the decks', async () => {
    open('/vocabulary')
    expect(await screen.findByText('4 words to review now')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Review' })).toHaveAttribute('href', '/vocabulary/review')
    expect(screen.getByText('87.5%')).toBeInTheDocument()
    expect(screen.getByText('Known')).toHaveTextContent('Known 6')
    expect(screen.getByText('12 of 30 words saved')).toBeInTheDocument()
  })

  it('suggests a deck when nothing is due', async () => {
    open('/vocabulary', {
      'GET /api/vocabulary/statistics': () => ({ body: { ...STATISTICS, dueNow: 0, successRate: null } }),
    })
    expect(await screen.findByRole('link', { name: 'Learn new words' })).toHaveAttribute('href', '/vocabulary/decks/3')
    expect(screen.getByText('No reviews yet')).toBeInTheDocument()
  })

  it('shows one message while an exam is running', async () => {
    const exam = () => ({ status: 409, body: { message: 'This is not available during your exam' } })
    open('/vocabulary', { 'GET /api/vocabulary/statistics': exam, 'GET /api/vocabulary/decks': exam })
    expect(await screen.findAllByText('This is not available during your exam')).toHaveLength(1)
  })
})

describe('deck', () => {
  it('finds the deck on a later page, and links the licence in its description', async () => {
    open('/vocabulary/decks/3', {
      'GET /api/vocabulary/decks': ({ path }) => ({
        body: path.includes('page=1')
          ? pageOf([DECK], { page: 1, totalPages: 2 })
          : pageOf([{ ...DECK, id: 1 }], { totalPages: 2 }),
      }),
    })
    expect(await screen.findByRole('heading', { name: 'Academic words' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /creativecommons/ })).toHaveAttribute(
      'href',
      'https://creativecommons.org/licenses/by-sa/4.0/',
    )
    expect(await screen.findByText('Saved')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save “word2”' })).toBeInTheDocument()
  })

  it('explains a deck that is not published', async () => {
    open('/vocabulary/decks/99')
    expect(await screen.findByRole('heading', { name: 'Deck not found' })).toBeInTheDocument()
  })

  it('learns words, then refreshes the progress', async () => {
    const { api } = open('/vocabulary/decks/3', {
      'POST /api/vocabulary/decks/3/learn': () => ({ body: { added: [makeMyWord(2)], remainingToday: 7 } }),
    })
    await userEvent.click(await screen.findByRole('button', { name: 'Learn new words' }))
    const dialog = screen.getByRole('dialog')
    expect(dialog).not.toHaveTextContent(/more from decks today/)
    expect(within(dialog).getByLabelText('How many words?')).toHaveValue(10)
    const before = count(api, '/api/vocabulary/decks?')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add words' }))
    expect(await within(dialog).findByText(/1 word added/)).toHaveTextContent('You can learn 7 more from decks today.')
    expect(within(dialog).getByRole('link', { name: 'Start reviewing' })).toBeInTheDocument()
    expect(api.calls.find((c) => c.method === 'POST')?.path).toBe('/api/vocabulary/decks/3/learn?count=10')
    await waitFor(() => expect(count(api, '/api/vocabulary/decks?')).toBeGreaterThan(before))
  })

  it('shows the daily limit, and a deck that is already complete', async () => {
    const limit = 'You have learned 20 new words today. Come back tomorrow for more'
    const { api } = open('/vocabulary/decks/3', {
      'POST /api/vocabulary/decks/3/learn': () => ({ status: 409, body: { message: limit } }),
    })
    await userEvent.click(await screen.findByRole('button', { name: 'Learn new words' }))
    await userEvent.click(screen.getByRole('button', { name: 'Add words' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(limit)
    api.set('POST /api/vocabulary/decks/3/learn', () => ({ body: { added: [], remainingToday: 20 } }))
    await userEvent.click(screen.getByRole('button', { name: 'Add words' }))
    expect(await screen.findByText(/already have every word/)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Start reviewing' })).toBeNull()
  })
})

describe('dictionary', () => {
  it('waits for a pause in typing, and ignores an old answer that arrives late', async () => {
    let late = () => {}
    const { api } = open('/vocabulary/search', {
      'GET /api/vocabulary/words': ({ path }) =>
        path.includes('search=dec&')
          ? new Promise((resolve) => (late = () => resolve({ body: pageOf([{ word: makeWord(1), myWordId: null }]) })))
          : { body: pageOf([{ word: makeWord(2), myWordId: null }]) },
    })
    const box = await screen.findByLabelText('Search for a word')
    await userEvent.type(box, 'dec')
    await waitFor(() => expect(count(api, '/api/vocabulary/words')).toBe(1))
    await userEvent.type(box, 'l')
    expect(await screen.findByRole('link', { name: 'word2' })).toBeInTheDocument()
    late()
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(screen.queryByRole('link', { name: 'word1' })).toBeNull()
  })

  it('asks for patience after too many searches', async () => {
    open('/vocabulary/search?q=de', { 'GET /api/vocabulary/words': () => ({ status: 429, body: { message: 'x' } }) })
    expect(await screen.findByText(/Wait a moment/)).toBeInTheDocument()
  })

  it('saves a word with a note, and shows a refusal', async () => {
    let myWordId: number | null = null
    const { api } = open('/vocabulary/search?q=word', {
      'GET /api/vocabulary/words': () => ({ body: pageOf([{ word: makeWord(1), myWordId }]) }),
      'POST /api/vocabulary/mine': () => ({ status: 400, body: { errors: { note: 'size must be at most 1000' } } }),
    })
    await userEvent.click(await screen.findByRole('button', { name: 'Save “word1”' }))
    await userEvent.type(screen.getByLabelText(/Your note/), 'remember')
    await userEvent.click(screen.getByRole('button', { name: 'Save word' }))
    expect(await screen.findByText('size must be at most 1000')).toBeInTheDocument()
    api.set('POST /api/vocabulary/mine', () => {
      myWordId = 501
      return { status: 201, body: makeMyWord(1) }
    })
    await userEvent.click(screen.getByRole('button', { name: 'Save word' }))
    expect(await screen.findByText('Saved')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(api.calls.findLast((c) => c.method === 'POST')?.body).toEqual({
      wordId: 1,
      note: 'remember',
      context: null,
      sectionId: null,
    })
  })
})

describe('word details', () => {
  const details: Handlers = {
    'GET /api/vocabulary/words/1': () => ({
      body: {
        word: makeWord(1, {
          ipa: '/wɜːd/',
          audioUrl: 'https://cdn.example.com/word.mp3',
          meanings: [{ definition: '<b>bold</b>', meaningVi: 'từ', example: 'An example.', synonyms: ['a', 'b'], antonyms: ['c'] }],
        }),
        myWordId: 501,
      },
    }),
    'GET /api/vocabulary/mine/501': () => ({
      body: makeMyWord(1, { note: 'old note', context: 'The sentence.', state: 'REVIEW', dueAt: '2126-01-01T09:00:00Z' }),
    }),
  }

  it('shows everything as plain text', async () => {
    open('/vocabulary/words/1', details)
    expect(await screen.findByText('<b>bold</b>')).toBeInTheDocument()
    expect(screen.getByText(/a, b/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Listen to “word1”' })).toBeInTheDocument()
    expect(await screen.findByText('Known')).toBeInTheDocument()
    expect(screen.getByText(/Next review: 1 Jan 2126/)).toBeInTheDocument()
  })

  it('keeps the sentence when only the note changes', async () => {
    const { api } = open('/vocabulary/words/1', {
      ...details,
      'PUT /api/vocabulary/mine/501': ({ body }) => ({ body: makeMyWord(1, body as object) }),
    })
    const note = await screen.findByLabelText(/Your note/)
    await userEvent.clear(note)
    await userEvent.type(note, 'new note')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Changes saved.')).toBeInTheDocument()
    expect(api.calls.find((c) => c.method === 'PUT')?.body).toEqual({ note: 'new note', context: 'The sentence.' })
  })
})

describe('my words', () => {
  it('filters, names only published decks, and asks before removing', async () => {
    let items = [makeMyWord(1, { deckId: 3 }), makeMyWord(2, { deckId: 99 })]
    const { api, router } = open('/vocabulary/mine?state=NEW&page=0', {
      'GET /api/vocabulary/mine': () => ({ body: pageOf(items) }),
      'DELETE /api/vocabulary/mine/501': () => {
        items = items.slice(1)
        return { status: 204 }
      },
    })
    expect(await screen.findByText('From Academic words')).toBeInTheDocument()
    expect(screen.getAllByText(/^From /)).toHaveLength(1)
    await userEvent.selectOptions(screen.getByLabelText('Deck'), 'Academic words')
    await waitFor(() => expect(api.calls.at(-1)?.path).toBe('/api/vocabulary/mine?state=NEW&deckId=3&page=0'))
    expect(router.state.location.search).toBe('?state=NEW&deck=3')
    await userEvent.click(await screen.findByRole('button', { name: 'Remove “word1”' }))
    expect(screen.getByRole('dialog')).toHaveTextContent('whole review history')
    expect(api.calls.some((c) => c.method === 'DELETE')).toBe(false)
    await userEvent.click(screen.getByRole('button', { name: 'Remove word' }))
    await waitFor(() => expect(screen.queryByRole('link', { name: 'word1' })).toBeNull())
  })
})
