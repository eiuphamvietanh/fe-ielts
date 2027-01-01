import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { mockApi, renderApp, USER } from '../../test/render'
import { safeNext } from './session'

const PROFILE = { userId: 'u1', fullName: 'Sam', avatarUrl: null, phone: '+84123456789', targetBand: 7 }

beforeEach(() => {
  document.cookie = 'XSRF-TOKEN=token'
})

describe('login', () => {
  it('sends a visitor to login and then back to the same page', async () => {
    mockApi({
      'GET /api/auth/me': () => ({ status: 401 }),
      'POST /api/auth/login': () => ({ body: USER }),
      'GET /api/profile/me': () => ({ body: PROFILE }),
    })
    const { router } = renderApp('/profile')
    await userEvent.type(await screen.findByLabelText('Email or username'), 'sam')
    await userEvent.type(screen.getByLabelText('Password'), 'secret123')
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByLabelText('Full name')).toHaveValue('Sam')
    expect(router.state.location.pathname).toBe('/profile')
  })

  it('explains a failed login', async () => {
    mockApi({ 'GET /api/auth/me': () => ({ status: 401 }), 'POST /api/auth/login': () => ({ status: 401 }) })
    renderApp('/login')
    await userEvent.type(await screen.findByLabelText('Email or username'), 'sam')
    await userEvent.type(screen.getByLabelText('Password'), 'wrong')
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Wrong login or password')
  })

  it('goes to login when a session ends', async () => {
    mockApi({ 'GET /api/profile/me': () => ({ status: 401 }) })
    const { router } = renderApp('/profile')
    await screen.findByLabelText('Email or username')
    expect(router.state.location.search).toBe('?next=%2Fprofile')
  })

  it('never redirects outside the site', () => {
    expect(safeNext('//evil.example')).toBe('/')
    expect(safeNext('/\\evil.example')).toBe('/')
    expect(safeNext('https://evil.example')).toBe('/')
    expect(safeNext('/history?mode=EXAM')).toBe('/history?mode=EXAM')
  })

  it('logs out to the home page', async () => {
    mockApi({ 'GET /api/profile/me': () => ({ body: PROFILE }), 'POST /api/auth/logout': () => ({ status: 204 }) })
    const { router } = renderApp('/profile')
    await screen.findByLabelText('Full name')
    await userEvent.click(screen.getByRole('button', { name: 'Menu' }))
    await userEvent.click(screen.getByRole('button', { name: 'Log out' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(await screen.findByRole('link', { name: 'Log in' })).toBeInTheDocument()
  })
})

describe('register', () => {
  const fill = async (agree = true) => {
    await userEvent.type(await screen.findByLabelText('Email'), 'sam@example.com')
    await userEvent.type(screen.getByLabelText('Username'), 'sam')
    await userEvent.type(screen.getByLabelText('Password'), 'secret123')
    if (agree) await userEvent.click(screen.getByRole('checkbox', { name: /I agree to the Terms of use/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }))
  }

  it('creates nothing until the terms are accepted', async () => {
    const api = mockApi({ 'GET /api/auth/me': () => ({ status: 401 }) })
    renderApp('/register')
    await fill(false)
    expect(screen.getByRole('checkbox')).toBeInvalid()
    expect(api.calls.some((call) => call.method === 'POST')).toBe(false)
  })

  it('creates the account and logs in', async () => {
    const api = mockApi({
      'GET /api/auth/me': () => ({ status: 401 }),
      'POST /api/auth/register': () => ({ status: 201, body: USER }),
      'POST /api/auth/login': () => ({ body: USER }),
    })
    const { router } = renderApp('/register')
    await fill()
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(api.calls.at(-1)?.body).toEqual({ identifier: 'sam', password: 'secret123' })
  })

  it('shows errors next to their fields', async () => {
    mockApi({
      'GET /api/auth/me': () => ({ status: 401 }),
      'POST /api/auth/register': () => ({ status: 400, body: { errors: { email: 'must be a well-formed email' } } }),
    })
    renderApp('/register')
    await fill()
    await waitFor(() =>
      expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('must be a well-formed email'),
    )
  })
})

describe('profile', () => {
  it('always sends every field, with null for empty ones', async () => {
    const api = mockApi({
      'GET /api/profile/me': () => ({ body: PROFILE }),
      'PUT /api/profile/me': ({ body }) => ({ body: { userId: 'u1', ...(body as object) } }),
    })
    renderApp('/profile')
    await userEvent.clear(await screen.findByLabelText('Phone'))
    await userEvent.selectOptions(screen.getByLabelText('Target band'), '7.5')
    await userEvent.click(screen.getByRole('button', { name: 'Save profile' }))
    expect(await screen.findByText('Profile saved.')).toBeInTheDocument()
    expect(api.calls.at(-1)?.body).toEqual({ fullName: 'Sam', avatarUrl: null, phone: null, targetBand: 7.5 })
  })

  it("shows the target band error, which the backend calls targetBandValid", async () => {
    mockApi({
      'GET /api/profile/me': () => ({ body: PROFILE }),
      'PUT /api/profile/me': () => ({ status: 400, body: { errors: { targetBandValid: 'Steps of 0.5' } } }),
    })
    renderApp('/profile')
    await userEvent.click(await screen.findByRole('button', { name: 'Save profile' }))
    await waitFor(() => expect(screen.getByLabelText('Target band')).toHaveAccessibleDescription('Steps of 0.5'))
  })
})
