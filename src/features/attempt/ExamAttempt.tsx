import { useMutation } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { Clock } from 'lucide-react'
import { errorMessage } from '../../shared/api/client'
import { quitAttempt, type TimedAttempt } from '../../shared/api/endpoints'
import { formatSeconds } from '../../shared/config/labels'
import { cn } from '../../shared/lib/cn'
import { useStored } from '../../shared/lib/useStored'
import { Alert } from '../../shared/ui/Alert'
import { Button } from '../../shared/ui/Button'
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog'
import { AttemptHeader } from './AttemptHeader'
import { ExamAudio } from './ExamAudio'
import { finishExam } from './finish-exam'
import { shellProps, useDisplay } from './display'
import { RejectedAlert } from './RejectedAlert'
import { SaveStatusText } from './SaveStatusText'
import { TestMenu } from './TestMenu'
import { TestWorkspace } from './TestWorkspace'
import { useAnswers } from './useAnswers'
import { useCountdown } from './useCountdown'

type Props = { attempt: TimedAttempt; userId: string; onEnded: () => void }

export function ExamAttempt({ attempt, userId, onEnded }: Props) {
  const navigate = useNavigate()
  const { saver, answers, status, ended, rejected } = useAnswers(attempt, userId)
  const [flags, setFlags] = useStored<number[]>(`flags:${userId}:${attempt.id}`, [])
  const [display, setDisplay] = useDisplay()
  const [confirming, setConfirming] = useState(false)
  const [problem, setProblem] = useState(false)
  const seconds = Math.ceil(useCountdown(attempt) / 1000)
  const timeUp = seconds <= 0

  useEffect(() => {
    if (ended) onEnded()
  }, [ended, onEnded])

  // A computer that slept may have a slow clock, so check the time again on returning.
  useEffect(() => {
    const check = () => {
      if (document.visibilityState === 'visible') onEnded()
    }
    document.addEventListener('visibilitychange', check)
    return () => document.removeEventListener('visibilitychange', check)
  }, [onEnded])

  useEffect(() => {
    if (!timeUp) return
    let cancelled = false
    void finishExam({
      id: attempt.id,
      flush: () => saver.flush(),
      cancelled: () => cancelled,
      onProblem: () => setProblem(true),
    }).then(() => {
      if (!cancelled) onEnded() // the page then opens the result
    })
    return () => {
      cancelled = true
    }
  }, [timeUp, attempt.id, saver, onEnded])

  const quit = useMutation({
    mutationFn: () => quitAttempt(attempt.id),
    onSuccess: () => {
      saver.discard()
      return navigate('/history', { replace: true })
    },
  })

  return (
    <div {...shellProps(display)}>
      <AttemptHeader attempt={attempt}>
        <SaveStatusText status={status} />
        <p
          role="timer"
          aria-label="Time left"
          className={cn(
            'flex items-center gap-2 border px-3 py-1 text-title font-bold tabular-nums max-md:gap-1 max-md:px-2 max-md:text-body',
            seconds <= 300 ? 'border-danger text-danger' : 'border-ink',
          )}
        >
          <Clock className="size-5 max-md:size-4" aria-hidden />
          {formatSeconds(seconds)}
        </p>
        <TestMenu
          display={display}
          onChange={setDisplay}
          phoneActions={(close) => (
            <Button
              variant="outline"
              disabled={timeUp}
              onClick={() => {
                close()
                setConfirming(true)
              }}
            >
              Quit exam
            </Button>
          )}
        />
        <Button variant="outline" size="sm" className="max-md:hidden" disabled={timeUp} onClick={() => setConfirming(true)}>
          Quit exam
        </Button>
      </AttemptHeader>
      {/* Always here, so screen readers announce each change once */}
      <div role="status">
        {timeUp ? (
          <p className="bg-ink px-4 py-3 text-center font-semibold text-inverse">
            Time is up. Submitting your answers…
            {problem && ' The server cannot be reached. Keep this page open and we will keep trying.'}
          </p>
        ) : seconds <= 600 ? (
          <p className="bg-warning-soft px-4 py-2 text-center font-semibold">
            {seconds <= 300 ? 'Less than 5 minutes left' : 'Less than 10 minutes left'}
          </p>
        ) : null}
      </div>
      <RejectedAlert attempt={attempt} rejected={rejected} />
      {attempt.skill === 'LISTENING' && (
        <ExamAudio sections={attempt.sections} storageKey={`audio:${userId}:${attempt.id}`} locked={timeUp} secondsLeft={seconds} />
      )}
      <main className="flex min-h-0 flex-1 flex-col">
        <TestWorkspace
          skill={attempt.skill}
          sections={attempt.sections}
          answers={answers}
          onChange={(changes) => saver.change(changes)}
          flags={flags}
          onFlagsChange={setFlags}
          highlightsKey={`highlights:${userId}:${attempt.id}`}
          locked={timeUp}
        />
      </main>
      {confirming && !timeUp && (
        <ConfirmDialog
          title="Quit this exam?"
          confirmLabel="Quit exam"
          cancelLabel="Keep going"
          danger
          busy={quit.isPending}
          error={quit.error && errorMessage(quit.error)}
          onConfirm={() => quit.mutate()}
          onClose={() => setConfirming(false)}
        >
          <Alert tone="warning">You will get no score, and the answers will not be shown.</Alert>
          <p>This cannot be undone.</p>
        </ConfirmDialog>
      )}
    </div>
  )
}
