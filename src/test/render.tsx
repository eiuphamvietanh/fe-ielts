import { QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { flush } from '../app/flush'
import { vi } from 'vitest'
import { createQueryClient } from '../app/query-client'
import { routes } from '../app/router'

export type Call = { method: string; path: string; headers: Record<string, string>; body: unknown }
type Reply = { status?: number; body?: unknown; cookie?: string } | 'offline'
type Handler = (call: Call) => Reply | Promise<Reply>

export const USER = { id: 'u1', email: 'sam@example.com', username: 'sam', status: 'ACTIVE' }

/** Replaces fetch. Keys look like "GET /api/auth/me"; query strings are ignored when matching. */
export function mockApi(handlers: Record<string, Handler>) {
  const calls: Call[] = []
  const all: Record<string, Handler> = { 'GET /api/auth/me': () => ({ body: USER }), ...handlers }
  vi.stubGlobal('fetch', async (path: string, init: RequestInit = {}) => {
    const call: Call = {
      method: init.method ?? 'GET',
      path,
      headers: (init.headers ?? {}) as Record<string, string>,
      body: init.body ? JSON.parse(init.body as string) : undefined,
    }
    calls.push(call)
    const handler = all[`${call.method} ${path.split('?')[0]}`]
    const reply = handler ? await handler(call) : { status: 404, body: { message: `No mock for ${call.method} ${path}` } }
    if (reply === 'offline') throw new TypeError('Failed to fetch')
    if (reply.cookie) document.cookie = reply.cookie
    const status = reply.status ?? 200
    return new Response(reply.body === undefined ? null : JSON.stringify(reply.body), { status })
  })
  return { calls, set: (key: string, handler: Handler) => void (all[key] = handler) }
}

export function renderApp(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const view = render(
    <QueryClientProvider client={createQueryClient()}>
      <RouterProvider router={router} flushSync={flush} />
    </QueryClientProvider>,
  )
  return { ...view, router }
}
