import { isStatus } from '../../shared/api/client'
import { getAttempt, submitAttempt } from '../../shared/api/endpoints'

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

type Options = {
  id: number
  /** Saves what is left. The server takes saves for only 5 seconds after the deadline. */
  flush: () => Promise<unknown>
  cancelled: () => boolean
  onProblem: () => void
}

/** Runs when the time is up. Resolves once the exam has ended on the server, or when the user is logged out. */
export async function finishExam({ id, flush, cancelled, onProblem }: Options) {
  await Promise.race([flush(), sleep(4000)])
  while (!cancelled()) {
    try {
      await submitAttempt(id)
      return
    } catch (error) {
      if (isStatus(error, 401)) return
      if (!isStatus(error, 409)) onProblem()
    }
    // A 409 can also mean that the server's clock has a moment left. Ask it before trying again.
    try {
      if ((await getAttempt(id)).status !== 'IN_PROGRESS') return
    } catch (error) {
      if (isStatus(error, 401)) return
      onProblem()
    }
    await sleep(1000)
  }
}
