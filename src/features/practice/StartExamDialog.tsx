import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { errorMessage, isStatus } from '../../shared/api/client'
import { findRunningExam } from '../../shared/api/endpoints'
import type { TestSummary } from '../../shared/api/types'
import type { SkillInfo } from '../../shared/config/skills'
import { buttonClasses } from '../../shared/ui/button-classes'
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog'
import { useStartAttempt } from './useStartAttempt'

type Props = { test: TestSummary; info: SkillInfo; onClose: () => void }

export function StartExamDialog({ test, info, onClose }: Props) {
  const start = useStartAttempt()
  const conflict = isStatus(start.error, 409)
  // A 409 can also mean that the test was archived, so look for the running exam.
  const running = useQuery({ queryKey: ['running-exam'], queryFn: findRunningExam, enabled: conflict, gcTime: 0 })

  return (
    <ConfirmDialog
      title={`Start the exam: ${test.title}`}
      confirmLabel="Start the exam"
      busy={start.isPending}
      error={start.error && errorMessage(start.error)}
      onConfirm={() => start.mutate({ scope: 'FULL_TEST', testId: test.id, mode: 'EXAM' })}
      onClose={onClose}
    >
      <ul className="list-disc space-y-2 pl-5">
        <li>
          You have <strong>{info.examMinutes} minutes</strong>. The clock starts at once and cannot be paused.
        </li>
        <li>You cannot submit early. Your answers are submitted when time runs out.</li>
        {info.skill === 'LISTENING' && <li>The recording plays once. Have your headphones ready.</li>}
        <li>Only one exam can run at a time.</li>
      </ul>
      {conflict && running.data && (
        <Link to={`/attempts/${running.data.id}`} className={buttonClasses({ variant: 'secondary', className: 'w-full' })}>
          Resume {running.data.testTitle ?? 'your exam'}
        </Link>
      )}
    </ConfirmDialog>
  )
}
