import { useState } from 'react'
import { ZoomIn } from 'lucide-react'
import { Alert } from '../../shared/ui/Alert'
import { Button } from '../../shared/ui/Button'
import { Dialog } from '../../shared/ui/Dialog'

const STEPS = [100, 150, 200, 300]

export function ZoomImage({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false)
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState(1)

  if (failed) {
    return (
      <Alert tone="warning">
        The image could not be loaded.{' '}
        <button type="button" className="font-semibold underline" onClick={() => setFailed(false)}>
          Try again
        </button>
      </Alert>
    )
  }
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group relative block cursor-zoom-in border border-line bg-panel"
        aria-label={`Enlarge image: ${alt}`}
      >
        <img src={src} alt={alt} onError={() => setFailed(true)} className="max-h-96 min-h-24 max-w-full bg-white object-contain" />
        <span className="absolute right-2 bottom-2 flex items-center gap-1 bg-ink px-2 py-1 text-caption text-inverse">
          <ZoomIn className="size-4" aria-hidden /> Enlarge
        </span>
      </button>
      {open && (
        <Dialog title={alt} onClose={() => setOpen(false)} className="w-[min(80rem,calc(100vw-2rem))]">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" disabled={step === 0} onClick={() => setStep(step - 1)}>
              Zoom out
            </Button>
            <Button variant="outline" size="sm" disabled={step === STEPS.length - 1} onClick={() => setStep(step + 1)}>
              Zoom in
            </Button>
            <span role="status" className="text-body-sm">
              {STEPS[step]}%
            </span>
            <Button size="sm" className="ml-auto" onClick={() => setOpen(false)}>
              Close
            </Button>
          </div>
          {/* Focusable, so the arrow keys can scroll it */}
          <div tabIndex={0} role="region" aria-label="Enlarged image" className="mt-4 h-[65dvh] overflow-auto border border-line">
            <img src={src} alt={alt} className="max-w-none bg-white" style={{ width: `${STEPS[step]}%` }} />
          </div>
        </Dialog>
      )}
    </>
  )
}
