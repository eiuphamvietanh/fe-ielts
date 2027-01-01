import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { mockApi, renderApp } from '../../test/render'
import { makeWord, pageOf } from '../../test/vocabulary'
import { parseWords } from './parse-words'

const DECK = {
  id: 3,
  name: 'Academic words',
  description: null,
  status: 'PUBLISHED',
  wordCount: 3,
  createdAt: '2026-01-01T09:00:00Z',
  updatedAt: '2026-01-01T09:00:00Z',
}
type Handlers = Parameters<typeof mockApi>[0]

function open(path: string, handlers: Handlers = {}) {
  const api = mockApi({
    'GET /api/admin/words': () => ({ body: pageOf([makeWord(1), makeWord(9)]) }),
    'GET /api/admin/decks': () => ({ body: pageOf([DECK]) }),
    'GET /api/admin/decks/3': () => ({ body: DECK }),
    'GET /api/admin/decks/3/words': () => ({ body: pageOf([makeWord(1), makeWord(2), makeWord(3)]) }),
    'GET /api/admin/tests': () => ({ status: 403 }),
    ...handlers,
  })
  return { api, ...renderApp(path) }
}
const write = (api: ReturnType<typeof mockApi>) => api.calls.findLast((c) => c.method !== 'GET')
const paste = async (value: unknown) => {
  await userEvent.click(await screen.findByLabelText('Or paste JSON'))
  await userEvent.paste(typeof value === 'string' ? value : JSON.stringify(value))
}

beforeEach(() => {
  document.cookie = 'XSRF-TOKEN=token'
})

describe('access', () => {
  it('opens vocabulary, and not tests, with only the vocabulary permission', async () => {
    open('/')
    await userEvent.click(screen.getByRole('button', { name: 'Menu' }))
    expect(await screen.findByRole('link', { name: 'Manage words' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Manage decks' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Manage tests' })).toBeNull()
  })

  it('is closed to students', async () => {
    open('/admin/words', { 'GET /api/admin/words': () => ({ status: 403 }) })
    expect(await screen.findByText('Your account cannot manage vocabulary.')).toBeInTheDocument()
  })
})

describe('word form', () => {
  it('reorders and adds meanings, and shows errors next to their fields', async () => {
    const word = makeWord(1, {
      meanings: [
        { definition: 'first', meaningVi: null, example: null, synonyms: ['a', 'b'], antonyms: [] },
        { definition: 'second', meaningVi: null, example: null, synonyms: [], antonyms: [] },
      ],
    })
    const { api } = open('/admin/words/1', {
      'GET /api/admin/words/1': () => ({ body: word }),
      'PUT /api/admin/words/1': () => ({ status: 400, body: { errors: { 'meanings[1].synonyms[1]': 'is too long' } } }),
    })
    await userEvent.click(await screen.findByRole('button', { name: 'Move meaning 2 up' }))
    await userEvent.click(screen.getByRole('button', { name: 'Add meaning' }))
    await userEvent.type(screen.getAllByLabelText('Definition')[2], 'third')
    await userEvent.click(screen.getByRole('button', { name: 'Save word' }))
    const second = await screen.findByRole('group', { name: 'Meaning 2' })
    await waitFor(() => expect(within(second).getByLabelText('Synonyms')).toHaveAccessibleDescription(/is too long/))
    expect(write(api)?.body).toMatchObject({
      word: 'word1',
      meanings: [{ definition: 'second', meaningVi: null }, { definition: 'first', synonyms: ['a', 'b'] }, { definition: 'third' }],
    })
  })

  it('explains that someone who can only view cannot change a word, and shows why one cannot be deleted', async () => {
    open('/admin/words/1', {
      'GET /api/admin/words/1': () => ({ body: makeWord(1) }),
      'PUT /api/admin/words/1': () => ({ status: 403 }),
      'DELETE /api/admin/words/1': () => ({ status: 409, body: { message: 'A student saved it' } }),
    })
    await userEvent.type(await screen.findByLabelText('Word or phrase'), 'x')
    await userEvent.click(screen.getByRole('button', { name: 'Save word' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('can view this, but cannot change it')
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    await userEvent.click(screen.getByRole('button', { name: 'Delete word' }))
    expect(await screen.findByText('A student saved it')).toBeInTheDocument()
  })
})

describe('deck', () => {
  it('loads every page before changing the order', async () => {
    const { api } = open('/admin/decks/3', {
      'GET /api/admin/decks/3/words': ({ path }) => ({
        body: path.includes('page=1')
          ? pageOf([makeWord(3)], { page: 1, totalPages: 2 })
          : pageOf([makeWord(1), makeWord(2)], { totalPages: 2 }),
      }),
      'PUT /api/admin/decks/3/words': () => ({ body: DECK }),
    })
    await userEvent.click(await screen.findByRole('button', { name: 'Move “word3” up' }))
    expect(screen.getByRole('button', { name: 'Move “word3” up' })).toHaveFocus()
    expect(screen.getByRole('button', { name: 'Remove “word1” from the deck' })).toBeDisabled()
    const position = screen.getByLabelText('Position of “word1”')
    await userEvent.clear(position)
    await userEvent.type(position, '3{Enter}')
    await userEvent.click(screen.getByRole('button', { name: 'Save order' }))
    await waitFor(() => expect(write(api)?.body).toEqual({ wordIds: [3, 2, 1] }))
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Save order' })).toBeNull())
  })

  it('goes back to the real list when the deck changed in the meantime', async () => {
    open('/admin/decks/3', {
      'PUT /api/admin/decks/3/words': () => ({ status: 400, body: { message: 'Send every word in the deck exactly once' } }),
    })
    await userEvent.click(await screen.findByRole('button', { name: 'Move “word1” down' }))
    await userEvent.click(screen.getByRole('button', { name: 'Save order' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Someone else changed this deck')
    expect(screen.queryByRole('button', { name: 'Save order' })).toBeNull()
  })

  it('shows why the last word of a published deck stays', async () => {
    const message = 'A published deck needs at least one word. Unpublish it first'
    open('/admin/decks/3', { 'DELETE /api/admin/decks/3/words/1': () => ({ status: 409, body: { message } }) })
    await userEvent.click(await screen.findByRole('button', { name: 'Remove “word1” from the deck' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(message)
  })
})

describe('import', () => {
  it('shows a preview and a warning first, then each problem by row', async () => {
    const rows = [
      { word: 'hive', partOfSpeech: 'NOUN', meanings: [{ definition: 'a home for bees' }] },
      { word: 'buzz', partOfSpeech: 'SOUND', cefrLevel: 'Z9', meanings: [] },
    ]
    const { api } = open('/admin/words/import?deck=3', {
      'POST /api/admin/words/import': () => ({
        status: 400,
        body: {
          message: 'Nothing was imported because some rows are invalid',
          problems: [
            { row: 2, message: 'partOfSpeech: must be one of [NOUN]' },
            { row: 2, message: 'meanings: must not be empty' },
          ],
        },
      }),
    })
    await paste(rows)
    await userEvent.click(screen.getByRole('button', { name: 'Preview' }))
    expect(screen.getByRole('region', { name: 'Preview' })).toHaveTextContent('a home for bees')
    expect(screen.getByText(/it is replaced completely/)).toBeInTheDocument()
    expect(write(api)).toBeUndefined()
    await userEvent.click(screen.getByRole('button', { name: 'Import 2 words' }))
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Nothing was imported')
    expect(within(alert).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Row 2 (buzz): partOfSpeech: must be one of [NOUN]',
      'Row 2 (buzz): meanings: must not be empty',
    ])
    expect(write(api)?.body).toEqual({ deckId: 3, words: rows })

    api.set('POST /api/admin/words/import', () => ({ body: { created: 1, updated: 1, addedToDeck: 2 } }))
    await userEvent.click(screen.getByRole('button', { name: 'Import 2 words' }))
    expect(await screen.findByText(/1 word created, 1 word replaced, 2 words added to “Academic words”/)).toBeInTheDocument()
  })

  it('does not claim that nothing was imported when the connection is lost', async () => {
    open('/admin/words/import', { 'POST /api/admin/words/import': () => 'offline' })
    await paste([{ word: 'hive' }])
    await userEvent.click(screen.getByRole('button', { name: 'Preview' }))
    await userEvent.click(screen.getByRole('button', { name: 'Import 1 word' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('may or may not be imported')
  })

  it('checks the shape of the JSON', () => {
    expect(parseWords('{ "words": [{ "word": "a" }] }').rows).toHaveLength(1)
    expect(parseWords('[').errors[0]).toContain('not valid JSON')
    expect(parseWords('{}').errors[0]).toContain('Expected a list')
    expect(parseWords('[]').errors[0]).toContain('empty')
    expect(parseWords('[{}, 5, { "meanings": "x" }]').errors).toEqual([
      'Row 2: must be an object in { }',
      'Row 3: "meanings" must be a list of objects',
    ])
    expect(parseWords(JSON.stringify(Array(501).fill({}))).errors[0]).toContain('501')
  })
})
