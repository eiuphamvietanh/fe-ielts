import { ApiError, isStatus, query, request } from './client'
import type {
  AdminTest,
  AdminTestSummary,
  Answer,
  Attempt,
  AttemptMode,
  AttemptScope,
  AttemptSummary,
  LoginRequest,
  Page,
  Profile,
  ProfileRequest,
  QuestionTypeSummary,
  RegisterRequest,
  Result,
  SaveWordRequest,
  SectionSummary,
  Skill,
  StartAttemptRequest,
  StudentWord,
  TestRequest,
  TestStatus,
  TestSummary,
  User,
} from './types'

type Paging = { page?: number; size?: number }

// ---- Accounts ----

/** The current user, or null when logged out. Also makes the backend set the CSRF cookie. */
export async function getMe(): Promise<User | null> {
  try {
    return await request<User>('/api/auth/me', { allow401: true })
  } catch (error) {
    if (isStatus(error, 401)) return null
    throw error
  }
}
export const login = (body: LoginRequest) =>
  request<User>('/api/auth/login', { method: 'POST', body, allow401: true })
export const register = (body: RegisterRequest) => request<User>('/api/auth/register', { method: 'POST', body })
export const logout = () => request<void>('/api/auth/logout', { method: 'POST' })
export const getProfile = () => request<Profile>('/api/profile/me')
export const updateProfile = (body: ProfileRequest) =>
  request<Profile>('/api/profile/me', { method: 'PUT', body })

// ---- Choosing what to practise ----

export const getTests = (params: { skill?: Skill } & Paging) =>
  request<Page<TestSummary>>(`/api/tests${query(params)}`)
export const getSections = (params: { skill?: Skill; part?: number | null } & Paging) =>
  request<Page<SectionSummary>>(`/api/practice/sections${query(params)}`)
export const getQuestionTypes = (skill: Skill) =>
  request<QuestionTypeSummary[]>(`/api/practice/question-types${query({ skill })}`)

// ---- Attempts ----

/** `clockAnchor` is the performance.now() value that matches the attempt's serverTime. */
export type TimedAttempt = Attempt & { clockAnchor: number }

export async function getAttempt(id: number): Promise<TimedAttempt> {
  const sent = performance.now()
  const attempt = await request<Attempt>(`/api/attempts/${id}`)
  return { ...attempt, clockAnchor: (sent + performance.now()) / 2 }
}
export const startAttempt = (body: StartAttemptRequest) =>
  request<Attempt>('/api/attempts', { method: 'POST', body })
export const saveAnswers = (id: number, answers: Answer[], keepalive = false) =>
  request<void>(`/api/attempts/${id}/answers`, { method: 'PUT', body: { answers }, keepalive, timeoutMs: 15_000 })
export const submitAttempt = (id: number) => request<Result>(`/api/attempts/${id}/submit`, { method: 'POST', timeoutMs: 15_000 })
export const quitAttempt = (id: number) => request<void>(`/api/attempts/${id}/quit`, { method: 'POST' })
export const getResult = (id: number) => request<Result>(`/api/attempts/${id}/result`)

export type HistoryFilter = { skill?: Skill | ''; scope?: AttemptScope | ''; mode?: AttemptMode | '' }
export const getAttempts = (params: HistoryFilter & Paging) =>
  request<Page<AttemptSummary>>(`/api/attempts${query(params)}`)

/** Only one exam can run at a time, so a running one is always the newest exam. */
export async function findRunningExam() {
  const { items } = await getAttempts({ mode: 'EXAM', size: 1 })
  return items.find((attempt) => attempt.status === 'IN_PROGRESS') ?? null
}

// ---- Vocabulary. Every call is a 409 while the student has an exam running. ----

/** Words that start with the search. */
export const searchWords = (search: string) =>
  request<Page<StudentWord>>(`/api/vocabulary/words${query({ search, size: 50 })}`)
export const saveWord = (body: SaveWordRequest) => request<void>('/api/vocabulary/mine', { method: 'POST', body })

// ---- Admin ----

export const getAdminTests = (params: { skill?: Skill | ''; status?: TestStatus | '' } & Paging) =>
  request<Page<AdminTestSummary>>(`/api/admin/tests${query(params)}`)

/** The API does not return permissions, so access is found by trying. */
export async function canViewAdmin() {
  try {
    await getAdminTests({ size: 1 })
    return true
  } catch (error) {
    if (error instanceof ApiError && (error.status === 403 || error.status === 401)) return false
    throw error
  }
}
export const getAdminTest = (id: number) => request<AdminTest>(`/api/admin/tests/${id}`)
export const createTest = (body: TestRequest) => request<AdminTest>('/api/admin/tests', { method: 'POST', body })
export const updateTest = (id: number, body: TestRequest) =>
  request<AdminTest>(`/api/admin/tests/${id}`, { method: 'PUT', body })
export const deleteTest = (id: number) => request<void>(`/api/admin/tests/${id}`, { method: 'DELETE' })
export const publishTest = (id: number) =>
  request<AdminTest>(`/api/admin/tests/${id}/publish`, { method: 'POST' })
export const archiveTest = (id: number) =>
  request<AdminTest>(`/api/admin/tests/${id}/archive`, { method: 'POST' })
