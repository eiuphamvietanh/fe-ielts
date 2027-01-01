import { useEffect, useRef, useState } from 'react'
import { Play } from 'lucide-react'
import type { Evidence, SectionView } from '../../shared/api/types'
import { formatSeconds } from '../../shared/config/labels'
import { Alert } from '../../shared/ui/Alert'
import { Button } from '../../shared/ui/Button'
import { findQuote } from './find-quote'

export type ShownEvidence = Evidence & { number: number }

function Highlighted({ text, quote }: { text: string; quote: string | null }) {
  const ref = useRef<HTMLElement>(null)
  const found = findQuote(text, quote)
  const start = found?.[0]

  useEffect(() => {
    if (start !== undefined) ref.current?.scrollIntoView({ block: 'center' })
  }, [start, quote])

  if (!found) return text
  return (
    <>
      {text.slice(0, found[0])}
      <mark ref={ref} className="bg-highlight text-ink underline decoration-2 underline-offset-4">
        {text.slice(...found)}
      </mark>
      {text.slice(found[1])}
    </>
  )
}

export function PassageEvidence({ section, shown }: { section: SectionView; shown: ShownEvidence | null }) {
  return (
    <div className="space-y-5 text-passage">
      {section.paragraphs.map((p, i) => (
        <div key={i} className="flex gap-4">
          {p.label && <strong className="w-5 shrink-0">{p.label}</strong>}
          <p className="whitespace-pre-line">
            <Highlighted text={p.text ?? ''} quote={shown && shown.paragraph === p.label ? shown.quote : null} />
          </p>
        </div>
      ))}
    </div>
  )
}

type TranscriptProps = { section: SectionView; transcript: string | null; shown: ShownEvidence | null }

export function TranscriptEvidence({ section, transcript, shown }: TranscriptProps) {
  const audio = useRef<HTMLAudioElement>(null)
  const stopAt = useRef<number | null>(null)
  const [failed, setFailed] = useState(false)
  const start = shown?.audioStart ?? null
  const end = shown?.audioEnd ?? null

  async function playClip() {
    const player = audio.current
    if (!player || start === null) return
    stopAt.current = null
    player.currentTime = start
    try {
      await player.play()
      stopAt.current = end
    } catch {
      setFailed(true)
    }
  }

  return (
    <>
      {section.audioUrl && (
        <div className="mb-5 space-y-3">
          <audio
            ref={audio}
            controls
            preload="metadata"
            src={section.audioUrl}
            aria-label={`Recording for part ${section.order}`}
            onError={() => setFailed(true)}
            onPlaying={() => setFailed(false)}
            onTimeUpdate={(e) => {
              if (stopAt.current !== null && e.currentTarget.currentTime >= stopAt.current) {
                stopAt.current = null
                e.currentTarget.pause()
              }
            }}
            className="w-full"
          />
          {failed && <Alert tone="warning">The recording could not be loaded.</Alert>}
          {shown && start !== null && end !== null && (
            <Button variant="outline" size="sm" onClick={() => void playClip()}>
              <Play className="size-4" aria-hidden />
              Play the answer to question {shown.number} ({formatSeconds(start)} to {formatSeconds(end)})
            </Button>
          )}
        </div>
      )}
      <p className="text-passage whitespace-pre-line">
        <Highlighted text={transcript ?? 'There is no transcript.'} quote={shown?.quote ?? null} />
      </p>
    </>
  )
}
