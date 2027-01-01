import { useQuery } from '@tanstack/react-query'
import { useCallback, useEffect } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { getAttempt } from '../../shared/api/endpoints'
import { buttonClasses } from '../../shared/ui/button-classes'
import { Page } from '../../shared/ui/Page'
import { ErrorState, Loading } from '../../shared/ui/States'
import { useMe } from '../auth/session'
import { attemptTitle } from './attempt-title'
import { ExamAttempt } from './ExamAttempt'
import { PracticeAttempt } from './PracticeAttempt'

export function AttemptPage() {
  const id = Number(useParams().id)
  const user = useMe().data
  const query = useQuery({
    queryKey: ['attempt', id],
    queryFn: () => getAttempt(id),
    gcTime: 0, // always start from the answers on the server
    staleTime: Infinity,
  })
  const { refetch, data: attempt } = query
  const reload = useCallback(() => void refetch(), [refetch])
  const title = attempt && attemptTitle(attempt)

  useEffect(() => {
    if (title) document.title = `${title} | Shark IELTS`
  }, [title])

  if (query.isPending) return <Loading label="Opening your test" />
  if (!attempt) return <ErrorState error={query.error} onRetry={reload} />
  if (attempt.status === 'SUBMITTED') return <Navigate to={`/attempts/${id}/result`} replace />
  if (attempt.status === 'ABANDONED') {
    return (
      <Page title="You quit this exam" intro="It has no score, and its answers are not shown.">
        <Link to="/history" className={buttonClasses()}>
          Go to history
        </Link>
      </Page>
    )
  }
  const Runner = attempt.mode === 'EXAM' ? ExamAttempt : PracticeAttempt
  return <Runner key={id} attempt={attempt} userId={user!.id} onEnded={reload} />
}
