import { Check, CloudOff, LoaderCircle } from 'lucide-react'
import type { SaveStatus } from './answer-saver'

const CONTENT = {
  saving: { Icon: LoaderCircle, text: 'Saving' },
  saved: { Icon: Check, text: 'Saved' },
  retrying: { Icon: CloudOff, text: 'Not saved, retrying' },
}

export function SaveStatusText({ status }: { status: SaveStatus }) {
  const content = status === 'idle' ? null : CONTENT[status]
  return (
    <p role="status" className="flex min-w-20 items-center gap-1.5 text-body-sm">
      {content && (
        <>
          <content.Icon className="size-4" aria-hidden />
          {content.text}
        </>
      )}
    </p>
  )
}
