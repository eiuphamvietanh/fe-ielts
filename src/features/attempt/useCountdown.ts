import { useEffect, useState } from 'react'
import type { TimedAttempt } from '../../shared/api/endpoints'

/**
 * Milliseconds until the deadline. It uses the server's clock for the start and performance.now() for the
 * time since then, so a wrong or changed device clock makes no difference.
 */
export function useCountdown({ deadline, serverTime, clockAnchor }: TimedAttempt) {
  const endsAt = clockAnchor + (Date.parse(deadline ?? serverTime) - Date.parse(serverTime))
  const [now, setNow] = useState(() => performance.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(performance.now()), 250)
    return () => clearInterval(timer)
  }, [])
  return Math.max(0, endsAt - now)
}
