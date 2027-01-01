import { useState } from 'react'
import type { MyWord } from '../../shared/api/types'
import { formatDate } from '../../shared/config/labels'

/** The server decides when a word comes back. This only shows its time in the student's own time zone. */
export function NextReview({ saved }: { saved: MyWord }) {
  const [now] = useState(() => Date.now())
  return (
    <span className="text-body-sm text-muted">
      {Date.parse(saved.dueAt) <= now ? 'Ready to review' : `Next review: ${formatDate(saved.dueAt)}`}
    </span>
  )
}
