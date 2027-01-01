import { useQuery } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { errorMessage, isStatus } from '../../shared/api/client'
import { getAttempt, getResult } from '../../shared/api/endpoints'
import type { Attempt, GroupView, Result } from '../../shared/api/types'
import { formatDate, MODE_NAMES, questionRange, SCOPE_NAMES } from '../../shared/config/labels'
import { skillInfo } from '../../shared/config/skills'
import { cn } from '../../shared/lib/cn'
import { Alert } from '../../shared/ui/Alert'
import { buttonClasses } from '../../shared/ui/button-classes'
import { Page } from '../../shared/ui/Page'
import { EmptyState, ErrorState, Loading } from '../../shared/ui/States'
import { attemptTitle } from '../attempt/attempt-title'
import { optionsFor, questionsOf } from '../attempt/answers'
import { GroupIntro } from '../attempt/QuestionGroup'
import { Template } from '../attempt/Template'
import { PassageEvidence, TranscriptEvidence } from './Evidence'
import { QuestionResultCard } from './QuestionResultCard'

export function ResultPage() {
  const id = Number(useParams().id)
  // Not cached: the server hides a result while an exam on the same test runs.
  const result = useQuery({ queryKey: ['result', id], queryFn: () => getResult(id), gcTime: 0 })
  const attempt = useQuery({
    queryKey: ['reviewed-attempt', id],
    queryFn: () => getAttempt(id),
    enabled: result.isSuccess,
    gcTime: 0,
  })

  // Not submitted, quit, or hidden while an exam on the same test runs. The server says which.
  if (isStatus(result.error, 409)) {
    return (
      <Page title="No result to show" intro={errorMessage(result.error)}>
        <Link to="/history" className={buttonClasses()}>
          Go to history
        </Link>
      </Page>
    )
  }
  if (result.isError) return <ErrorState error={result.error} onRetry={() => void result.refetch()} />
  if (attempt.isError) return <ErrorState error={attempt.error} onRetry={() => void attempt.refetch()} />
  if (!result.data || !attempt.data) return <Loading label="Loading your result" />
  return <ResultView key={id} result={result.data} attempt={attempt.data} />
}

function ResultView({ result, attempt }: { result: Result; attempt: Attempt }) {
  const [openIndex, setOpenIndex] = useState(0)
  const [wrongOnly, setWrongOnly] = useState(false)
  const [shownId, setShownId] = useState<number | null>(null)
  const source = useRef<HTMLDivElement>(null)

  const byId = new Map(result.questions.map((q) => [q.questionId, q]))
  const info = skillInfo(result.skill)
  const reading = result.skill === 'READING'
  const mixed = result.scope === 'QUESTION_TYPE'
  const section = attempt.sections[openIndex]
  const shownResult = shownId === null ? undefined : byId.get(shownId)
  const shown = shownResult ? { ...shownResult.evidence, number: shownResult.number } : null
  const visible = (group: GroupView) => group.questions.filter((q) => !wrongOnly || !byId.get(q.id)?.correct)
  const groups = section?.groups.filter((g) => visible(g).length > 0) ?? []

  return (
    <Page
      title="Your result"
      intro={`${attemptTitle(attempt)} · ${SCOPE_NAMES[result.scope]} · ${formatDate(result.submittedAt)}`}
      className="max-w-exam"
    >
      <dl className="grid gap-px border border-line bg-line sm:grid-cols-3">
        <Figure label="Correct" value={`${result.correct}/${result.total}`} note={`${result.percentage}%`} />
        <Figure label="Mode" value={MODE_NAMES[result.mode]} note={result.mode === 'EXAM' ? 'Timed' : 'Untimed'} />
        {result.band !== null && (
          <Figure
            label={`Estimated band (${MODE_NAMES[result.mode].toLowerCase()})`}
            value={result.band.toFixed(1)}
            note={result.bandNote}
          />
        )}
      </dl>
      {result.band !== null && result.mode === 'PRACTICE' && (
        <Alert tone="warning" className="mt-4">
          This band comes from untimed practice, so it is not an exam result.
        </Alert>
      )}

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-b border-line-strong">
        <div role="group" aria-label={`${info.partName}s`} className="flex flex-wrap">
          {attempt.sections.map((s, i) => {
            const marks = questionsOf([s]).map((q) => byId.get(q.id))
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={i === openIndex}
                onClick={() => {
                  setOpenIndex(i)
                  setShownId(null)
                }}
                className={cn('min-h-12 px-4 font-semibold', i === openIndex ? 'bg-ink text-white' : 'hover:bg-accent-soft')}
              >
                {info.partName} {s.order}
                {mixed && ` (${s.testTitle})`}
                <span className="ml-2 font-normal">
                  {marks.filter((m) => m?.correct).length}/{marks.length}
                </span>
              </button>
            )
          })}
        </div>
        <fieldset className="flex gap-4 pb-2">
          <legend className="sr-only">Show questions</legend>
          {[false, true].map((value) => (
            <label key={String(value)} className="flex min-h-9 cursor-pointer items-center gap-2">
              <input
                type="radio"
                name="filter"
                checked={wrongOnly === value}
                onChange={() => setWrongOnly(value)}
                className="size-4 accent-ink"
              />
              {value ? 'Wrong only' : 'All questions'}
            </label>
          ))}
        </fieldset>
      </div>

      {section && (
        <div className="mt-8 grid items-start gap-8 lg:grid-cols-2">
          <div
            ref={source}
            data-pane
            tabIndex={0}
            role="region"
            aria-label={reading ? 'Passage' : 'Transcript'}
            className="max-h-[60dvh] scroll-mt-20 overflow-y-auto border border-line bg-panel p-5 sm:p-8 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)]"
          >
            {mixed && <p className="text-body-sm text-muted">From: {section.testTitle}</p>}
            <h2 className="mb-5 font-display text-heading">{section.title ?? `${info.partName} ${section.order}`}</h2>
            {reading ? (
              <PassageEvidence key={section.id} section={section} shown={shown} />
            ) : (
              <TranscriptEvidence
                key={section.id}
                section={section}
                transcript={result.transcripts.find((t) => t.sectionId === section.id)?.transcript ?? null}
                shown={shown}
                all={questionsOf([section]).flatMap((q) => {
                  const marked = byId.get(q.id)
                  return marked ? [{ ...marked.evidence, number: marked.number }] : []
                })}
              />
            )}
          </div>

          <div className="space-y-10">
            {groups.length === 0 && <EmptyState>Every answer here is right.</EmptyState>}
            {groups.map((group) => {
              const range = questionRange(group.questions.map((q) => q.number))
              return (
                <section key={group.id} aria-label={range} className="space-y-4">
                  <GroupIntro group={group} range={range} />
                  {group.template && (
                    <Template
                      template={group.template}
                      renderGap={(number) => {
                        const question = group.questions.find((q) => q.number === number)
                        const answer = question && byId.get(question.id)?.answer
                        return (
                          <span className="mx-1 border-b border-ink px-1">
                            <strong>({number})</strong> {answer ?? '______'}
                          </span>
                        )
                      }}
                    />
                  )}
                  <ul className="space-y-3">
                    {visible(group).map((question) => {
                      const marked = byId.get(question.id)
                      return (
                        marked && (
                          <QuestionResultCard
                            key={question.id}
                            result={marked}
                            prompt={question.prompt}
                            options={optionsFor(group, question)}
                            selected={shownId === question.id}
                            evidenceLabel={reading ? 'Show in passage' : 'Show in transcript'}
                            onShowEvidence={() => {
                              setShownId(question.id)
                              source.current?.scrollIntoView({ block: 'nearest' })
                            }}
                          />
                        )
                      )
                    })}
                  </ul>
                </section>
              )
            })}
            <p className="text-body-sm text-muted">
              In accepted answers, brackets mark a part you may leave out: “(the) library” accepts “the library” and
              “library”. “(-)” means a hyphen or a space.
            </p>
          </div>
        </div>
      )}
    </Page>
  )
}

function Figure({ label, value, note }: { label: string; value: string; note?: string | null }) {
  return (
    <div className="bg-panel p-6">
      <dt className="text-body-sm text-muted">{label}</dt>
      <dd>
        <span className="font-display text-display">{value}</span>
        {note && <span className="mt-1 block text-body-sm text-muted">{note}</span>}
      </dd>
    </div>
  )
}
