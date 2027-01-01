import { Link, useParams, useSearchParams } from 'react-router'
import { NotFoundPage } from '../../app/ErrorPage'
import { SKILLS } from '../../shared/config/skills'
import { cn } from '../../shared/lib/cn'
import { Page } from '../../shared/ui/Page'
import { FullTests } from './FullTests'
import { QuestionTypes } from './QuestionTypes'
import { Sections } from './Sections'

const TABS = [
  { id: 'full', label: 'Full test', Content: FullTests },
  { id: 'section', label: 'One section', Content: Sections },
  { id: 'type', label: 'One question type', Content: QuestionTypes },
]

export function PracticePage() {
  const { skill } = useParams()
  const [params] = useSearchParams()
  const info = SKILLS.find((item) => item.path === skill)
  const tab = TABS.find((t) => t.id === params.get('tab')) ?? TABS[0]
  if (!info) return <NotFoundPage />

  return (
    <Page
      title={`${info.name} practice`}
      intro={info.format}
      actions={SKILLS.map((item) => (
        <Link
          key={item.path}
          to={`/practice/${item.path}?tab=${tab.id}`}
          aria-current={item === info ? 'page' : undefined}
          className={cn(
            'inline-flex min-h-11 items-center border-b-2 px-2 font-display text-title',
            item === info ? 'border-ink' : 'border-transparent text-muted hover:text-ink',
          )}
        >
          {item.name}
        </Link>
      ))}
    >
      <nav aria-label="Ways to practise" className="flex flex-wrap border-b border-line-strong">
        {TABS.map((t) => (
          <Link
            key={t.id}
            to={`?tab=${t.id}`}
            aria-current={t === tab ? 'page' : undefined}
            className={cn(
              'flex min-h-12 items-center px-4 font-semibold sm:px-6',
              t === tab ? 'bg-ink text-white' : 'hover:bg-accent-soft',
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      <div className="mt-8">
        <tab.Content key={info.skill} info={info} />
      </div>
    </Page>
  )
}
