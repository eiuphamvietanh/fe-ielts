import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { getAttempts, type HistoryFilter } from '../../shared/api/endpoints'
import type { AttemptSummary } from '../../shared/api/types'
import { formatDate, MODE_NAMES, SCOPE_NAMES } from '../../shared/config/labels'
import { SKILLS, skillInfo } from '../../shared/config/skills'
import { buttonClasses } from '../../shared/ui/button-classes'
import { SelectField } from '../../shared/ui/Field'
import { Page } from '../../shared/ui/Page'
import { Pagination } from '../../shared/ui/Pagination'
import { EmptyState, ErrorState, Loading } from '../../shared/ui/States'
import { attemptTitle } from '../attempt/attempt-title'

const FILTERS = [
  { name: 'skill', label: 'Skill', options: SKILLS.map((s) => [s.skill, s.name]) },
  { name: 'scope', label: 'Type', options: Object.entries(SCOPE_NAMES) },
  { name: 'mode', label: 'Mode', options: Object.entries(MODE_NAMES) },
]

export function HistoryPage() {
  const [params, setParams] = useSearchParams()
  const page = Math.max(0, Number(params.get('page')) || 0)
  // Ignore values the API would refuse, such as from an edited link.
  const filter = Object.fromEntries(
    FILTERS.map((f) => [f.name, f.options.some(([value]) => value === params.get(f.name)) ? params.get(f.name) : '']),
  ) as HistoryFilter
  const attempts = useQuery({
    queryKey: ['attempts', filter, page],
    queryFn: () => getAttempts({ ...filter, page }),
    placeholderData: keepPreviousData,
    refetchOnMount: 'always',
  })
  const filtered = Object.values(filter).some(Boolean)

  function change(name: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(name, value)
    else next.delete(name)
    if (name !== 'page') next.delete('page')
    setParams(next, { replace: true })
  }

  return (
    <Page title="History" intro="Everything you have started, newest first.">
      <div className="mb-6 grid gap-4 sm:max-w-2xl sm:grid-cols-3">
        {FILTERS.map((f) => (
          <SelectField
            key={f.name}
            label={f.label}
            value={filter[f.name as keyof HistoryFilter]}
            onChange={(e) => change(f.name, e.target.value)}
          >
            <option value="">All</option>
            {f.options.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </SelectField>
        ))}
      </div>
      {attempts.isPending ? (
        <Loading />
      ) : attempts.isError ? (
        <ErrorState error={attempts.error} onRetry={() => void attempts.refetch()} />
      ) : attempts.data.items.length === 0 ? (
        <EmptyState>
          {filtered ? 'Nothing matches these filters.' : 'You have not practised yet.'}
          {!filtered && (
            <div className="mt-4">
              <Link to="/practice/reading" className={buttonClasses()}>
                Start practice
              </Link>
            </div>
          )}
        </EmptyState>
      ) : (
        <>
          <ul className="divide-y divide-line border-y border-line bg-panel">
            {attempts.data.items.map((a) => (
              <HistoryItem key={a.id} attempt={a} />
            ))}
          </ul>
          <Pagination
            page={attempts.data.page}
            totalPages={attempts.data.totalPages}
            onChange={(next) => change('page', next ? String(next) : '')}
          />
        </>
      )}
    </Page>
  )
}

function HistoryItem({ attempt: a }: { attempt: AttemptSummary }) {
  const title = a.sectionTitle ? `${a.sectionTitle} (${a.testTitle})` : attemptTitle(a)
  const mode = MODE_NAMES[a.mode]
  return (
    <li className="flex flex-wrap items-center justify-between gap-4 p-5">
      <div>
        <h2 className="font-display text-title">{title}</h2>
        <p className="text-body-sm text-muted">
          {skillInfo(a.skill).name} · {SCOPE_NAMES[a.scope]} · {mode} · {formatDate(a.startedAt)}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-5">
        {a.status === 'SUBMITTED' && (
          <p className="text-right">
            {a.correct}/{a.total} ({a.percentage}%)
            {a.band !== null && (
              <strong className="block">
                Band {a.band.toFixed(1)} ({mode.toLowerCase()})
              </strong>
            )}
          </p>
        )}
        {a.status === 'ABANDONED' && <p>Quit, no score</p>}
        {a.status === 'IN_PROGRESS' && (
          <Link to={`/attempts/${a.id}`} aria-label={`Resume ${title}`} className={buttonClasses()}>
            Resume
          </Link>
        )}
        {a.status === 'SUBMITTED' && (
          <Link
            to={`/attempts/${a.id}/result`}
            aria-label={`See the result of ${title}`}
            className={buttonClasses({ variant: 'outline' })}
          >
            See result
          </Link>
        )}
      </div>
    </li>
  )
}
