import type { ReactNode } from 'react'
import type { Attempt } from '../../shared/api/types'
import { MODE_NAMES } from '../../shared/config/labels'
import { skillInfo } from '../../shared/config/skills'
import { attemptTitle } from './attempt-title'

export function AttemptHeader({ attempt, children }: { attempt: Attempt; children: ReactNode }) {
  return (
    <header className="flex items-center justify-between gap-x-3 gap-y-2 border-b md:flex-wrap md:gap-x-6 border-line bg-panel px-4 py-2 sm:px-8">
      <div className="min-w-0">
        <h1 className="truncate font-display text-title max-md:text-body">{attemptTitle(attempt)}</h1>
        <p className="truncate text-body-sm text-muted max-md:text-caption">
          {skillInfo(attempt.skill).name} · {MODE_NAMES[attempt.mode]} mode
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2 md:gap-3">{children}</div>
    </header>
  )
}
