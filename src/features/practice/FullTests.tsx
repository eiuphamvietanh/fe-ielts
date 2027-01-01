import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { errorMessage } from '../../shared/api/client'
import { getTests } from '../../shared/api/endpoints'
import type { TestSummary } from '../../shared/api/types'
import { formatDate } from '../../shared/config/labels'
import type { SkillInfo } from '../../shared/config/skills'
import { Alert } from '../../shared/ui/Alert'
import { Button } from '../../shared/ui/Button'
import { Pagination } from '../../shared/ui/Pagination'
import { EmptyState, ErrorState, Loading } from '../../shared/ui/States'
import { StartExamDialog } from './StartExamDialog'
import { useStartAttempt } from './useStartAttempt'

export function FullTests({ info }: { info: SkillInfo }) {
  const [page, setPage] = useState(0)
  const [examTest, setExamTest] = useState<TestSummary | null>(null)
  const start = useStartAttempt()
  const tests = useQuery({
    queryKey: ['tests', info.skill, page],
    queryFn: () => getTests({ skill: info.skill, page }),
    placeholderData: keepPreviousData,
  })
  if (tests.isPending) return <Loading />
  if (tests.isError) return <ErrorState error={tests.error} onRetry={() => void tests.refetch()} />
  if (tests.data.items.length === 0) {
    return <EmptyState>No {info.name} tests have been published yet. Please check again later.</EmptyState>
  }
  return (
    <>
      {start.error && <Alert className="mb-4">{errorMessage(start.error)}</Alert>}
      <ul className="divide-y divide-line border-y border-line bg-panel">
        {tests.data.items.map((test) => (
          <li key={test.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <h2 className="font-display text-title">{test.title}</h2>
              <p className="text-body-sm text-muted">Added {formatDate(test.publishedAt)}</p>
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                aria-label={`Practise ${test.title}`}
                disabled={start.isPending}
                onClick={() => start.mutate({ scope: 'FULL_TEST', testId: test.id, mode: 'PRACTICE' })}
              >
                Practice mode
              </Button>
              <Button aria-label={`Take ${test.title} as an exam`} onClick={() => setExamTest(test)}>
                Exam mode
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <Pagination page={tests.data.page} totalPages={tests.data.totalPages} onChange={setPage} />
      {examTest && <StartExamDialog test={examTest} info={info} onClose={() => setExamTest(null)} />}
    </>
  )
}
