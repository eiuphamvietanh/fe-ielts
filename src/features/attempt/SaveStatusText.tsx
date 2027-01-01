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
    <p role="status" className="flex items-center md:min-w-20 gap-1.5 text-body-sm">
      {content && (
        <>
          <content.Icon className="size-4" aria-hidden />
          {/* Phones have room for the icon only, unless something is wrong */}
          <span className={status === 'retrying' ? 'max-md:w-16' : 'max-md:sr-only'}>{content.text}</span>
        </>
      )}
    </p>
  )
}
