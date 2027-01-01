import { useEffect, useRef, useState } from 'react'
import { Play } from 'lucide-react'
import type { Evidence, SectionView } from '../../shared/api/types'
import { formatSeconds } from '../../shared/config/labels'
import { Alert } from '../../shared/ui/Alert'
import { Button } from '../../shared/ui/Button'
import { AudioPlayer } from '../attempt/AudioPlayer'
import { Lookup } from '../attempt/Highlightable'
import { findQuote } from './find-quote'

export type ShownEvidence = Evidence & { number: number }

function Highlighted({ text, quote, block = 'center' }: { text: string; quote: string | null; block?: ScrollLogicalPosition }) {
  const ref = useRef<HTMLElement>(null)
  const found = findQuote(text, quote)
  const start = found?.[0]

  useEffect(() => {
    if (start !== undefined) ref.current?.scrollIntoView({ block })
  }, [start, quote, block])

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
    <Lookup sectionId={section.id}>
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
    </Lookup>
  )
}

type TranscriptProps = { section: SectionView; transcript: string | null; shown: ShownEvidence | null; all: ShownEvidence[] }

export function TranscriptEvidence({ section, transcript, shown, all }: TranscriptProps) {
  const audio = useRef<HTMLAudioElement>(null)
  const stopAt = useRef<number | null>(null)
  const [failed, setFailed] = useState(false)
  const [follow, setFollow] = useState(true)
  const [now, setNow] = useState<number | null>(null) // null while paused
  // The transcript has no times of its own, so it follows the sentences that hold the answers.
  const spoken =
    follow && now !== null
      ? all.find((e) => e.audioStart !== null && e.audioEnd !== null && now >= e.audioStart && now <= e.audioEnd)
      : undefined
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
          <AudioPlayer
            ref={audio}
            src={section.audioUrl}
            label={`Recording for part ${section.order}`}
            onError={() => setFailed(true)}
            onPlaying={() => setFailed(false)}
            onTime={(seconds, playing) => {
              setNow(playing ? seconds : null)
              if (stopAt.current !== null && seconds >= stopAt.current) {
                stopAt.current = null
                audio.current?.pause()
              }
            }}
          />
          <label className="flex min-h-11 w-fit cursor-pointer items-center gap-3 text-body-sm">
            <input
              type="checkbox"
              checked={follow}
              onChange={(e) => setFollow(e.target.checked)}
              className="size-4 accent-ink"
            />
            Mark each answer in the transcript as it is spoken
          </label>
          {failed && <Alert tone="warning">The recording could not be loaded.</Alert>}
          {shown && start !== null && end !== null && (
            <Button variant="outline" size="sm" onClick={() => void playClip()}>
              <Play className="size-4" aria-hidden />
              Play the answer to question {shown.number} ({formatSeconds(start)} to {formatSeconds(end)})
            </Button>
          )}
        </div>
      )}
      <Lookup sectionId={section.id}>
        <p className="text-passage whitespace-pre-line">
          <Highlighted text={transcript ?? 'There is no transcript.'} quote={(spoken ?? shown)?.quote ?? null} block={spoken ? 'nearest' : 'center'} />
        </p>
      </Lookup>
    </>
  )
}
