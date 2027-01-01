import type { Page, Route } from '@playwright/test'
import listeningJson from '../samples/listening.json' with { type: 'json' }
import readingJson from '../samples/reading.json' with { type: 'json' }
import { toStudentSections } from '../src/features/admin/preview.ts'
import type { Attempt, Result, SectionDto, Skill, TestRequest, TestStatus } from '../src/shared/api/types.ts'

type StoredTest = TestRequest & { id: number; status: TestStatus; createdAt: string; updatedAt: string; publishedAt: string | null }
type Reply = { status: number; body?: unknown }

const EXAM_MINUTES = { LISTENING: 32, READING: 60 }
const USER = { id: 'u1', email: 'sam@example.com', username: 'sam', status: 'ACTIVE' }
const DICTIONARY = ['hive', 'hived'].map((word, i) => ({
  id: i + 1,
  word,
  partOfSpeech: 'NOUN',
  meanings: [{ definition: `The meaning of ${word}`, meaningVi: 'tổ ong' }],
}))
const CREATED = '2026-01-01T09:00:00Z'

/** An in-memory copy of the backend's rules, enough to test the frontend in a real browser. */
export class MockBackend {
  loggedIn = true
  admin = false
  offline = false
  csrf = 'token-1'
  /** Server time minus real time. Tests move it forward instead of waiting. */
  skewMs = 0
  audioSeconds = 60
  requests: { method: string; path: string; body: unknown }[] = []
  attempts: Attempt[] = []
  /** Word ids this student saved, with the request that saved each. */
  vocabulary = new Map<number, unknown>()
  tests: StoredTest[] = [stored(1, readingJson), stored(2, listeningJson)]

  async install(page: Page) {
    await page.route((url) => url.pathname.startsWith('/api/'), (route) => this.handle(route))
    await page.route('https://cdn.example.com/**', (route) => this.serveMedia(route))
  }

  now() {
    return Date.now() + this.skewMs
  }

  attempt(id: number) {
    return this.attempts.find((a) => a.id === id)!
  }

  answers(id: number) {
    return Object.fromEntries(
      questions(this.attempt(id)).filter((q) => q.answer !== null).map((q) => [q.number, q.answer]),
    )
  }

  private async handle(route: Route) {
    if (this.offline) return route.abort('internetdisconnected')
    const request = route.request()
    const url = new URL(request.url())
    const method = request.method()
    const body = request.postData() ? request.postDataJSON() : undefined
    const headers: Record<string, string> = {}
    this.requests.push({ method, path: url.pathname, body })

    let reply: Reply
    if (method !== 'GET' && (await request.headerValue('x-xsrf-token')) !== this.csrf) {
      reply = { status: 403 }
    } else {
      reply = this.respond(method, url, body as never)
    }
    headers['Set-Cookie'] = `XSRF-TOKEN=${this.csrf}; Path=/`
    await route.fulfill({
      status: reply.status,
      headers,
      ...(reply.body === undefined ? {} : { contentType: 'application/json', body: JSON.stringify(reply.body) }),
    })
  }

  private respond(method: string, url: URL, body: never): Reply {
    const path = url.pathname
    const route = `${method} ${path.replace(/\/\d+/, '/:id')}`
    const id = Number(path.match(/\/(\d+)/)?.[1])
    const param = (name: string) => url.searchParams.get(name)

    if (route === 'POST /api/auth/login') {
      if ((body as { password: string }).password !== 'secret123') return { status: 401 }
      this.loggedIn = true
      this.csrf = `token-${Number(this.csrf.split('-')[1]) + 1}` // changes at login, like the real one
      return ok(USER)
    }
    if (!this.loggedIn) return { status: 401 }
    if (path.startsWith('/api/admin/') && !this.admin) return { status: 403 }
    this.finishExpired()
    if (path.startsWith('/api/vocabulary/') && this.attempts.some((a) => a.mode === 'EXAM' && a.status === 'IN_PROGRESS')) {
      return conflict('This is not available during your exam')
    }

    switch (route) {
      case 'GET /api/auth/me':
        return ok(USER)
      case 'POST /api/auth/logout':
        this.loggedIn = false
        return { status: 204 }
      case 'GET /api/vocabulary/words':
        return ok(
          pageOf(
            DICTIONARY.filter((w) => w.word.startsWith(param('search') ?? '')).map((word) => ({
              word,
              myWordId: this.vocabulary.has(word.id) ? word.id : null,
            })),
          ),
        )
      case 'POST /api/vocabulary/mine': {
        const { wordId } = body as { wordId: number }
        if (this.vocabulary.has(wordId)) return conflict('This word is already in your vocabulary')
        this.vocabulary.set(wordId, body)
        return { status: 201, body: { id: wordId } }
      }
      case 'GET /api/tests':
        return ok(pageOf(this.tests.filter((t) => t.status === 'PUBLISHED' && t.skill === param('skill'))))
      case 'GET /api/attempts':
        return ok(
          pageOf(
            [...this.attempts]
              .reverse()
              .filter((a) => !param('mode') || a.mode === param('mode'))
              .filter((a) => !param('skill') || a.skill === param('skill'))
              .map((a) => this.summary(a)),
          ),
        )
      case 'POST /api/attempts':
        return this.start(body)
      case 'GET /api/attempts/:id':
        return ok({ ...this.attempt(id), serverTime: this.iso() })
      case 'PUT /api/attempts/:id/answers':
        return this.save(this.attempt(id), (body as { answers: { questionId: number; value: string | null }[] }).answers)
      case 'POST /api/attempts/:id/submit': {
        const attempt = this.attempt(id)
        if (attempt.status === 'IN_PROGRESS') {
          if (attempt.deadline && this.now() < Date.parse(attempt.deadline)) return conflict('An exam cannot be submitted early')
          this.finish(attempt)
        }
        return this.result(attempt)
      }
      case 'POST /api/attempts/:id/quit':
        this.attempt(id).status = 'ABANDONED'
        return { status: 204 }
      case 'GET /api/attempts/:id/result':
        return this.result(this.attempt(id))
      case 'GET /api/admin/tests':
        return ok(pageOf(this.tests.map((t) => ({ ...t, sections: undefined }))))
      case 'POST /api/admin/tests': {
        const test = stored(this.tests.length + 1, body, 'DRAFT')
        this.tests.push(test)
        return { status: 201, body: test }
      }
    }
    const test = this.tests.find((t) => t.id === id)
    if (!test) return { status: 404, body: { message: 'Test not found' } }
    switch (route) {
      case 'GET /api/admin/tests/:id':
        return ok(test)
      case 'PUT /api/admin/tests/:id':
        return ok(Object.assign(test, body))
      case 'POST /api/admin/tests/:id/publish': {
        const problems = test.sections.flatMap((s) =>
          s.groups.flatMap((g) =>
            g.questions.filter((q) => !q.explanation).map((q) => `Question ${q.number}: explanation is missing`),
          ),
        )
        if (problems.length > 0) {
          return { status: 409, body: { message: 'The test is not ready to publish', problems } }
        }
        return ok(Object.assign(test, { status: 'PUBLISHED', publishedAt: this.iso() }))
      }
      case 'POST /api/admin/tests/:id/archive':
        return ok(Object.assign(test, { status: 'ARCHIVED' }))
    }
    return { status: 404, body: { message: `Not mocked: ${route}` } }
  }

  /** Starts an attempt without using the page. */
  begin(skill: Skill, mode: 'EXAM' | 'PRACTICE') {
    const test = this.tests.find((t) => t.skill === skill)!
    return (this.start({ scope: 'FULL_TEST', testId: test.id, mode }).body as Attempt).id
  }

  private start(body: { scope: string; testId: number; mode: 'EXAM' | 'PRACTICE' }): Reply {
    const test = this.tests.find((t) => t.id === body.testId)!
    if (body.mode === 'EXAM' && this.attempts.some((a) => a.mode === 'EXAM' && a.status === 'IN_PROGRESS')) {
      return conflict('You already have an exam in progress')
    }
    const attempt: Attempt = {
      id: 100 + this.attempts.length,
      skill: test.skill,
      scope: 'FULL_TEST',
      mode: body.mode,
      status: 'IN_PROGRESS',
      testId: test.id,
      testTitle: test.title,
      sectionId: null,
      questionType: null,
      startedAt: this.iso(),
      deadline: body.mode === 'EXAM' ? this.iso(EXAM_MINUTES[test.skill] * 60_000) : null,
      serverTime: this.iso(),
      submittedAt: null,
      sections: toStudentSections(test.sections, test),
    }
    this.attempts.push(attempt)
    return { status: 201, body: attempt }
  }

  private save(attempt: Attempt, answers: { questionId: number; value: string | null }[]): Reply {
    if (attempt.status !== 'IN_PROGRESS') return conflict('This attempt has ended')
    const next = new Map(questions(attempt).map((q) => [q.id, q.answer]))
    for (const { questionId, value } of answers) {
      if (!next.has(questionId)) return { status: 400, body: { message: `Question ${questionId} is not in this attempt` } }
      next.set(questionId, value?.trim() || null)
    }
    for (const group of attempt.sections.flatMap((s) => s.groups)) {
      const given = group.questions.map((q) => next.get(q.id)).filter(Boolean)
      if (group.answerFormat === 'MULTI_CHOICE' && new Set(given).size < given.length) {
        return { status: 400, body: { message: 'A letter is chosen twice' } }
      }
    }
    for (const q of questions(attempt)) q.answer = next.get(q.id) ?? null
    return { status: 204 }
  }

  private finishExpired() {
    for (const a of this.attempts) {
      if (a.status === 'IN_PROGRESS' && a.deadline && this.now() > Date.parse(a.deadline) + 5000) this.finish(a)
    }
  }

  private finish(attempt: Attempt) {
    attempt.status = 'SUBMITTED'
    attempt.submittedAt = this.iso()
  }

  private result(attempt: Attempt): Reply {
    if (attempt.status !== 'SUBMITTED') return conflict('This attempt has not been submitted')
    const keys = this.tests.find((t) => t.id === attempt.testId)!.sections.flatMap((s) => s.groups.flatMap((g) => g.questions))
    const marked = questions(attempt).map((q, i) => {
      const key = keys[i]
      const forms = key.acceptedAnswers.flatMap((a) => [a.replace(/[()]/g, ''), a.replace(/\([^)]*\)\s*/g, '')])
      const correct = q.answer !== null && forms.some((f) => f.toLowerCase() === q.answer!.toLowerCase())
      return {
        questionId: q.id,
        number: q.number,
        questionType: 'SHORT_ANSWER' as const,
        answer: q.answer,
        correct,
        wrongReason: correct ? null : q.answer === null ? ('BLANK' as const) : ('INCORRECT' as const),
        acceptedAnswers: key.acceptedAnswers,
        explanation: key.explanation,
        evidence: {
          quote: key.evidenceQuote,
          paragraph: key.evidenceParagraph,
          audioStart: key.evidenceStart,
          audioEnd: key.evidenceEnd,
        },
        wrongOptionReason: (!correct && q.answer && key.wrongOptionReasons[q.answer]) || null,
      }
    })
    const correct = marked.filter((q) => q.correct).length
    const sections: SectionDto[] = this.tests.find((t) => t.id === attempt.testId)!.sections
    const result: Result = {
      attemptId: attempt.id,
      skill: attempt.skill,
      scope: attempt.scope,
      mode: attempt.mode,
      testId: attempt.testId,
      testTitle: attempt.testTitle,
      submittedAt: attempt.submittedAt!,
      correct,
      total: marked.length,
      percentage: Math.round((correct * 1000) / marked.length) / 10,
      band: 5.5,
      bandNote: 'Estimated band. Real IELTS boundaries vary slightly by test.',
      transcripts: attempt.sections.flatMap((s, i) =>
        sections[i].transcript ? [{ sectionId: s.id, transcript: sections[i].transcript }] : [],
      ),
      questions: marked,
    }
    return ok(result)
  }

  private summary(a: Attempt) {
    const result = a.status === 'SUBMITTED' ? (this.result(a).body as Result) : null
    return {
      ...a,
      sections: undefined,
      sectionTitle: null,
      total: questions(a).length,
      correct: result?.correct ?? null,
      percentage: result?.percentage ?? null,
      band: result?.band ?? null,
    }
  }

  private iso(plusMs = 0) {
    return new Date(this.now() + plusMs).toISOString()
  }

  private async serveMedia(route: Route) {
    if (route.request().url().endsWith('.png')) {
      return route.fulfill({
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="300"><rect width="600" height="300" fill="#dde"/><text x="40" y="60" font-size="40">A</text><text x="300" y="200" font-size="40">B</text></svg>',
      })
    }
    const file = silence(this.audioSeconds)
    const range = (await route.request().headerValue('range'))?.match(/bytes=(\d+)-(\d*)/)
    const from = range ? Number(range[1]) : 0
    const to = range?.[2] ? Number(range[2]) : file.length - 1
    await route.fulfill({
      status: range ? 206 : 200,
      headers: {
        'Content-Type': 'audio/wav',
        'Accept-Ranges': 'bytes',
        ...(range && { 'Content-Range': `bytes ${from}-${to}/${file.length}` }),
      },
      body: file.subarray(from, to + 1),
    })
  }
}

const ok = (body: unknown): Reply => ({ status: 200, body })
const conflict = (message: string): Reply => ({ status: 409, body: { message } })
const questions = (a: Attempt) => a.sections.flatMap((s) => s.groups.flatMap((g) => g.questions))
const pageOf = (items: unknown[]) => ({ items, page: 0, size: 20, totalItems: items.length, totalPages: 1 })

function stored(id: number, test: unknown, status: TestStatus = 'PUBLISHED'): StoredTest {
  const copy = structuredClone(test) as TestRequest
  return { ...copy, id, status, createdAt: CREATED, updatedAt: CREATED, publishedAt: status === 'PUBLISHED' ? CREATED : null }
}

/** A silent WAV file: 8 kHz, 8 bits, mono. */
function silence(seconds: number) {
  const size = seconds * 8000
  const header = Buffer.alloc(44)
  header.write('RIFF', 0)
  header.writeUInt32LE(36 + size, 4)
  header.write('WAVEfmt ', 8)
  header.writeUInt32LE(16, 16)
  header.writeUInt16LE(1, 20)
  header.writeUInt16LE(1, 22)
  header.writeUInt32LE(8000, 24)
  header.writeUInt32LE(8000, 28)
  header.writeUInt16LE(1, 32)
  header.writeUInt16LE(8, 34)
  header.write('data', 36)
  header.writeUInt32LE(size, 40)
  return Buffer.concat([header, Buffer.alloc(size, 128)])
}
