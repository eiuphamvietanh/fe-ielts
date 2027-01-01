import { useEffect, type ReactNode } from 'react'
import { cn } from '../lib/cn'

type Props = { title: string; intro?: ReactNode; actions?: ReactNode; className?: string; children: ReactNode }

export function Page({ title, intro, actions, className, children }: Props) {
  useEffect(() => {
    document.title = `${title} | Shark IELTS`
  }, [title])

  return (
    <div className={cn('mx-auto max-w-page px-4 py-10 sm:px-6 sm:py-14', className)}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-display">{title}</h1>
          {intro && <div className="mt-3 max-w-reading text-muted">{intro}</div>}
        </div>
        {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
      </div>
      <div className="mt-8">{children}</div>
    </div>
  )
}
