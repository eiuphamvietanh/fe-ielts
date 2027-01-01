import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { getAdminTests } from '../../shared/api/endpoints'
import type { Skill, TestStatus } from '../../shared/api/types'
import { formatDate, STATUS_NAMES } from '../../shared/config/labels'
import { SKILLS, skillInfo } from '../../shared/config/skills'
import { buttonClasses } from '../../shared/ui/button-classes'
import { SelectField } from '../../shared/ui/Field'
import { Page } from '../../shared/ui/Page'
import { Pagination } from '../../shared/ui/Pagination'
import { EmptyState, ErrorState, Loading } from '../../shared/ui/States'

export function AdminTestsPage() {
  const [skill, setSkill] = useState<Skill | ''>('')
  const [status, setStatus] = useState<TestStatus | ''>('')
  const [page, setPage] = useState(0)
  const tests = useQuery({
    queryKey: ['admin-tests', skill, status, page],
    queryFn: () => getAdminTests({ skill, status, page }),
    placeholderData: keepPreviousData,
  })
  return (
    <Page
      title="Manage tests"
      actions={
        <Link to="/admin/tests/new" className={buttonClasses()}>
          New test
        </Link>
      }
    >
      <div className="mb-6 grid gap-4 sm:max-w-lg sm:grid-cols-2">
        <SelectField
          label="Skill"
          value={skill}
          onChange={(e) => {
            setSkill(e.target.value as Skill | '')
            setPage(0)
          }}
        >
          <option value="">All</option>
          {SKILLS.map((s) => (
            <option key={s.skill} value={s.skill}>
              {s.name}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as TestStatus | '')
            setPage(0)
          }}
        >
          <option value="">All</option>
          {Object.entries(STATUS_NAMES).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
      </div>
      {tests.isPending ? (
        <Loading />
      ) : tests.isError ? (
        <ErrorState error={tests.error} onRetry={() => void tests.refetch()} />
      ) : tests.data.items.length === 0 ? (
        <EmptyState>{skill || status ? 'Nothing matches these filters.' : 'There are no tests yet.'}</EmptyState>
      ) : (
        <>
          <ul className="divide-y divide-line border-y border-line bg-panel">
            {tests.data.items.map((test) => (
              <li key={test.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
                <div>
                  <h2 className="font-display text-title">{test.title}</h2>
                  <p className="text-body-sm text-muted">
                    {skillInfo(test.skill).name} · <strong>{STATUS_NAMES[test.status]}</strong> · changed{' '}
                    {formatDate(test.updatedAt)}
                  </p>
                </div>
                <div className="flex gap-3">
                  <Link
                    to={`/admin/tests/${test.id}/preview`}
                    aria-label={`Preview ${test.title}`}
                    className={buttonClasses({ variant: 'outline' })}
                  >
                    Preview
                  </Link>
                  <Link
                    to={`/admin/tests/${test.id}`}
                    aria-label={`${test.status === 'DRAFT' ? 'Edit' : 'View'} ${test.title}`}
                    className={buttonClasses()}
                  >
                    {test.status === 'DRAFT' ? 'Edit' : 'View'}
                  </Link>
                </div>
              </li>
            ))}
          </ul>
          <Pagination page={tests.data.page} totalPages={tests.data.totalPages} onChange={setPage} />
        </>
      )}
    </Page>
  )
}
