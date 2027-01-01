import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { makeAttempt } from '../../test/fixtures'
import { mockApi, renderApp } from '../../test/render'

beforeEach(() => {
  document.cookie = 'XSRF-TOKEN=token'
})

const savedValues = (api: ReturnType<typeof mockApi>) =>
  api.calls.filter((c) => c.method === 'PUT').flatMap((c) => (c.body as { answers: unknown[] }).answers)

describe('practice attempt', () => {
  it('marks answered and flagged questions in the bar, and jumps to a question', async () => {
    mockApi({
      'GET /api/attempts/7': () => ({ body: makeAttempt('READING') }),
      'PUT /api/attempts/7/answers': () => ({ status: 204 }),
    })
    renderApp('/attempts/7')
    await userEvent.click(await screen.findByRole('button', { name: 'Question 24, not answered' }))
    await waitFor(() => expect(screen.getByLabelText(/^Question 24: Say the name/)).toHaveFocus())
    await userEvent.keyboard('minute')
    expect(screen.getByRole('button', { name: 'Question 24, answered' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Flag question 24' }))
    expect(screen.getByRole('button', { name: 'Question 24, answered, flagged' })).toBeInTheDocument()
  })

  it('keeps repeated numbers from different tests apart and names each test', async () => {
    const base = makeAttempt('READING').sections[0]
    const copy = (testId: number, testTitle: string) => ({
      ...base,
      id: testId,
      testId,
      testTitle,
      groups: [{ ...base.groups[4], id: testId, questions: [{ ...base.groups[4].questions[0], id: testId * 100 }] }],
    })
    const api = mockApi({
      'GET /api/attempts/7': () => ({
        body: makeAttempt('READING', {
          scope: 'QUESTION_TYPE',
          questionType: 'SHORT_ANSWER',
          testId: null,
          testTitle: null,
          sections: [copy(1, 'First test'), copy(2, 'Second test')],
        }),
      }),
      'PUT /api/attempts/7/answers': () => ({ status: 204 }),
    })
    renderApp('/attempts/7')
    await userEvent.type(await screen.findByRole('textbox'), 'teacher')
    expect(screen.getByText('From: First test')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Question 13, not answered' }))
    expect(screen.getByText('From: Second test')).toBeInTheDocument()
    expect(screen.getByRole('textbox')).toHaveValue('')
    await waitFor(() => expect(savedValues(api)).toEqual([{ questionId: 100, value: 'teacher' }]), { timeout: 2500 })
  })

  it('warns about blanks, saves, then submits', async () => {
    const api = mockApi({
      'GET /api/attempts/7': () => ({ body: makeAttempt('LISTENING') }),
      'PUT /api/attempts/7/answers': () => ({ status: 204 }),
      'POST /api/attempts/7/submit': () => ({ body: {} }),
    })
    const { router } = renderApp('/attempts/7')
    await userEvent.type(await screen.findByLabelText('Question 1'), 'Whitlock')
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }))
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveTextContent('39 questions are still blank')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Submit' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/attempts/7/result'))
    const writes = api.calls.filter((c) => c.method !== 'GET').map((c) => c.path)
    expect(writes).toEqual(['/api/attempts/7/answers', '/api/attempts/7/submit'])
  })

  it("does not submit when answers can't be saved, and shows a refusal from the server", async () => {
    const api = mockApi({
      'GET /api/attempts/7': () => ({ body: makeAttempt('LISTENING') }),
      'PUT /api/attempts/7/answers': () => 'offline',
      'POST /api/attempts/7/submit': () => ({ status: 409, body: { message: 'These answers are hidden' } }),
    })
    renderApp('/attempts/7')
    await userEvent.type(await screen.findByLabelText('Question 1'), 'W')
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }))
    const dialog = screen.getByRole('dialog')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Submit' }))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Cannot reach the server')
    expect(api.calls.some((c) => c.method === 'POST')).toBe(false)
    api.set('PUT /api/attempts/7/answers', () => ({ status: 204 }))
    await userEvent.click(within(dialog).getByRole('button', { name: 'Submit' }))
    expect(await within(dialog).findByText('These answers are hidden')).toBeInTheDocument()
  })
})
