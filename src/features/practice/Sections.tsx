import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { errorMessage } from '../../shared/api/client'
import { getSections } from '../../shared/api/endpoints'
import type { SkillInfo } from '../../shared/config/skills'
import { Alert } from '../../shared/ui/Alert'
import { Button } from '../../shared/ui/Button'
import { SelectField } from '../../shared/ui/Field'
import { Pagination } from '../../shared/ui/Pagination'
import { EmptyState, ErrorState, Loading } from '../../shared/ui/States'
import { useStartAttempt } from './useStartAttempt'

export function Sections({ info }: { info: SkillInfo }) {
  const [part, setPart] = useState<number | null>(null)
  const [page, setPage] = useState(0)
  const start = useStartAttempt()
  const sections = useQuery({
    queryKey: ['sections', info.skill, part, page],
    queryFn: () => getSections({ skill: info.skill, part, page }),
    placeholderData: keepPreviousData,
  })
  return (
    <>
      <div className="mb-6 max-w-60">
        <SelectField
          label={info.partName}
          value={part ?? ''}
          onChange={(e) => {
            setPart(e.target.value ? Number(e.target.value) : null)
            setPage(0)
          }}
        >
          <option value="">All</option>
          {Array.from({ length: info.partCount }, (_, i) => (
            <option key={i} value={i + 1}>
              {info.partName} {i + 1}
            </option>
          ))}
        </SelectField>
      </div>
      {start.error && <Alert className="mb-4">{errorMessage(start.error)}</Alert>}
      {sections.isPending ? (
        <Loading />
      ) : sections.isError ? (
        <ErrorState error={sections.error} onRetry={() => void sections.refetch()} />
      ) : sections.data.items.length === 0 ? (
        <EmptyState>There is nothing to practise here yet.</EmptyState>
      ) : (
        <>
          <ul className="divide-y divide-line border-y border-line bg-panel">
            {sections.data.items.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
                <div>
                  <h2 className="font-display text-title">{s.title ?? `${info.partName} ${s.part}`}</h2>
                  <p className="text-body-sm text-muted">
                    {info.partName} {s.part} · {s.questionCount} questions · {s.testTitle}
                  </p>
                </div>
                <Button
                  aria-label={`Practise ${s.title ?? `${info.partName} ${s.part}`} from ${s.testTitle}`}
                  disabled={start.isPending}
                  onClick={() => start.mutate({ scope: 'SECTION', sectionId: s.id })}
                >
                  Practise
                </Button>
              </li>
            ))}
          </ul>
          <Pagination page={sections.data.page} totalPages={sections.data.totalPages} onChange={setPage} />
        </>
      )}
    </>
  )
}
