import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Paragraph, SectionView, Skill } from '../../shared/api/types'
import { skillInfo } from '../../shared/config/skills'
import { cn } from '../../shared/lib/cn'
import { useStored } from '../../shared/lib/useStored'
import type { Answers } from './answers'
import { Highlightable } from './Highlightable'
import type { Mark } from './highlights'
import { QuestionBar } from './QuestionBar'
import { QuestionGroup } from './QuestionGroup'
import { SplitPane, type Side } from './SplitPane'

type Props = {
  skill: Skill
  sections: SectionView[]
  answers: Answers
  onChange: (changes: Answers) => void
  flags: number[]
  onFlagsChange: (flags: number[]) => void
  /** Where this browser keeps the student's highlights. Without it, text cannot be highlighted. */
  highlightsKey?: string
  /** Whether words can be saved from the text. The server closes vocabulary during exams. */
  vocabulary?: boolean
  locked?: boolean
  /** Question type practice mixes tests, so each section says where it is from. */
  showTestTitle?: boolean
  /** The player for the open section. Exams have their own player instead. */
  renderAudio?: (section: SectionView, next: SectionView | undefined) => ReactNode
}

const NO_MARKS: Mark[] = []

/** The passage or recording, the questions and the question bar. Used for tests and for admin previews. */
export function TestWorkspace(props: Props) {
  const { skill, sections, answers, onChange, flags, onFlagsChange, highlightsKey } = props
  const { vocabulary = false, locked = false, showTestTitle, renderAudio } = props
  const [openIndex, setOpenIndex] = useState(0)
  const [tab, setTab] = useState<Side>('left')
  const [currentId, setCurrentId] = useState<number | null>(null)
  const [jump, setJump] = useState<{ id: number } | null>(null)
  const [highlights, setHighlights] = useStored<Record<string, Mark[]>>(highlightsKey ?? '', {})
  const questionPane = useRef<HTMLDivElement>(null)
  const { partName } = skillInfo(skill)
  const reading = skill === 'READING'
  const section = sections[openIndex]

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
    setTab('right')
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
      sectionId={vocabulary ? section.id : null}
    >
      {children}
    </Highlightable>
  )

  if (!section) return <p className="p-8">This test has no questions yet.</p>
  const heading = `${partName} ${section.order}${section.title ? `: ${section.title}` : ''}`

  const questions = (
    <div
      ref={questionPane}
      data-pane
      onFocus={(e) => noteCurrent(e.target)}
      onChange={(e) => noteCurrent(e.target)}
      className="h-full overflow-y-auto overscroll-contain px-4 py-6 sm:px-8"
    >
      <div className={cn('mx-auto', reading ? 'max-w-3xl' : 'max-w-4xl')}>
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
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {!reading && renderAudio && (
        <div className="border-b border-line bg-panel px-4 py-3 sm:px-8">{renderAudio(section, sections[openIndex + 1])}</div>
      )}
      {reading ? (
        <SplitPane
          storageKey="reading-split"
          names={{ left: 'Passage', right: 'Questions' }}
          tab={tab}
          onTabChange={setTab}
          left={
            <div
              key={section.id} // a new passage starts at the top
              data-pane
              tabIndex={0}
              role="region"
              aria-label="Passage"
              className="h-full overflow-y-auto overscroll-contain bg-panel px-4 py-6 focus-visible:-outline-offset-2 sm:px-8"
            >
              <SectionHeading heading={heading} testTitle={showTestTitle ? section.testTitle : null} />
              {highlightable(`passage-${section.id}`, <Passage paragraphs={section.paragraphs} />)}
            </div>
          }
          right={questions}
        />
      ) : (
        <div className="min-h-0 flex-1">{questions}</div>
      )}
      <QuestionBar
        partName={partName}
        sections={sections}
        openIndex={openIndex}
        currentId={currentId}
        answers={answers}
        flags={flags}
        onFlagsChange={onFlagsChange}
        onOpen={open}
        showTestTitle={showTestTitle}
      />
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
