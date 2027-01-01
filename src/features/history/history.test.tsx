import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { mockApi, renderApp } from '../../test/render'

const row = (changes: object) => ({
  id: 1,
  skill: 'READING',
  scope: 'FULL_TEST',
  mode: 'PRACTICE',
  status: 'SUBMITTED',
  testId: 1,
  testTitle: 'Test',
  sectionId: null,
  sectionTitle: null,
  questionType: null,
  startedAt: '2026-01-01T10:00:00Z',
  deadline: null,
  submittedAt: null,
  correct: null,
  total: 40,
  percentage: null,
  band: null,
  ...changes,
})

describe('history', () => {
  it('shows the mode next to a band, and the right action for each status', async () => {
    mockApi({
      'GET /api/attempts': () => ({
        body: {
          items: [
            row({ id: 1, testTitle: 'Done', correct: 30, percentage: 75, band: 7 }),
            row({ id: 2, testTitle: 'Open', status: 'IN_PROGRESS' }),
            row({ id: 3, testTitle: 'Left', status: 'ABANDONED', mode: 'EXAM' }),
            row({ id: 4, testTitle: null, scope: 'QUESTION_TYPE', questionType: 'MATCHING_HEADINGS', status: 'IN_PROGRESS' }),
          ],
          page: 0,
          size: 20,
          totalItems: 4,
          totalPages: 1,
        },
      }),
    })
    renderApp('/history')
    expect(await screen.findByText('Band 7.0 (practice)')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'See the result of Done' })).toHaveAttribute('href', '/attempts/1/result')
    expect(screen.getByRole('link', { name: 'Resume Open' })).toHaveAttribute('href', '/attempts/2')
    expect(screen.getByText('Quit, no score')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Resume Reading: Matching headings' })).toBeInTheDocument()
  })

  it('sends the filters, and ignores bad ones from the address', async () => {
    const empty = { items: [], page: 0, size: 20, totalItems: 0, totalPages: 0 }
    const api = mockApi({ 'GET /api/attempts': () => ({ body: empty }) })
    const { router } = renderApp('/history?skill=COOKING')
    await userEvent.selectOptions(await screen.findByLabelText('Mode'), 'EXAM')
    await waitFor(() => expect(api.calls.at(-1)?.path).toBe('/api/attempts?mode=EXAM&page=0'))
    expect(router.state.location.search).toContain('mode=EXAM')
    expect(await screen.findByText('Nothing matches these filters.')).toBeInTheDocument()
  })
})
