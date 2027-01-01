import type { ReactNode } from 'react'
import { errorMessage } from '../api/client'
import { Button } from './Button'

export function Loading({ label = 'Loading' }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 px-6 py-16 text-muted">
      <span aria-hidden className="size-5 animate-spin rounded-pill border-2 border-current border-t-transparent" />
      {label}…
    </div>
  )
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div role="alert" className="mx-auto max-w-reading px-6 py-16 text-center">
      <p>{errorMessage(error)}</p>
      {onRetry && (
        <Button variant="outline" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="border border-dashed border-line-strong px-6 py-12 text-center text-muted">{children}</div>
}
