/** `row` counts from 1. */
export type RowProblem = { row: number; message: string }
type ErrorBody = { message?: string; errors?: Record<string, string>; problems?: (string | RowProblem)[] }

export class ApiError extends Error {
  /** 0 means the server could not be reached. */
  readonly status: number
  readonly fieldErrors: Record<string, string>
  /** Why a test cannot be published. */
  readonly problems: string[]
  /** Why words cannot be imported. */
  readonly rowProblems: RowProblem[]

  constructor(status: number, body: ErrorBody = {}) {
    super(body.message ?? defaultMessage(status, body))
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = body.errors ?? {}
    this.problems = (body.problems ?? []).filter((p) => typeof p === 'string')
    this.rowProblems = (body.problems ?? []).filter((p) => typeof p === 'object')
  }
}

function defaultMessage(status: number, body: ErrorBody) {
  if (body.errors) return 'Please check the highlighted fields.'
  if (status === 0) return 'Cannot reach the server. Check your connection and try again.'
  if (status === 401) return 'Please log in to continue.'
  if (status === 403) return 'You do not have access to this.'
  if (status === 404) return 'This could not be found.'
  if (status === 429) return 'Too many requests. Wait a moment and try again.'
  if (status === 400) return 'The server could not accept this request.'
  return 'Something went wrong on the server. Please try again.'
}

export function errorMessage(error: unknown) {
  return error instanceof ApiError ? error.message : 'Something went wrong. Please try again.'
}

export function isStatus(error: unknown, status: number) {
  return error instanceof ApiError && error.status === status
}

let handleUnauthorized = () => {}

/** Called on every 401 except a failed login, so the app can show the login page. */
export function onUnauthorized(handler: () => void) {
  handleUnauthorized = handler
}

function csrfToken() {
  const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/)
  return match ? decodeURIComponent(match[1]) : null
}

type Options = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  /** Leave a 401 to the caller. */
  allow401?: boolean
  /** Lets the request finish after the page closes. */
  keepalive?: boolean
  /** Gives up after this long, as if the connection was lost. */
  timeoutMs?: number
}

export async function request<T>(path: string, options: Options = {}): Promise<T> {
  const { method = 'GET', body, allow401, keepalive, timeoutMs } = options
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  if (method !== 'GET') {
    // The token changes at login and is removed at logout, so never keep a copy of it.
    if (!csrfToken()) await send('/api/auth/me', { headers: { Accept: 'application/json' } })
    const token = csrfToken()
    if (token) headers['X-XSRF-TOKEN'] = token
  }

  const response = await send(path, {
    method,
    headers,
    keepalive,
    signal: timeoutMs ? AbortSignal.timeout(timeoutMs) : undefined,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await response.text().catch(() => {
    throw new ApiError(0)
  })
  const json = parse(text)
  if (!response.ok) {
    if (response.status === 401 && !allow401) handleUnauthorized()
    throw new ApiError(response.status, json && typeof json === 'object' ? (json as ErrorBody) : {})
  }
  return json as T
}

async function send(path: string, init: RequestInit) {
  try {
    return await fetch(path, { credentials: 'same-origin', ...init })
  } catch {
    throw new ApiError(0)
  }
}

function parse(text: string): unknown {
  if (!text) return undefined
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

export function query(params: Record<string, string | number | null | undefined>) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== null && value !== undefined && value !== '') search.set(key, String(value))
  }
  const text = search.toString()
  return text ? `?${text}` : ''
}
