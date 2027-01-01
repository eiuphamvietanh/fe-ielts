import { useEffect, useRef, useState } from 'react'
import { ChevronUp, Flag } from 'lucide-react'
import type { SectionView } from '../../shared/api/types'
import { cn } from '../../shared/lib/cn'
import { Button } from '../../shared/ui/Button'
import { questionsOf, type Answers } from './answers'

type Props = {
  partName: string
  sections: SectionView[]
  openIndex: number
  currentId: number | null
  answers: Answers
  flags: number[]
  onFlagsChange: (flags: number[]) => void
  onOpen: (index: number, questionId?: number) => void
  showTestTitle?: boolean
}

/** Every question number: a full bar on desktops, a strip that scrolls sideways on tablets, a drawer on phones. */
export function QuestionBar(props: Props) {
  const { partName, sections, openIndex, currentId, answers, flags, onFlagsChange, onOpen, showTestTitle } = props
  const [drawerOpen, setDrawerOpen] = useState(false)
  const bar = useRef<HTMLElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const questions = questionsOf(sections)
  const current = questions.find((q) => q.id === currentId)
  const flagged = current !== undefined && flags.includes(current.id)
  const flagLabel = current ? `${flagged ? 'Remove flag from' : 'Flag'} question ${current.number}` : 'Flag for review'

  // Keeps the current question in view in the tablet strip.
  useEffect(() => {
    const center = () => {
      const strip = list.current
      const item =
        strip?.querySelector<HTMLElement>(`[data-number="${currentId}"]`) ??
        strip?.querySelector<HTMLElement>('[aria-current]')
      if (strip && item) strip.scrollLeft = item.offsetLeft - (strip.clientWidth - item.offsetWidth) / 2
    }
    center()
    window.addEventListener('resize', center) // such as turning a tablet
    return () => window.removeEventListener('resize', center)
  }, [currentId, openIndex])

  useEffect(() => {
    if (!drawerOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setDrawerOpen(false)
      toggle.current?.focus()
    }
    const onDown = (e: PointerEvent) => {
      if (!bar.current?.contains(e.target as Node)) setDrawerOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [drawerOpen])

  function open(index: number, questionId?: number) {
    setDrawerOpen(false)
    onOpen(index, questionId)
  }

  return (
    <nav
      ref={bar}
      aria-label="Questions"
      className="relative flex items-center gap-3 border-t border-line bg-panel px-4 py-2 sm:px-8"
    >
      <button
        ref={toggle}
        type="button"
        aria-expanded={drawerOpen}
        aria-controls="question-list"
        onClick={() => setDrawerOpen(!drawerOpen)}
        className="flex min-h-11 flex-1 items-center gap-2 text-left text-body-sm font-semibold md:hidden"
      >
        <ChevronUp className={cn('size-5', drawerOpen && 'rotate-180')} aria-hidden />
        {current ? `Question ${current.number}` : 'All questions'}
        <span className="font-normal text-muted">
          {questions.filter((q) => answers[q.id] != null).length} of {questions.length} answered
        </span>
      </button>
      <div
        ref={list}
        id="question-list"
        className={cn(
          'max-md:absolute max-md:inset-x-0 max-md:bottom-full max-md:z-(--z-dropdown) max-md:max-h-[55dvh] max-md:space-y-3 max-md:overflow-y-auto max-md:border-t max-md:border-line max-md:bg-panel max-md:p-4 max-md:shadow-overlay',
          !drawerOpen && 'max-md:hidden',
          'md:relative md:flex md:min-w-0 md:flex-1 md:items-center md:gap-x-5 md:gap-y-1',
          'md:max-lg:overflow-x-auto md:max-lg:py-1 lg:max-h-32 lg:flex-wrap lg:overflow-y-auto lg:py-1',
        )}
      >
        {sections.map((s, index) => (
          <div key={s.id} className="flex items-center gap-1 max-md:flex-wrap md:max-lg:shrink-0 lg:flex-wrap">
            <button
              type="button"
              aria-current={index === openIndex ? 'true' : undefined}
              onClick={() => open(index)}
              className={cn(
                'mr-1 min-h-8 px-1 text-body-sm font-semibold whitespace-nowrap hover:underline max-md:mr-4 max-md:min-h-11 max-md:w-full max-md:text-left',
                index === openIndex && 'underline decoration-2 underline-offset-8',
              )}
            >
              {partName} {s.order}
              {showTestTitle && <span className="font-normal text-muted"> ({s.testTitle})</span>}
            </button>
            {questionsOf([s]).map((q) => (
              <NumberButton
                key={q.id}
                id={q.id}
                number={q.number}
                answered={answers[q.id] != null}
                flagged={flags.includes(q.id)}
                current={q.id === currentId}
                onClick={() => open(index, q.id)}
              />
            ))}
          </div>
        ))}
      </div>
      <Button
        variant="outline"
        size="sm"
        className="shrink-0 max-md:size-11 max-md:px-0"
        disabled={!current}
        aria-pressed={flagged}
        aria-label={flagLabel}
        onClick={() =>
          current && onFlagsChange(flagged ? flags.filter((id) => id !== current.id) : [...flags, current.id])
        }
      >
        <Flag className={cn('size-4', flagged && 'fill-current')} aria-hidden />
        <span className="max-md:hidden">{flagLabel}</span>
      </Button>
    </nav>
  )
}

type NumberButtonProps = {
  id: number
  number: number
  answered: boolean
  flagged: boolean
  current: boolean
  onClick: () => void
}

function NumberButton({ id, number, answered, flagged, current, onClick }: NumberButtonProps) {
  return (
    <button
      type="button"
      data-number={id}
      onClick={onClick}
      aria-label={`Question ${number}, ${answered ? 'answered' : 'not answered'}${flagged ? ', flagged' : ''}`}
      className={cn(
        'relative size-8 shrink-0 border text-body-sm max-md:size-11 md:max-lg:size-10',
        answered ? 'border-answered bg-answered text-inverse' : 'border-line-strong bg-panel text-ink',
        current && 'outline-2 outline-offset-1 outline-ink',
      )}
    >
      {number}
      {flagged && (
        <Flag aria-hidden className="absolute -top-1.5 -right-1.5 size-4 fill-flagged stroke-panel text-flagged" />
      )}
    </button>
  )
}
