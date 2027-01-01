import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import type { Attempt } from '../../shared/api/types'
import { makeAttempt } from '../../test/fixtures'
import { mockApi, renderApp } from '../../test/render'

const EXAM = {
  mode: 'EXAM' as const,
  startedAt: '2026-01-01T10:00:00.000Z',
  serverTime: '2026-01-01T10:00:00.000Z',
  deadline: '2026-01-01T11:00:00.000Z',
}
const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))

/** A device clock that is a day wrong must not matter. */
function openExam(changes: Partial<Attempt> = {}, handlers: Parameters<typeof mockApi>[0] = {}) {
  vi.useFakeTimers({ now: new Date('2026-01-02T17:23:00Z') })
  let attempt = makeAttempt('READING', { ...EXAM, ...changes })
  const api = mockApi({
    'GET /api/attempts/7': () => ({ body: attempt }),
    'PUT /api/attempts/7/answers': () => ({ status: 204 }),
    'GET /api/attempts/7/result': () => ({ status: 409, body: { message: 'result page opened' } }),
    ...handlers,
  })
  const setAttempt = (next: Partial<Attempt>) => void (attempt = { ...attempt, ...next })
  return { ...renderApp('/attempts/7'), api, setAttempt }
}
const writes = (api: ReturnType<typeof mockApi>) =>
  api.calls.filter((c) => c.method !== 'GET').map((c) => c.path.replace('/api/attempts/7/', ''))

beforeEach(() => {
  document.cookie = 'XSRF-TOKEN=token'
})

describe('exam mode', () => {
  it('counts down by the server clock, warns at 10 and 5 minutes, and has no submit button', async () => {
    openExam()
    await pass(100)
    expect(screen.getByRole('timer')).toHaveTextContent(/^(60:00|59:59)$/)
    expect(screen.queryByRole('button', { name: /submit/i })).toBeNull()
    vi.setSystemTime(new Date('2030-01-01')) // changing the device clock changes nothing
    await pass(49 * 60_000)
    expect(screen.queryByText(/minutes left/)).toBeNull()
    await pass(61_000)
    expect(screen.getByText('Less than 10 minutes left')).toBeInTheDocument()
    await pass(5 * 60_000)
    expect(screen.getByText('Less than 5 minutes left')).toBeInTheDocument()
  })

  it('locks the inputs, saves the last answer, then submits when time runs out', async () => {
    const submit = vi.fn()
    const { api, router, setAttempt } = openExam(
      { deadline: '2026-01-01T10:00:10.000Z' },
      {
        'POST /api/attempts/7/submit': () => {
          submit()
          setAttempt({ status: 'SUBMITTED' })
          return { body: {} }
        },
      },
    )
    await pass(9700)
    fireEvent.change(screen.getByRole('textbox', { name: 'Question 5' }), { target: { value: 'wind' } })
    await pass(600)
    expect(writes(api)).toEqual(['answers', 'submit'])
    await pass(100)
    expect(router.state.location.pathname).toBe('/attempts/7/result')
  })

  it('keeps the inputs locked and tries again when the server cannot be reached', async () => {
    const { api } = openExam({ deadline: '2026-01-01T10:00:02.000Z' }, { 'POST /api/attempts/7/submit': () => 'offline' })
    await pass(2500)
    expect(screen.getByRole('textbox', { name: 'Question 5' })).toBeDisabled()
    await pass(3000)
    expect(screen.getByText(/we will keep trying/)).toBeInTheDocument()
    expect(writes(api).filter((w) => w === 'submit').length).toBeGreaterThan(1)
  })

  it('submits again when the server says it is still too early', async () => {
    let tries = 0
    const { router, setAttempt } = openExam(
      { deadline: '2026-01-01T10:00:02.000Z' },
      {
        'POST /api/attempts/7/submit': () => {
          if (++tries === 1) return { status: 409, body: { message: 'An exam cannot be submitted early' } }
          setAttempt({ status: 'SUBMITTED' })
          return { body: {} }
        },
      },
    )
    await pass(2500)
    expect(tries).toBe(1)
    await pass(1500)
    expect(tries).toBe(2)
    expect(router.state.location.pathname).toBe('/attempts/7/result')
  })

  it('opens the result when a save returns 409', async () => {
    const { router, setAttempt } = openExam(
      {},
      {
        'PUT /api/attempts/7/answers': () => {
          setAttempt({ status: 'SUBMITTED' })
          return { status: 409, body: { message: 'This attempt has ended' } }
        },
      },
    )
    await pass(100)
    fireEvent.change(screen.getByRole('textbox', { name: 'Question 5' }), { target: { value: 'x' } })
    await pass(1500)
    expect(router.state.location.pathname).toBe('/attempts/7/result')
  })

  it('asks before quitting', async () => {
    const { api, router } = openExam({}, { 'POST /api/attempts/7/quit': () => ({ status: 204 }) })
    await pass(100)
    fireEvent.click(screen.getByRole('button', { name: 'Quit exam' }))
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveTextContent('no score')
    expect(writes(api)).toEqual([])
    fireEvent.click(within(dialog).getByRole('button', { name: 'Quit exam' }))
    await pass(100)
    expect(writes(api)).toEqual(['quit'])
    expect(router.state.location.pathname).toBe('/history')
  })
})

describe('exam recording', () => {
  const openListening = () => {
    const attempt = makeAttempt('LISTENING', EXAM)
    mockApi({ 'GET /api/attempts/7': () => ({ body: attempt }) })
    return renderApp('/attempts/7')
  }
  const player = () => document.querySelector('audio')!

  it('starts from a button, with volume as the only control', async () => {
    openListening()
    fireEvent.click(await screen.findByRole('button', { name: 'Start the recording' }))
    expect(player().play).toHaveBeenCalled()
    expect(player().controls).toBe(false)
    expect(screen.getByText('Playing part 1 of 4')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Volume'), { target: { value: '0.5' } })
    expect(player().volume).toBe(0.5)
  })

  it('plays the parts in order, once', async () => {
    openListening()
    fireEvent.click(await screen.findByRole('button', { name: 'Start the recording' }))
    for (const part of [2, 3, 4]) {
      fireEvent.ended(player())
      expect(screen.getByText(`Playing part ${part} of 4`)).toBeInTheDocument()
    }
    fireEvent.ended(player())
    expect(screen.getByText('The recording has finished.')).toBeInTheDocument()
    expect(screen.getByText(/Final review/)).toHaveTextContent(/\d+:\d\d to check your answers/)
    expect(player()).toBeNull()
  })

  it('continues from the same second after a refresh', async () => {
    const first = openListening()
    fireEvent.click(await screen.findByRole('button', { name: 'Start the recording' }))
    fireEvent.ended(player())
    player().currentTime = 42
    fireEvent.timeUpdate(player())
    first.unmount()

    openListening()
    await screen.findByRole('button', { name: 'Continue the recording' })
    expect(player().src).toContain('Orchard-Farm')
    fireEvent.loadedMetadata(player())
    await waitFor(() => expect(player().currentTime).toBe(42))
  })

  it('starts again by itself when something else pauses it', async () => {
    openListening()
    fireEvent.click(await screen.findByRole('button', { name: 'Start the recording' }))
    vi.mocked(player().play).mockClear()
    fireEvent.pause(player())
    expect(player().play).toHaveBeenCalledOnce()
  })
})
