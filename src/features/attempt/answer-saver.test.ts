import { ApiError } from '../../shared/api/client'
import type { Answer } from '../../shared/api/types'
import { AnswerSaver } from './answer-saver'

const KEY = 'answers:u1:7'
type Send = (answers: Answer[], keepalive: boolean) => Promise<void>

function setup(send: Send, initial = { 1: null, 2: null, 3: null, 4: null }) {
  const spy = vi.fn(send)
  // Questions 3 and 4 are one "Choose TWO"
  const saver = new AnswerSaver({ storageKey: KEY, initial, units: [[1], [2], [3, 4]], send: spy })
  saver.start()
  return { saver, send: spy, sent: () => spy.mock.calls.map(([answers]) => answers) }
}
const stored = () => JSON.parse(localStorage.getItem(KEY) ?? '{}')
const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms)

describe('AnswerSaver', () => {
  beforeEach(() => vi.useFakeTimers())

  it('saves once, about a second after the last change', async () => {
    const { saver, sent } = setup(async () => {})
    saver.change({ 1: 'a' })
    await wait(600)
    saver.change({ 1: 'ab' })
    await wait(600)
    expect(sent()).toEqual([])
    expect(stored()).toEqual({ 1: 'ab' })
    await wait(500)
    expect(sent()).toEqual([[{ questionId: 1, value: 'ab' }]])
    expect(saver.getState().status).toBe('saved')
    expect(stored()).toEqual({})
  })

  it('sends null to clear an answer', async () => {
    const { saver, sent } = setup(async () => {})
    saver.change({ 2: null })
    await wait(1000)
    expect(sent()).toEqual([[{ questionId: 2, value: null }]])
  })

  it('always sends every question of a "Choose TWO"', async () => {
    const { saver, sent } = setup(async () => {})
    saver.change({ 3: 'A', 4: 'C' })
    await wait(1000)
    saver.change({ 4: 'D' })
    await wait(1000)
    expect(sent()[1]).toEqual([
      { questionId: 3, value: 'A' },
      { questionId: 4, value: 'D' },
    ])
  })

  it('never runs two saves at once, and sends the newest value last', async () => {
    let finish = () => {}
    let running = 0
    const { saver, sent } = setup(async () => {
      expect(++running).toBe(1)
      await new Promise<void>((resolve) => (finish = resolve))
      running--
    })
    saver.change({ 1: 'old' })
    await wait(1000)
    saver.change({ 1: 'new' })
    await wait(5000)
    expect(sent()).toHaveLength(1)
    expect(stored()).toEqual({ 1: 'new' })
    finish()
    await wait(1000)
    finish()
    await wait(0)
    expect(sent().map(([a]) => a.value)).toEqual(['old', 'new'])
    expect(stored()).toEqual({})
  })

  it('waits for the save of a closed page before a reopened page saves', async () => {
    const finish: (() => void)[] = []
    const slow = () => new Promise<void>((resolve) => finish.push(resolve))
    const first = setup(slow)
    first.saver.change({ 1: 'old' })
    first.saver.stop()
    await wait(0)
    const second = setup(slow)
    second.saver.change({ 1: 'new' })
    await wait(3000)
    expect(second.send).not.toHaveBeenCalled()
    finish[0]()
    await wait(0)
    expect(second.sent().at(-1)).toEqual([{ questionId: 1, value: 'new' }])
    expect(stored()).toEqual({ 1: 'new' })
    finish[1]()
    await wait(0)
  })

  it('keeps retrying after a lost connection, and saves at once when it returns', async () => {
    let online = false
    const { saver, send } = setup(async () => {
      if (!online) throw new ApiError(0)
    })
    saver.change({ 1: 'a' })
    await wait(1000)
    expect(saver.getState().status).toBe('retrying')
    await wait(2000)
    expect(send).toHaveBeenCalledTimes(2)
    expect(stored()).toEqual({ 1: 'a' })
    online = true
    window.dispatchEvent(new Event('online'))
    await wait(0)
    expect(saver.getState().status).toBe('saved')
    expect(stored()).toEqual({})
  })

  it('restores unsaved answers after a refresh and sends them', async () => {
    localStorage.setItem(KEY, JSON.stringify({ 1: 'kept', 99: 'not in this attempt' }))
    const { saver, sent } = setup(async () => {})
    expect(saver.getState().answers[1]).toBe('kept')
    await wait(0)
    expect(sent()).toEqual([[{ questionId: 1, value: 'kept' }]])
  })

  it('saves the other answers when the server refuses one', async () => {
    const { saver, sent } = setup(async (answers) => {
      if (answers.some((a) => a.value === 'bad')) throw new ApiError(400, { message: 'not an option' })
    })
    saver.change({ 1: 'good', 2: 'bad' })
    await wait(1000)
    expect(sent()).toHaveLength(3)
    expect(saver.getState().rejected).toEqual([2])
    expect(stored()).toEqual({})
    saver.change({ 2: 'fixed' })
    expect(saver.getState().rejected).toEqual([])
    await wait(1000)
    expect(saver.getState().status).toBe('saved')
  })

  it('stops and reports when the attempt has ended', async () => {
    const { saver, send } = setup(async () => {
      throw new ApiError(409, { message: 'This attempt has ended' })
    })
    saver.change({ 1: 'a' })
    await wait(60_000)
    expect(send).toHaveBeenCalledOnce()
    expect(saver.getState().ended).toBe(true)
  })

  it('sends changes with keepalive when the page closes', async () => {
    const { saver, send } = setup(async () => {})
    saver.change({ 1: 'a' })
    window.dispatchEvent(new Event('pagehide'))
    await wait(0)
    expect(send).toHaveBeenCalledWith([{ questionId: 1, value: 'a' }], true)
  })
})
