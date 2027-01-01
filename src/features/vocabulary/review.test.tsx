import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { MyWord } from '../../shared/api/types'
import { mockApi, renderApp } from '../../test/render'
import { makeMyWord } from '../../test/vocabulary'

const EXAM = { status: 409, body: { message: 'This is not available during your exam' } }
const queue = (...items: MyWord[]) => ({ body: { totalDue: items.length, items } })
const learning = (id: number) => makeMyWord(id, { state: 'LEARNING', dueAt: '2026-01-01T09:10:00Z' })

beforeEach(() => {
  document.cookie = 'XSRF-TOKEN=token'
})

/** Each item answers one GET /reviews. The last one repeats. */
function open(queues: { status?: number; body: unknown }[], handlers: Parameters<typeof mockApi>[0] = {}) {
  let n = 0
  const api = mockApi({
    'GET /api/vocabulary/reviews': () => queues[Math.min(n++, queues.length - 1)],
    'POST /api/vocabulary/mine/501/reviews': () => ({ body: learning(1) }),
    'POST /api/vocabulary/mine/502/reviews': () => ({ body: learning(2) }),
    ...handlers,
  })
  renderApp('/vocabulary/review')
  return api
}
const sent = (api: ReturnType<typeof mockApi>) => api.calls.filter((c) => c.method === 'POST').map((c) => [c.path, c.body])
const card = (word: string) => screen.findByRole('heading', { name: word })
const show = () => userEvent.click(screen.getByRole('button', { name: 'Show answer' }))

it('hides the answer first, and uses the id of the saved copy', async () => {
  const api = open([queue(makeMyWord(1, { context: 'I saw word1.', note: 'my note' }), makeMyWord(2)), queue()])
  await card('word1')
  expect(screen.getByText('I saw word1.')).toBeInTheDocument()
  expect(screen.queryByText('definition 1')).toBeNull()
  expect(screen.queryByText('my note')).toBeNull()
  await show()
  expect(screen.getByText('nghĩa 1')).toBeInTheDocument()
  expect(screen.getByText('my note')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: /Good/ }))
  await card('word2')
  expect(screen.queryByText('definition 2')).toBeNull()
  expect(sent(api)).toEqual([['/api/vocabulary/mine/501/reviews', { rating: 'GOOD' }]])
})

it('disables the ratings while one is being sent', async () => {
  let finish = () => {}
  const api = open([queue(makeMyWord(1), makeMyWord(2))], {
    'POST /api/vocabulary/mine/501/reviews': () =>
      new Promise((resolve) => (finish = () => resolve({ body: learning(1) }))),
  })
  await card('word1')
  await show()
  await userEvent.click(screen.getByRole('button', { name: /Hard/ }))
  for (const name of [/Again/, /Hard/, /Good/, /Easy/]) expect(screen.getByRole('button', { name })).toBeDisabled()
  await userEvent.keyboard('3')
  expect(sent(api)).toHaveLength(1)
  finish()
  await card('word2')
})

it('works with the keyboard', async () => {
  const api = open([queue(makeMyWord(1)), queue()])
  await card('word1')
  await userEvent.keyboard('3') // nothing before the answer is shown
  await userEvent.keyboard(' ')
  expect(screen.getByText('definition 1')).toBeInTheDocument()
  await userEvent.keyboard('1')
  await screen.findByText(/1 review finished/)
  expect(sent(api)).toEqual([['/api/vocabulary/mine/501/reviews', { rating: 'AGAIN' }]])
})

it('asks for more when the list runs out, then sums up with the time the server gave', async () => {
  open([queue(makeMyWord(1)), queue(learning(1)), queue()])
  await card('word1')
  await show()
  await userEvent.click(screen.getByRole('button', { name: /Again/ }))
  await screen.findByText('1 word reviewed')
  await show()
  await userEvent.click(screen.getByRole('button', { name: /Good/ }))
  expect(await screen.findByText(/2 reviews finished/)).toBeInTheDocument()
  expect(screen.getByText(/The next one comes back at 1 Jan 2026/)).toBeInTheDocument()
})

it('shows an empty queue', async () => {
  open([queue()])
  expect(await screen.findByText('Nothing to review now')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Find words to learn' })).toHaveAttribute('href', '/vocabulary')
})

it('after a 409, goes on with a new list', async () => {
  open([queue(makeMyWord(1), makeMyWord(3)), queue(makeMyWord(2))], {
    'POST /api/vocabulary/mine/501/reviews': () => ({
      status: 409,
      body: { message: 'This word is not due for review yet' },
    }),
  })
  await card('word1')
  await show()
  await userEvent.click(screen.getByRole('button', { name: /Good/ }))
  await card('word2')
  expect(screen.getByRole('button', { name: 'Show answer' })).toBeInTheDocument()
})

it('stops with the message when the new list is a 409 too', async () => {
  open([queue(makeMyWord(1)), EXAM], { 'POST /api/vocabulary/mine/501/reviews': () => EXAM })
  await card('word1')
  await show()
  await userEvent.click(screen.getByRole('button', { name: /Good/ }))
  expect(await screen.findByText('This is not available during your exam')).toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: 'word1' })).toBeNull()
})

it('keeps the card and its answer when the connection is lost', async () => {
  const api = open([queue(makeMyWord(1), makeMyWord(2))], { 'POST /api/vocabulary/mine/501/reviews': () => 'offline' })
  await card('word1')
  await show()
  await userEvent.click(screen.getByRole('button', { name: /Good/ }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Your answer was not saved')
  expect(screen.getByText('definition 1')).toBeInTheDocument()
  api.set('POST /api/vocabulary/mine/501/reviews', () => ({ body: learning(1) }))
  fireEvent.click(screen.getByRole('button', { name: /Good/ }))
  await waitFor(() => expect(screen.getByRole('heading', { name: 'word2' })).toBeInTheDocument())
})
