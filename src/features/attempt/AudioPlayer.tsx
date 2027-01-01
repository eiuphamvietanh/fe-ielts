import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import { Pause, Play } from 'lucide-react'
import { formatSeconds } from '../../shared/config/labels'
import { useStored } from '../../shared/lib/useStored'
import { Button } from '../../shared/ui/Button'

const SPEEDS = [0.75, 1, 1.25, 1.5]
const BACK = [10, 5]

type Props = {
  ref?: Ref<HTMLAudioElement>
  src: string
  /** Names the recording for screen readers. */
  label: string
  onError: () => void
  onPlaying?: () => void
  onTime?: (seconds: number, playing: boolean) => void
}

/** The free player for practice and results: pause, move, go back and change the speed. */
export function AudioPlayer({ ref, src, label, onError, onPlaying, onTime }: Props) {
  const audio = useRef<HTMLAudioElement>(null)
  useImperativeHandle(ref, () => audio.current!)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [speed, setSpeed] = useStored('practice-speed', 1)

  useEffect(() => {
    if (audio.current) audio.current.playbackRate = speed
  }, [speed])

  const report = (e: { currentTarget: HTMLAudioElement }) => {
    setTime(e.currentTarget.currentTime)
    setPlaying(!e.currentTarget.paused)
    onTime?.(e.currentTarget.currentTime, !e.currentTarget.paused)
  }

  function move(seconds: number) {
    if (!audio.current) return
    audio.current.currentTime = Math.max(0, seconds)
    setTime(audio.current.currentTime)
  }

  function toggle() {
    const player = audio.current
    if (!player) return
    if (!player.paused) return player.pause()
    player.play().catch((error: unknown) => {
      // Pausing straight after playing also lands here, and is not a problem.
      if (!(error instanceof DOMException && error.name === 'AbortError')) onError()
    })
  }

  return (
    <div role="group" aria-label={`Player for ${label.toLowerCase()}`} className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <audio
        ref={audio}
        src={src}
        preload="metadata"
        aria-label={label}
        onLoadedMetadata={(e) => {
          e.currentTarget.playbackRate = speed // loading a file resets it
          setDuration(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)
        }}
        onPlaying={onPlaying}
        onPlay={report}
        onPause={report}
        onTimeUpdate={report}
        onSeeked={report}
        onError={onError}
      />
      <Button size="sm" className="size-11 px-0" aria-label={playing ? 'Pause' : 'Play'} onClick={toggle}>
        {playing ? <Pause className="size-5" aria-hidden /> : <Play className="size-5" aria-hidden />}
      </Button>
      {BACK.map((seconds) => (
        <Button
          key={seconds}
          variant="outline"
          size="sm"
          className="min-h-11 px-2"
          aria-label={`Back ${seconds} seconds`}
          onClick={() => move((audio.current?.currentTime ?? 0) - seconds)}
        >
          −{seconds}s
        </Button>
      ))}
      <div className="flex min-w-48 flex-1 items-center gap-3">
        <input
          type="range"
          aria-label="Position"
          aria-valuetext={`${formatSeconds(Math.floor(time))} of ${formatSeconds(duration)}`}
          min={0}
          max={duration || 1}
          step={1}
          value={Math.min(time, duration || 1)}
          disabled={duration === 0}
          onChange={(e) => move(Number(e.target.value))}
          className="h-11 min-w-0 flex-1 accent-ink"
        />
        <span className="text-body-sm tabular-nums">
          {formatSeconds(Math.floor(time))} / {formatSeconds(duration)}
        </span>
      </div>
      <label className="flex items-center gap-2 text-body-sm">
        Speed
        <select
          value={speed}
          onChange={(e) => setSpeed(Number(e.target.value))}
          className="min-h-11 rounded-control border border-input-border bg-input-bg px-2 text-body"
        >
          {SPEEDS.map((value) => (
            <option key={value} value={value}>
              {value}x
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}
