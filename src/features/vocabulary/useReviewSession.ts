import { useCallback, useEffect, useRef, useState } from 'react'
import { isStatus } from '../../shared/api/client'
import type { MyWord, Rating } from '../../shared/api/types'
import { getReviews, reviewWord } from '../../shared/api/vocabulary'
import { useRefreshVocabulary } from './queries'

type Phase =
  | { name: 'loading' }
  | { name: 'cards'; cards: MyWord[] }
  | { name: 'done' }
  /** Loading failed. An exam is running if the status is 409. */
  | { name: 'failed'; error: unknown }

/**
 * Shows due words one at a time. The server decides when each comes back, so the list is asked for again whenever
 * it runs out: words still being learned return within minutes.
 */
export function useReviewSession() {
  const refresh = useRefreshVocabulary()
  const [phase, setPhase] = useState<Phase>({ name: 'loading' })
  const [sending, setSending] = useState<Rating | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [ratings, setRatings] = useState<Rating[]>([])
  const [learning, setLearning] = useState<Record<number, MyWord>>({})
  const busy = useRef(false)
  const shown = useRef(true)

  const load = useCallback(async () => {
    setError(null)
    setPhase({ name: 'loading' })
    try {
      const { items } = await getReviews()
      if (shown.current) setPhase(items.length > 0 ? { name: 'cards', cards: items } : { name: 'done' })
    } catch (e) {
      if (shown.current) setPhase({ name: 'failed', error: e })
    }
  }, [])

  useEffect(() => {
    shown.current = true
    // eslint-disable-next-line react-hooks/set-state-in-effect -- it starts as "loading" already
    void load()
    return () => {
      shown.current = false
    }
  }, [load])

  async function rate(rating: Rating) {
    if (busy.current || phase.name !== 'cards') return
    const [card, ...rest] = phase.cards
    busy.current = true
    setSending(rating)
    setError(null)
    try {
      const saved = await reviewWord(card.id, rating)
      void refresh()
      setRatings((old) => [...old, rating])
      setLearning((old) => ({ ...old, [saved.id]: saved }))
      if (rest.length > 0) setPhase({ name: 'cards', cards: rest })
      else await load()
    } catch (e) {
      // 409: reviewed already, or an exam is running. 404: removed in another tab. A new list tells which.
      if (isStatus(e, 409) || isStatus(e, 404)) await load()
      else setError(e) // keep the card, so nothing is skipped
    } finally {
      busy.current = false
      setSending(null)
    }
  }

  /** The earliest word still being learned, by the server's times. */
  const nextDue = Object.values(learning)
    .filter((w) => w.state === 'LEARNING' || w.state === 'RELEARNING')
    .map((w) => w.dueAt)
    .sort((a, b) => Date.parse(a) - Date.parse(b))[0]

  return { phase, sending, error, ratings, nextDue, rate, load }
}
