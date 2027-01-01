import type { Attempt } from '../../shared/api/types'
import { Alert } from '../../shared/ui/Alert'
import { questionsOf } from './answers'

export function RejectedAlert({ attempt, rejected }: { attempt: Attempt; rejected: number[] }) {
  if (rejected.length === 0) return null
  const numbers = questionsOf(attempt.sections)
    .filter((q) => rejected.includes(q.id))
    .map((q) => q.number)
  return (
    <Alert>
      The server did not accept your answer to question {numbers.join(', ')}. Your other answers are saved. Please answer
      it again.
    </Alert>
  )
}
