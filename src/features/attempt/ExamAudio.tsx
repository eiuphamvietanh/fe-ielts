import { useEffect, useRef, useState } from 'react'
import { Volume2 } from 'lucide-react'
import type { SectionView } from '../../shared/api/types'
import { readStored, useStored, writeStored } from '../../shared/lib/useStored'
import { formatSeconds } from '../../shared/config/labels'
import { Alert } from '../../shared/ui/Alert'
import { Button } from '../../shared/ui/Button'
import { usePreloadedAudio } from './preload-audio'

type Position = { index: number; time: number }
type Props = { sections: SectionView[]; storageKey: string; locked: boolean; secondsLeft: number }

const BLOCKED_KEYS: MediaSessionAction[] = ['pause', 'stop', 'seekto', 'seekbackward', 'seekforward', 'previoustrack', 'nexttrack']

/** Plays every part once, in order. Volume is the only control, and a refresh continues from the same second. */
export function ExamAudio({ sections, storageKey, locked, secondsLeft }: Props) {
  const parts = sections.filter((s) => s.audioUrl)
  const [start] = useState<Position>(() => readStored(storageKey, { index: 0, time: 0 }))
  const [index, setIndex] = useState(start.index)
  const [status, setStatus] = useState<'waiting' | 'playing' | 'failed'>('waiting')
  const [volume, setVolume] = useStored('exam-volume', 1)
  const audio = useRef<HTMLAudioElement>(null)
  const part = parts[index]
  usePreloadedAudio(parts[index + 1]?.audioUrl)

  useEffect(() => {
    if (audio.current) audio.current.volume = volume
  }, [volume, index])

  useEffect(() => {
    if (locked) audio.current?.pause()
  }, [locked])

  // Keyboard and headphone buttons must not pause or move the recording.
  useEffect(() => {
    const session = 'mediaSession' in navigator ? navigator.mediaSession : null
    const set = (handler: (() => void) | null) => {
      for (const action of BLOCKED_KEYS) {
        try {
          session?.setActionHandler(action, handler)
        } catch {
          // This browser does not know the action.
        }
      }
    }
    set(() => {})
    return () => set(null)
  }, [])

  async function play() {
    setStatus('playing')
    try {
      await audio.current?.play()
    } catch {
      setStatus('waiting') // the browser blocked it, so show the button again
    }
  }

  function next() {
    writeStored(storageKey, { index: index + 1, time: 0 })
    setIndex(index + 1)
  }

  const position = () => readStored<Position>(storageKey, { index, time: 0 })

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-line bg-panel px-4 py-3 sm:px-8">
      {part && (
        <audio
          // One element for every part: phones only let an element that was started by a tap play on its own.
          ref={audio}
          src={part.audioUrl!}
          preload="auto"
          autoPlay={status === 'playing'}
          onLoadedMetadata={(e) => {
            const saved = position()
            if (saved.index === index && saved.time > 0) e.currentTarget.currentTime = saved.time
          }}
          onTimeUpdate={(e) => {
            if (e.currentTarget.currentTime > 0) writeStored(storageKey, { index, time: e.currentTarget.currentTime })
          }}
          onPause={(e) => {
            if (!locked && status === 'playing' && !e.currentTarget.ended) void play()
          }}
          onEnded={next}
          onError={() => setStatus('failed')}
        />
      )}
      {!part ? (
        <>
          <p role="status">The recording has finished.</p>
          {!locked && (
            <p className="font-semibold">
              Final review: <span className="tabular-nums">{formatSeconds(secondsLeft)}</span> to check your answers
            </p>
          )}
        </>
      ) : locked ? null : status === 'waiting' ? (
        <>
          <Button onClick={() => void play()}>
            {start.index > 0 || start.time > 0 ? 'Continue the recording' : 'Start the recording'}
          </Button>
          <p className="text-body-sm text-muted">It plays once and cannot be paused.</p>
        </>
      ) : status === 'failed' ? (
        <Alert className="flex flex-wrap items-center gap-3">
          The recording could not be loaded. The clock is still running.
          <Button
            size="sm"
            onClick={() => {
              audio.current?.load()
              void play()
            }}
          >
            Try again
          </Button>
        </Alert>
      ) : (
        <p role="status">
          Playing part {part.order} of {sections.length}
        </p>
      )}
      <label className="ml-auto flex items-center gap-2 text-body-sm">
        <Volume2 className="size-5" aria-hidden />
        Volume
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={volume}
          onChange={(e) => setVolume(Number(e.target.value))}
          className="w-32 accent-ink"
        />
      </label>
    </div>
  )
}
