import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { makeAttempt } from '../../test/fixtures'
import { mockApi, renderApp } from '../../test/render'

const page = (items: unknown[]) => ({ body: { items, page: 0, size: 20, totalItems: items.length, totalPages: 1 } })
const TEST = { id: 3, title: 'Test One', skill: 'LISTENING', publishedAt: '2026-01-01T00:00:00Z' }

beforeEach(() => {
  document.cookie = 'XSRF-TOKEN=token'
})

describe('practice home', () => {
  it('disables question types without groups and starts with 3 groups', async () => {
    const api = mockApi({
      'GET /api/practice/question-types': () => ({
        body: [
          { questionType: 'MULTIPLE_CHOICE', groupCount: 4 },
          { questionType: 'MATCHING_HEADINGS', groupCount: 0 },
        ],
      }),
      'POST /api/attempts': () => ({ status: 201, body: { id: 7 } }),
      'GET /api/attempts/7': () => ({ body: makeAttempt('READING') }),
    })
    const { router } = renderApp('/practice/reading?tab=type')
    expect(await screen.findByRole('radio', { name: /Matching headings/ })).toBeDisabled()
    await userEvent.click(screen.getByRole('radio', { name: /Multiple choice/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Start practice' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/attempts/7'))
    expect(api.calls.find((c) => c.method === 'POST')?.body).toEqual({
      scope: 'QUESTION_TYPE',
      skill: 'READING',
      questionType: 'MULTIPLE_CHOICE',
      groupCount: 3,
    })
  })

  it('explains the exam rules, and offers to resume an exam that is already running', async () => {
    mockApi({
      'GET /api/tests': () => page([TEST]),
      'POST /api/attempts': () => ({ status: 409, body: { message: 'You already have an exam in progress' } }),
      'GET /api/attempts': () => page([{ id: 42, status: 'IN_PROGRESS', testTitle: 'Older test' }]),
    })
    renderApp('/practice/listening')
    await userEvent.click(await screen.findByRole('button', { name: 'Take Test One as an exam' }))
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveTextContent('32 minutes')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Start the exam' }))
    expect(await within(dialog).findByText('You already have an exam in progress')).toBeInTheDocument()
    expect(await within(dialog).findByRole('link', { name: 'Resume Older test' })).toHaveAttribute('href', '/attempts/42')
  })

  it('filters sections by part', async () => {
    const api = mockApi({ 'GET /api/practice/sections': () => page([]) })
    renderApp('/practice/reading?tab=section')
    const select = await screen.findByLabelText('Passage')
    expect(within(select).getAllByRole('option')).toHaveLength(4)
    await userEvent.selectOptions(select, '2')
    await waitFor(() => expect(api.calls.at(-1)?.path).toContain('part=2'))
    expect(await screen.findByText('There is nothing to practise here yet.')).toBeInTheDocument()
  })
})
