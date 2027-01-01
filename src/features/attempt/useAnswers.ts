import { useEffect, useState, useSyncExternalStore } from 'react'
import { saveAnswers } from '../../shared/api/endpoints'
import type { Attempt } from '../../shared/api/types'
import { savedAnswers, saveUnits } from './answers'
import { AnswerSaver } from './answer-saver'

export function useAnswers(attempt: Attempt, userId: string) {
  const [saver] = useState(
    () =>
      new AnswerSaver({
        storageKey: `answers:${userId}:${attempt.id}`,
        initial: savedAnswers(attempt.sections),
        units: saveUnits(attempt.sections),
        send: (answers, keepalive) => saveAnswers(attempt.id, answers, keepalive),
      }),
  )
  useEffect(() => {
    saver.start()
    return () => saver.stop()
  }, [saver])
  return { saver, ...useSyncExternalStore(saver.subscribe, saver.getState) }
}
