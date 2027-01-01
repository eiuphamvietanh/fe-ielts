import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { readingTest } from '../../test/fixtures'
import { mockApi, renderApp } from '../../test/render'

const DRAFT = {
  ...readingTest,
  id: 5,
  status: 'DRAFT',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  publishedAt: null,
}
const list = { body: { items: [], page: 0, size: 20, totalItems: 0, totalPages: 0 } }

beforeEach(() => {
  document.cookie = 'XSRF-TOKEN=token'
})

describe('admin pages', () => {
  it('are closed to students', async () => {
    mockApi({ 'GET /api/admin/tests': () => ({ status: 403 }) })
    renderApp('/admin/tests')
    expect(await screen.findByText('Your account cannot manage tests.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Menu' }))
    expect(screen.queryByRole('link', { name: 'Manage tests' })).toBeNull()
  })

  it('shows the menu link to admins', async () => {
    mockApi({ 'GET /api/admin/tests': () => list })
    renderApp('/')
    await userEvent.click(screen.getByRole('button', { name: 'Menu' }))
    expect(await screen.findByRole('link', { name: 'Manage tests' })).toBeInTheDocument()
  })

  it('builds a draft with the form and sends every section', async () => {
    const api = mockApi({
      'GET /api/admin/tests': () => list,
      'POST /api/admin/tests': ({ body }) => ({ status: 201, body: { ...DRAFT, ...(body as object) } }),
    })
    const { router } = renderApp('/admin/tests/new')
    fireEvent.change(await screen.findByLabelText('Title'), { target: { value: 'My test' } })
    await userEvent.click(screen.getByRole('button', { name: 'Add passage' }))
    fireEvent.change(screen.getByLabelText('Paragraph 1'), { target: { value: 'Some text.' } })
    await userEvent.click(screen.getByRole('button', { name: 'Add question group' }))
    await userEvent.selectOptions(screen.getByLabelText('Question type'), 'TRUE_FALSE_NOT_GIVEN')
    await userEvent.click(screen.getByText('Question 1'))
    await userEvent.selectOptions(screen.getByLabelText('Correct answer'), 'NOT GIVEN')
    await userEvent.selectOptions(screen.getByLabelText('Evidence paragraph'), 'A')
    await userEvent.click(screen.getByRole('button', { name: 'Add question' }))
    await userEvent.click(screen.getByRole('button', { name: 'Save draft' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/tests/5'))
    expect(api.calls.find((c) => c.method === 'POST')?.body).toMatchObject({
      title: 'My test',
      skill: 'READING',
      sections: [
        {
          paragraphs: [{ label: 'A', text: 'Some text.' }],
          groups: [
            {
              questionType: 'TRUE_FALSE_NOT_GIVEN',
              firstNumber: 1,
              lastNumber: 2,
              options: [],
              questions: [
                { number: 1, options: [], acceptedAnswers: ['NOT GIVEN'], evidenceParagraph: 'A' },
                { number: 2, acceptedAnswers: [] },
              ],
            },
          ],
        },
      ],
    })
  })

  it('links every publish problem to its place, and opens it', async () => {
    mockApi({
      'GET /api/admin/tests': () => list,
      'GET /api/admin/tests/5': () => ({ body: DRAFT }),
      'POST /api/admin/tests/5/publish': () => ({
        status: 409,
        body: { message: 'The test is not ready to publish', problems: ['Question 10: explanation is missing', 'Test: x'] },
      }),
    })
    renderApp('/admin/tests/5')
    await userEvent.click(await screen.findByRole('button', { name: 'Publish' }))
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Publish' }))
    const link = await screen.findByRole('button', { name: 'Question 10: explanation is missing' })
    expect(document.getElementById('edit-0-2-1')).toBeNull()
    await userEvent.click(link)
    const place = document.getElementById('edit-0-2-1') as HTMLDetailsElement
    expect(place.open).toBe(true)
    expect((document.getElementById('edit-0') as HTMLDetailsElement).open).toBe(true)
    expect(place.querySelector('summary')).toHaveFocus()
  })

  it('shows nested field errors from the server', async () => {
    mockApi({
      'GET /api/admin/tests': () => list,
      'GET /api/admin/tests/5': () => ({ body: DRAFT }),
      'PUT /api/admin/tests/5': () => ({
        status: 400,
        body: { errors: { 'sections[0].groups[1].imageUrl': 'Must be an http or https URL' } },
      }),
    })
    renderApp('/admin/tests/5')
    await userEvent.click(await screen.findByRole('button', { name: 'Save draft' }))
    await userEvent.click(
      await screen.findByRole('button', { name: 'Section 1, group 2, imageUrl: Must be an http or https URL' }),
    )
    const group = document.getElementById('edit-0-1')!
    expect(within(group).getByLabelText('Image link')).toHaveAccessibleDescription('Must be an http or https URL')
  })

  it('makes published tests read-only, and archives after a confirmation', async () => {
    const api = mockApi({
      'GET /api/admin/tests': () => list,
      'GET /api/admin/tests/5': () => ({ body: { ...DRAFT, status: 'PUBLISHED' } }),
      'POST /api/admin/tests/5/archive': () => ({ body: { ...DRAFT, status: 'ARCHIVED' } }),
    })
    renderApp('/admin/tests/5')
    expect(await screen.findByLabelText('Title')).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Save draft' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Archive' }))
    expect(api.calls.some((c) => c.method === 'POST')).toBe(false)
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Archive' }))
    expect(await screen.findByText(/^Archived/)).toBeInTheDocument()
  })

  it('asks before leaving with unsaved changes', async () => {
    mockApi({ 'GET /api/admin/tests': () => list, 'GET /api/admin/tests/5': () => ({ body: DRAFT }) })
    const { router } = renderApp('/admin/tests/5')
    fireEvent.change(await screen.findByLabelText('Title'), { target: { value: 'New' } })
    await userEvent.click(screen.getByRole('link', { name: 'Shark IELTS, home' }))
    expect(router.state.location.pathname).toBe('/admin/tests/5')
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Leave' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
  })
})
