import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { getAdminTest } from '../../shared/api/endpoints'
import type { AdminTest } from '../../shared/api/types'
import { buttonClasses } from '../../shared/ui/button-classes'
import { ErrorState, Loading } from '../../shared/ui/States'
import type { Answers } from '../attempt/answers'
import { SectionAudio } from '../attempt/SectionAudio'
import { shellProps, useDisplay } from '../attempt/display'
import { TestMenu } from '../attempt/TestMenu'
import { TestWorkspace } from '../attempt/TestWorkspace'
import { toStudentSections } from './preview'

export function PreviewPage() {
  const id = Number(useParams().id)
  const test = useQuery({ queryKey: ['admin-test', id], queryFn: () => getAdminTest(id) })
  if (test.isPending) return <Loading />
  if (test.isError) return <ErrorState error={test.error} onRetry={() => void test.refetch()} />
  return <Preview test={test.data} />
}

function Preview({ test }: { test: AdminTest }) {
  const sections = useMemo(() => toStudentSections(test.sections, test), [test])
  const [answers, setAnswers] = useState<Answers>({})
  const [flags, setFlags] = useState<number[]>([])
  const [display, setDisplay] = useDisplay()
  return (
    <div {...shellProps(display)}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-panel px-4 py-2 sm:px-8">
        <div>
          <h1 className="font-display text-title">Preview: {test.title}</h1>
          <p className="text-body-sm text-muted">This is what students see. Answers here are not saved.</p>
        </div>
        <div className="flex gap-3">
          <TestMenu display={display} onChange={setDisplay} />
          <Link to={`/admin/tests/${test.id}`} className={buttonClasses({ variant: 'outline', size: 'sm' })}>
            Back to the test
          </Link>
        </div>
      </header>
      <main className="flex min-h-0 flex-1 flex-col">
        <TestWorkspace
          skill={test.skill}
          sections={sections}
          answers={answers}
          onChange={(changes) => setAnswers((old) => ({ ...old, ...changes }))}
          flags={flags}
          onFlagsChange={setFlags}
          renderAudio={(section) => <SectionAudio key={section.id} section={section} />}
        />
      </main>
    </div>
  )
}
