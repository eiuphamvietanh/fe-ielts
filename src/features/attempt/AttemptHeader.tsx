import type { ReactNode } from 'react'
import type { Attempt } from '../../shared/api/types'
import { MODE_NAMES } from '../../shared/config/labels'
import { skillInfo } from '../../shared/config/skills'
import { attemptTitle } from './attempt-title'

export function AttemptHeader({ attempt, children }: { attempt: Attempt; children: ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line bg-panel px-4 py-2 sm:px-8">
      <div className="min-w-0">
        <h1 className="truncate font-display text-title">{attemptTitle(attempt)}</h1>
        <p className="text-body-sm text-muted">
          {skillInfo(attempt.skill).name} · {MODE_NAMES[attempt.mode]} mode
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </header>
  )
}
