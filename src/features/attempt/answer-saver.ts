import { ApiError } from '../../shared/api/client'
import type { Answer } from '../../shared/api/types'
import type { Answers } from './answers'

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'retrying'
export type SaverState = {
  answers: Answers
  status: SaveStatus
  /** The server refused a save with 409, so the attempt may have ended. */
  ended: boolean
  /** Questions whose answer the server refused. They are not sent again until they change. */
  rejected: number[]
}

type Options = {
  storageKey: string
  initial: Answers
  units: number[][]
  send: (answers: Answer[], keepalive: boolean) => Promise<void>
}

const DELAY = 1000
const RETRY_DELAYS = [2000, 4000, 8000, 15000]

// Saves for one attempt run one at a time, even if the page was closed and opened again meanwhile.
const queues = new Map<string, Promise<unknown>>()

function inOrder<T>(key: string, job: () => Promise<T>): Promise<T> {
  const result = (queues.get(key) ?? Promise.resolve()).then(job, job)
  queues.set(key, result)
  return result
}

/**
 * Keeps the answers on screen and saves changes. Every unsaved change is also in localStorage until the
 * server has accepted exactly that value, so a refresh or a lost connection loses nothing.
 */
export class AnswerSaver {
  private state: SaverState
  private readonly options: Options
  private readonly pending = new Map<number, string | null>()
  private readonly listeners = new Set<() => void>()
  private timer: ReturnType<typeof setTimeout> | undefined
  private running: Promise<void> | null = null
  private failures = 0
  private active = false

  constructor(options: Options) {
    this.options = options
    const answers = { ...options.initial }
    for (const [id, value] of Object.entries(this.readStorage())) {
      if (!(id in answers)) continue
      this.pending.set(Number(id), value)
      answers[Number(id)] = value
    }
    this.state = { answers, status: 'idle', ended: false, rejected: [] }
  }

  getState = () => this.state

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  start() {
    this.active = true
    window.addEventListener('online', this.saveNow)
    window.addEventListener('pagehide', this.saveBeforeLeaving)
    document.addEventListener('visibilitychange', this.saveWhenHidden)
    if (this.pending.size > 0) void this.flush()
  }

  /** Leaving the page: send what is left once. Anything that fails stays in localStorage. */
  stop() {
    this.active = false
    window.removeEventListener('online', this.saveNow)
    window.removeEventListener('pagehide', this.saveBeforeLeaving)
    document.removeEventListener('visibilitychange', this.saveWhenHidden)
    void this.flush()
  }

  change(changes: Answers) {
    const ids = Object.keys(changes).map(Number)
    for (const id of ids) this.pending.set(id, changes[id])
    this.writeStorage({ ...this.readStorage(), ...changes })
    this.update({
      answers: { ...this.state.answers, ...changes },
      rejected: this.state.rejected.filter((id) => !ids.includes(id)),
      status: this.state.status === 'retrying' ? 'retrying' : 'saving',
    })
    if (this.failures === 0) this.schedule(DELAY)
  }

  /** Saves everything now. Resolves to true when the server has every answer. */
  async flush(keepalive = false): Promise<boolean> {
    clearTimeout(this.timer)
    if (this.running) await this.running
    if (this.pending.size > 0 && !this.state.ended) {
      this.running ??= this.save(keepalive).finally(() => (this.running = null))
      await this.running
    }
    return this.pending.size === 0
  }

  /** Forgets unsaved answers, once the attempt can no longer take them. */
  discard() {
    clearTimeout(this.timer)
    this.pending.clear()
    this.writeStorage({})
  }

  private saveNow = () => void this.flush()
  private saveBeforeLeaving = () => {
    // A save that is already running must finish first. The rest waits in localStorage.
    if (!this.running) void this.flush(true)
  }
  private saveWhenHidden = () => {
    if (document.visibilityState === 'hidden') this.saveBeforeLeaving()
  }

  private async save(keepalive: boolean) {
    const units = this.options.units.filter((unit) => unit.some((id) => this.pending.has(id)))
    this.update({ status: this.failures > 0 ? 'retrying' : 'saving' })
    try {
      await this.sendUnits(units, keepalive)
      this.failures = 0
    } catch (error) {
      this.handleFailure(error)
      return
    }
    if (this.pending.size > 0) {
      this.schedule(DELAY) // changed while the request was running
    } else {
      this.update({ status: this.state.rejected.length > 0 ? 'idle' : 'saved' })
    }
  }

  private async sendUnits(units: number[][], keepalive: boolean) {
    let sent: Answer[] = []
    try {
      await inOrder(this.options.storageKey, () => {
        // Read here, so a save that waited in the queue sends the newest answers.
        sent = units.flat().map((id) => ({ questionId: id, value: this.state.answers[id] ?? null }))
        return this.options.send(sent, keepalive)
      })
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 400)) throw error
      // One invalid answer rejects the whole request, so find it and save the others.
      if (units.length > 1) {
        for (const unit of units) await this.sendUnits([unit], keepalive)
        return
      }
      this.update({ rejected: [...new Set([...this.state.rejected, ...units.flat()])] })
    }
    this.forget(sent)
  }

  private handleFailure(error: unknown) {
    const status = error instanceof ApiError ? error.status : 0
    if (status === 409) {
      this.discard()
      this.update({ ended: true, status: 'idle' })
      return
    }
    this.update({ status: 'retrying' })
    if (status === 401) return // the login page opens, and the answers are sent after returning
    const delay = RETRY_DELAYS[Math.min(this.failures, RETRY_DELAYS.length - 1)]
    this.failures++
    this.schedule(delay)
  }

  private schedule(delay: number) {
    clearTimeout(this.timer)
    if (this.active) this.timer = setTimeout(this.saveNow, delay)
  }

  // Only drops values that have not changed since they were sent.
  private forget(sent: Answer[]) {
    const stored = this.readStorage()
    for (const { questionId, value } of sent) {
      if (this.pending.get(questionId) === value) this.pending.delete(questionId)
      if (stored[questionId] === value) delete stored[questionId]
    }
    this.writeStorage(stored)
  }

  private update(change: Partial<SaverState>) {
    this.state = { ...this.state, ...change }
    this.listeners.forEach((listener) => listener())
  }

  private readStorage(): Answers {
    try {
      return JSON.parse(localStorage.getItem(this.options.storageKey) ?? '{}') as Answers
    } catch {
      return {}
    }
  }

  private writeStorage(answers: Answers) {
    try {
      if (Object.keys(answers).length === 0) localStorage.removeItem(this.options.storageKey)
      else localStorage.setItem(this.options.storageKey, JSON.stringify(answers))
    } catch {
      // Storage is full or blocked. Saving to the server still works.
    }
  }
}
