import { mockApi } from '../../test/render'
import { ApiError, onUnauthorized, request } from './client'
import { getMe, login, logout } from './endpoints'

const clearCookie = () => (document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT')

describe('api client', () => {
  beforeEach(clearCookie)

  it('reads the CSRF cookie again before every request, because login changes it', async () => {
    document.cookie = 'XSRF-TOKEN=before%2Flogin'
    const api = mockApi({
      'POST /api/auth/login': () => ({ body: {}, cookie: 'XSRF-TOKEN=after' }),
      'POST /api/auth/logout': () => ({ status: 204 }),
    })
    await login({ identifier: 'sam', password: 'secret123' })
    await logout()
    expect(api.calls.map((c) => c.headers['X-XSRF-TOKEN'])).toEqual(['before/login', 'after'])
  })

  it('fetches a CSRF cookie first when there is none, such as after logout', async () => {
    const api = mockApi({
      'GET /api/auth/me': () => ({ status: 401, cookie: 'XSRF-TOKEN=fresh' }),
      'POST /api/auth/login': () => ({ body: {} }),
    })
    await login({ identifier: 'sam', password: 'secret123' })
    expect(api.calls.map((c) => c.path)).toEqual(['/api/auth/me', '/api/auth/login'])
    expect(api.calls[1].headers['X-XSRF-TOKEN']).toBe('fresh')
  })

  it('reports a 401 everywhere except for login and the current user', async () => {
    document.cookie = 'XSRF-TOKEN=a'
    const handler = vi.fn()
    onUnauthorized(handler)
    mockApi({
      'GET /api/auth/me': () => ({ status: 401 }),
      'POST /api/auth/login': () => ({ status: 401 }),
      'GET /api/tests': () => ({ status: 401 }),
    })
    expect(await getMe()).toBeNull()
    await expect(login({ identifier: 'a', password: 'b' })).rejects.toMatchObject({ status: 401 })
    expect(handler).not.toHaveBeenCalled()
    await expect(request('/api/tests')).rejects.toMatchObject({ status: 401 })
    expect(handler).toHaveBeenCalledOnce()
  })

  it('keeps field errors, messages and publish problems, and copes with empty bodies', async () => {
    mockApi({
      'GET /a': () => ({ status: 400, body: { errors: { email: 'Bad' } } }),
      'GET /b': () => ({ status: 409, body: { message: 'Not ready', problems: ['Question 1: x'] } }),
      'GET /e': () => ({ status: 400, body: { message: 'No', problems: [{ row: 2, message: 'word: x' }] } }),
      'GET /c': () => ({ status: 403 }),
      'GET /d': () => 'offline',
    })
    await expect(request('/a')).rejects.toMatchObject({ fieldErrors: { email: 'Bad' } })
    await expect(request('/b')).rejects.toMatchObject({ message: 'Not ready', problems: ['Question 1: x'] })
    await expect(request('/e')).rejects.toMatchObject({ problems: [], rowProblems: [{ row: 2, message: 'word: x' }] })
    await expect(request('/c')).rejects.toBeInstanceOf(ApiError)
    await expect(request('/d')).rejects.toMatchObject({ status: 0 })
  })
})
