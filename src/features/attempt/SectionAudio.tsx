import { useState } from 'react'
import type { SectionView } from '../../shared/api/types'
import { Alert } from '../../shared/ui/Alert'

/** The practice player: pause, move and replay freely. */
export function SectionAudio({ section }: { section: SectionView }) {
  const [failed, setFailed] = useState(false)
  if (!section.audioUrl) return <p className="text-body-sm text-muted">This part has no recording.</p>
  if (failed) {
    return (
      <Alert tone="warning">
        The recording could not be loaded.{' '}
        <button type="button" className="font-semibold underline" onClick={() => setFailed(false)}>
          Try again
        </button>
      </Alert>
    )
  }
  return (
    <audio
      controls
      preload="metadata"
      src={section.audioUrl}
      aria-label={`Recording for part ${section.order}`}
      onError={() => setFailed(true)}
      className="w-full"
    />
  )
}
