import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Flag } from 'lucide-react'
import type { Paragraph, SectionView, Skill } from '../../shared/api/types'
import { skillInfo } from '../../shared/config/skills'
import { cn } from '../../shared/lib/cn'
import { useStored } from '../../shared/lib/useStored'
import { Button } from '../../shared/ui/Button'
import { questionsOf, type Answers } from './answers'
import { Highlightable } from './Highlightable'
import type { Mark } from './highlights'
import { QuestionGroup } from './QuestionGroup'

type Props = {
  skill: Skill
  sections: SectionView[]
  answers: Answers
  onChange: (changes: Answers) => void
  flags: number[]
  onFlagsChange: (flags: number[]) => void
  /** Where this browser keeps the student's highlights. Without it, text cannot be highlighted. */
  highlightsKey?: string
  locked?: boolean
  /** Question type practice mixes tests, so each section says where it is from. */
  showTestTitle?: boolean
  /** The player for the open section. Exams have their own player instead. */
  renderAudio?: (section: SectionView) => ReactNode
}

const NO_MARKS: Mark[] = []

/** The passage or recording, the questions and the question bar. Used for tests and for admin previews. */
export function TestWorkspace(props: Props) {
  const { skill, sections, answers, onChange, flags, onFlagsChange, highlightsKey } = props
  const { locked = false, showTestTitle, renderAudio } = props
  const [openIndex, setOpenIndex] = useState(0)
  const [phoneTab, setPhoneTab] = useState<'passage' | 'questions'>('passage')
  const [currentId, setCurrentId] = useState<number | null>(null)
  const [jump, setJump] = useState<{ id: number } | null>(null)
  const [highlights, setHighlights] = useStored<Record<string, Mark[]>>(highlightsKey ?? '', {})
  const questionPane = useRef<HTMLDivElement>(null)
  const { partName } = skillInfo(skill)
  const reading = skill === 'READING'
  const section = sections[openIndex]
  const current = questionsOf(sections).find((q) => q.id === currentId)

  // Runs after the right section is on screen.
  useEffect(() => {
    if (!jump) return
    const target = questionPane.current?.querySelector<HTMLElement>(`[data-question~="${jump.id}"]`)
    target?.scrollIntoView({ block: 'center' })
    target?.querySelector<HTMLElement>('input:checked, input:enabled, select:enabled')?.focus({ preventScroll: true })
  }, [jump])

  function open(index: number, questionId?: number) {
    setOpenIndex(index)
    if (questionId === undefined) {
      questionPane.current?.scrollTo?.({ top: 0 })
      return
    }
    setPhoneTab('questions')
    setCurrentId(questionId)
    setJump({ id: questionId })
  }

  function noteCurrent(target: EventTarget) {
    const ids = (target as HTMLElement).closest<HTMLElement>('[data-question]')?.dataset.question?.split(' ').map(Number)
    if (ids && !ids.includes(currentId ?? NaN)) setCurrentId(ids[0])
  }

  const highlightable = (place: string, children: ReactNode) => (
    <Highlightable
      key={place}
      marks={highlights[place] ?? NO_MARKS}
      onChange={(marks) => setHighlights({ ...highlights, [place]: marks })}
      disabled={locked || !highlightsKey}
    >
      {children}
    </Highlightable>
  )

  if (!section) return <p className="p-8">This test has no questions yet.</p>
  const heading = `${partName} ${section.order}${section.title ? `: ${section.title}` : ''}`
  const flagged = current !== undefined && flags.includes(current.id)

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {reading && (
        <div className="grid grid-cols-2 border-b border-line bg-panel lg:hidden">
          {(['passage', 'questions'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              aria-pressed={phoneTab === tab}
              onClick={() => setPhoneTab(tab)}
              className={cn('min-h-11 font-semibold capitalize', phoneTab === tab && 'border-b-4 border-ink')}
            >
              {tab}
            </button>
          ))}
        </div>
      )}
      {!reading && renderAudio && (
        <div className="border-b border-line bg-panel px-4 py-3 sm:px-8">{renderAudio(section)}</div>
      )}

      <div className={cn('grid min-h-0 flex-1', reading && 'lg:grid-cols-2')}>
        {reading && (
          <div
            key={section.id} // a new passage starts at the top
            data-pane
            tabIndex={0}
            role="region"
            aria-label="Passage"
            className={cn(
              'overflow-y-auto border-line bg-panel px-4 py-6 focus-visible:-outline-offset-2 sm:px-8 lg:block lg:border-r',
              phoneTab !== 'passage' && 'hidden',
            )}
          >
            <SectionHeading heading={heading} testTitle={showTestTitle ? section.testTitle : null} />
            {highlightable(`passage-${section.id}`, <Passage paragraphs={section.paragraphs} />)}
          </div>
        )}
        <div
          ref={questionPane}
          data-pane
          onFocus={(e) => noteCurrent(e.target)}
          onChange={(e) => noteCurrent(e.target)}
          className={cn('overflow-y-auto px-4 py-6 sm:px-8 lg:block', reading && phoneTab !== 'questions' && 'hidden')}
        >
          <div className="mx-auto max-w-3xl">
            {!reading && <SectionHeading heading={heading} testTitle={showTestTitle ? section.testTitle : null} />}
            {highlightable(
              `questions-${section.id}`,
              <div className="space-y-8">
                {section.groups.map((group) => (
                  <QuestionGroup key={group.id} group={group} answers={answers} locked={locked} onChange={onChange} />
                ))}
              </div>,
            )}
          </div>
        </div>
      </div>

      <nav aria-label="Questions" className="max-h-36 overflow-y-auto border-t border-line bg-panel px-4 py-2 sm:px-8">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          {sections.map((s, index) => (
            <div key={s.id} className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                aria-current={index === openIndex ? 'true' : undefined}
                onClick={() => open(index)}
                className={cn(
                  'mr-1 min-h-8 px-1 text-body-sm font-semibold hover:underline',
                  index === openIndex && 'border-b-2 border-ink',
                )}
              >
                {partName} {s.order}
                {showTestTitle && <span className="font-normal text-muted"> ({s.testTitle})</span>}
              </button>
              {questionsOf([s]).map((q) => (
                <NumberButton
                  key={q.id}
                  number={q.number}
                  answered={answers[q.id] != null}
                  flagged={flags.includes(q.id)}
                  current={q.id === currentId}
                  onClick={() => open(index, q.id)}
                />
              ))}
            </div>
          ))}
          <Button
            variant="outline"
            size="sm"
            className="ml-auto"
            disabled={!current}
            aria-pressed={flagged}
            onClick={() =>
              current && onFlagsChange(flagged ? flags.filter((id) => id !== current.id) : [...flags, current.id])
            }
          >
            <Flag className={cn('size-4', flagged && 'fill-current')} aria-hidden />
            {current ? `${flagged ? 'Remove flag from' : 'Flag'} question ${current.number}` : 'Flag for review'}
          </Button>
        </div>
      </nav>
    </div>
  )
}

function SectionHeading({ heading, testTitle }: { heading: string; testTitle: string | null }) {
  return (
    <div className="mb-5">
      {testTitle && <p className="text-body-sm text-muted">From: {testTitle}</p>}
      <h2 className="font-display text-heading">{heading}</h2>
    </div>
  )
}

function Passage({ paragraphs }: { paragraphs: Paragraph[] }) {
  return (
    <div className="max-w-reading space-y-5 text-passage">
      {paragraphs.map((p, i) => (
        <div key={i} className="flex gap-4">
          {p.label && <strong className="w-5 shrink-0">{p.label}</strong>}
          <p className="whitespace-pre-line">{p.text}</p>
        </div>
      ))}
    </div>
  )
}

type NumberButtonProps = { number: number; answered: boolean; flagged: boolean; current: boolean; onClick: () => void }

function NumberButton({ number, answered, flagged, current, onClick }: NumberButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Question ${number}, ${answered ? 'answered' : 'not answered'}${flagged ? ', flagged' : ''}`}
      className={cn(
        'relative size-8 border text-body-sm',
        answered ? 'border-answered bg-answered text-white' : 'border-line-strong bg-panel text-ink',
        current && 'outline-2 outline-offset-1 outline-ink',
      )}
    >
      {number}
      {flagged && (
        <Flag aria-hidden className="absolute -top-1.5 -right-1.5 size-4 fill-flagged stroke-white text-flagged" />
      )}
    </button>
  )
}
