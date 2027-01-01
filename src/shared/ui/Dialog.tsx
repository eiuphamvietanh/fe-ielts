import { useEffect, useId, useRef, type ReactNode } from 'react'
import { cn } from '../lib/cn'

type Props = { title: string; onClose: () => void; children: ReactNode; className?: string }

/** A modal window. Render it only while it is open. The browser traps focus and handles Escape. */
export function Dialog({ title, onClose, children, className }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    const opener = document.activeElement
    if (dialog && !dialog.open) dialog.showModal()
    return () => {
      dialog?.close()
      if (opener instanceof HTMLElement) opener.focus()
    }
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      className={cn(
        'm-auto max-h-[90dvh] w-[min(32rem,calc(100vw-2rem))] overflow-y-auto rounded-modal bg-panel p-6 text-ink shadow-modal backdrop:bg-black/60 sm:p-8',
        className,
      )}
    >
      <h2 id={titleId} className="font-display text-heading">
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </dialog>
  )
}
