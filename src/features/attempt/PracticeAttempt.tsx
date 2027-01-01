import { useMutation } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { ApiError, errorMessage } from '../../shared/api/client'
import { submitAttempt } from '../../shared/api/endpoints'
import type { Attempt, SectionView } from '../../shared/api/types'
import { skillInfo } from '../../shared/config/skills'
import { useStored } from '../../shared/lib/useStored'
import { Alert } from '../../shared/ui/Alert'
import { Button } from '../../shared/ui/Button'
import { buttonClasses } from '../../shared/ui/button-classes'
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog'
import { AttemptHeader } from './AttemptHeader'
import { shellProps, useDisplay } from './display'
import { RejectedAlert } from './RejectedAlert'
import { SaveStatusText } from './SaveStatusText'
import { SectionAudio } from './SectionAudio'
import { TestMenu } from './TestMenu'
import { TestWorkspace } from './TestWorkspace'
import { useAnswers } from './useAnswers'

type Props = { attempt: Attempt; userId: string; onEnded: () => void }

export function PracticeAttempt({ attempt, userId, onEnded }: Props) {
  const navigate = useNavigate()
  const { saver, answers, status, ended, rejected } = useAnswers(attempt, userId)
  const [flags, setFlags] = useStored<number[]>(`flags:${userId}:${attempt.id}`, [])
  const [display, setDisplay] = useDisplay()
  const [confirming, setConfirming] = useState(false)
  const blank = Object.values(answers).filter((a) => a === null).length

  useEffect(() => {
    if (ended) onEnded()
  }, [ended, onEnded])

  const submit = useMutation({
    mutationFn: async () => {
      if (!(await saver.flush())) throw new ApiError(0)
      return submitAttempt(attempt.id)
    },
    onSuccess: () => navigate(`/attempts/${attempt.id}/result`, { replace: true }),
  })

  return (
    <div {...shellProps(display)}>
      <AttemptHeader attempt={attempt}>
        <SaveStatusText status={status} />
        <Link
          to={`/practice/${skillInfo(attempt.skill).path}`}
          className={buttonClasses({ variant: 'outline', size: 'sm', className: 'max-md:hidden' })}
        >
          Save and leave
        </Link>
        <TestMenu
          display={display}
          onChange={setDisplay}
          phoneActions={() => (
            <Link to={`/practice/${skillInfo(attempt.skill).path}`} className={buttonClasses({ variant: 'outline' })}>
              Save and leave
            </Link>
          )}
        />
        <Button size="sm" onClick={() => setConfirming(true)}>
          Submit
        </Button>
      </AttemptHeader>
      <RejectedAlert attempt={attempt} rejected={rejected} />
      <main className="flex min-h-0 flex-1 flex-col">
        <TestWorkspace
          skill={attempt.skill}
          sections={attempt.sections}
          answers={answers}
          onChange={(changes) => saver.change(changes)}
          flags={flags}
          onFlagsChange={setFlags}
          vocabulary
          highlightsKey={`highlights:${userId}:${attempt.id}`}
          showTestTitle={attempt.scope === 'QUESTION_TYPE'}
          renderAudio={(section: SectionView, next?: SectionView) => (
            <SectionAudio key={section.id} section={section} nextUrl={next?.audioUrl} />
          )}
        />
      </main>
      {confirming && (
        <ConfirmDialog
          title="Submit your answers?"
          confirmLabel="Submit"
          cancelLabel="Keep working"
          busy={submit.isPending}
          error={submit.error && errorMessage(submit.error)}
          onConfirm={() => submit.mutate()}
          onClose={() => {
            setConfirming(false)
            submit.reset()
          }}
        >
          {blank > 0 && (
            <Alert tone="warning">
              {blank === 1 ? '1 question is' : `${blank} questions are`} still blank. Blank answers are marked wrong.
            </Alert>
          )}
          <p>You cannot change your answers after this.</p>
        </ConfirmDialog>
      )}
    </div>
  )
}
