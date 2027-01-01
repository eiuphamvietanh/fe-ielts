import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { mockApi, renderApp } from '../../test/render'
import { POLICIES } from './policies'

beforeEach(() => {
  mockApi({ 'GET /api/auth/me': () => ({ status: 401 }) })
})

it('opens every policy from the footer without logging in', async () => {
  const { router } = renderApp('/')
  for (const policy of POLICIES) {
    const footer = within(await screen.findByRole('contentinfo'))
    await userEvent.click(footer.getByRole('link', { name: policy.title }))
    expect(await screen.findByRole('heading', { level: 1, name: policy.title })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(`/policies/${policy.slug}`)
  }
})

it('shows the not found page for an unknown policy', async () => {
  renderApp('/policies/nope')
  expect(await screen.findByRole('heading', { level: 1, name: /not found/i })).toBeInTheDocument()
})

it('always keeps the rights that the law does not let us remove', () => {
  const terms = JSON.stringify(POLICIES.find((p) => p.slug === 'terms'))
  expect(terms).toContain('Nothing in these terms removes or limits a responsibility that the law does not let us')
})
