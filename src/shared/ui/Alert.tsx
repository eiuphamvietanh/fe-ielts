import type { ReactNode } from 'react'
import { cn } from '../lib/cn'

const tones = {
  danger: 'border-danger bg-danger-subtle',
  warning: 'border-warning bg-warning-subtle',
  success: 'border-success bg-success-subtle',
  info: 'border-line-strong bg-panel-muted',
}

type Props = { tone?: keyof typeof tones; className?: string; children: ReactNode }

export function Alert({ tone = 'danger', className, children }: Props) {
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cn('border-l-4 px-4 py-3 text-body-sm text-ink', tones[tone], className)}
    >
      {children}
    </div>
  )
}
