import { flushSync } from 'react-dom'

/** Lets navigate(..., { flushSync: true }) update the page before its promise resolves. */
export const flush = (update: () => unknown) => {
  flushSync(update)
  return undefined
}
