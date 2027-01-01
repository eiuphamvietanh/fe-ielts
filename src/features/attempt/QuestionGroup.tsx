import { useState, type ReactNode } from 'react'
import { GripVertical } from 'lucide-react'
import type { GroupView, Option, QuestionView } from '../../shared/api/types'
import { questionRange } from '../../shared/config/labels'
import { cn } from '../../shared/lib/cn'
import { allowDrop, dragOption, droppedOption } from './drag-option'
import { optionsFor, toggleLetter, usesRadios, type Answers } from './answers'
import { Template } from './Template'
import { templateGaps } from './parse-template'
import { ZoomImage } from './ZoomImage'

type Props = {
  group: GroupView
  answers: Answers
  locked: boolean
  onChange: (changes: Answers) => void
}

/** One question group: instructions, image, shared options, then the questions in the right kind of input. */
export function QuestionGroup({ group, answers, locked, onChange }: Props) {
  const range = questionRange(group.questions.map((q) => q.number))
  const control = (question: QuestionView, inText: boolean) => (
    <AnswerControl
      group={group}
      question={question}
      inText={inText}
      value={answers[question.id] ?? null}
      locked={locked}
      onChange={(value) => onChange({ [question.id]: value })}
    />
  )
  const gaps = group.template ? templateGaps(group.template) : []
  const multi = group.answerFormat === 'MULTI_CHOICE'
  const draggable = group.answerFormat === 'SINGLE_CHOICE' && !usesRadios(group) && !locked
  const outsideTemplate = multi ? [] : group.questions.filter((q) => !gaps.includes(q.number))

  return (
    <section aria-label={range} className="@container border-b border-line pb-8 last:border-0">
      {/* With enough room, a map stays beside its questions */}
      <div className={cn('grid gap-4', group.imageUrl && '@min-[50rem]:grid-cols-2 @min-[50rem]:gap-8')}>
        <div className="space-y-4">
          <GroupIntro group={group} range={range} draggable={draggable} />
        </div>
        <div className="min-w-0 space-y-4">
          {group.template && (
            <Template
              template={group.template}
              renderGap={(number) => {
                const question = group.questions.find((q) => q.number === number)
                return question && !multi ? control(question, true) : <strong>({number}) ______</strong>
              }}
            />
          )}
          {multi && <MultiChoice group={group} answers={answers} locked={locked} range={range} onChange={onChange} />}
          {outsideTemplate.length > 0 && (
            <ol className="space-y-5">
              {outsideTemplate.map((question) => (
                <li key={question.id}>{control(question, false)}</li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </section>
  )
}

type IntroProps = { group: GroupView; range: string; draggable?: boolean }

export function GroupIntro({ group, range, draggable = false }: IntroProps) {
  const hasOptionText = group.options.some((o) => o.text)
  return (
    <>
      <h3 className="text-title font-bold">{range}</h3>
      {group.instructions && <p className="whitespace-pre-line">{group.instructions}</p>}
      {group.imageUrl && <ZoomImage src={group.imageUrl} alt={`Image for ${range.toLowerCase()}`} />}
      {hasOptionText && group.answerFormat !== 'MULTI_CHOICE' && (
        <div className="border border-line bg-panel p-4">
          <h4 className="text-body-sm font-semibold">Options</h4>
          {draggable && (
            <p className="text-body-sm text-muted pointer-coarse:hidden">
              Drag a letter to a question, or choose it from the question’s list.
            </p>
          )}
          <ul className="mt-2 space-y-1">
            {group.options.map((option) => (
              <li key={option.key} className="flex gap-3">
                {/* Only the letter moves, so the text can still be selected */}
                <strong
                  draggable={draggable}
                  onDragStart={(e) => dragOption(e, group, option.key)}
                  className={cn('inline-flex min-w-6 items-center', draggable && 'min-w-11 cursor-grab active:cursor-grabbing')}
                >
                  {draggable && <GripVertical className="size-4 text-muted pointer-coarse:hidden" aria-hidden />}
                  {option.key}
                </strong>
                <span>{option.text}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  )
}

const QuestionNumber = ({ children }: { children: ReactNode }) => (
  <span className="mr-2 inline-flex h-7 min-w-7 items-center justify-center border border-ink px-1 text-body-sm font-bold">
    {children}
  </span>
)

const inputClasses =
  'min-h-9 rounded-control border border-input-border bg-input-bg px-2 text-body leading-normal disabled:bg-panel-muted'

type ControlProps = {
  group: GroupView
  question: QuestionView
  /** True inside a template, where the surrounding text is the question. */
  inText: boolean
  value: string | null
  locked: boolean
  onChange: (value: string | null) => void
}

function AnswerControl({ group, question, inText, value, locked, onChange }: ControlProps) {
  const [over, setOver] = useState(false) // a dragged option is above this question
  const dropProps = {
    onDragOver: (e: React.DragEvent) => !locked && setOver(allowDrop(e, group)),
    onDragLeave: () => setOver(false),
    onDrop: (e: React.DragEvent) => {
      const key = droppedOption(e, group)
      setOver(false)
      if (key !== null && !locked) onChange(key)
    },
  }
  const label = [`Question ${question.number}`, inText ? null : question.prompt].filter(Boolean).join(': ')

  if (group.answerFormat === 'SINGLE_CHOICE' && usesRadios(group) && !inText) {
    return (
      <Radios
        question={question}
        options={optionsFor(group, question)}
        value={value}
        locked={locked}
        onChange={onChange}
      />
    )
  }

  const input =
    group.answerFormat === 'TEXT' ? (
      <input
        type="text"
        aria-label={label}
        maxLength={200}
        spellCheck={false}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        disabled={locked}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value || null)}
        className={cn(inputClasses, inText ? 'w-44 max-w-full' : 'w-64 max-w-full')}
      />
    ) : (
      <select
        {...(inText && dropProps)}
        aria-label={label}
        disabled={locked}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value || null)}
        className={cn(inputClasses, 'max-w-full min-w-24', over && 'bg-accent-soft outline-3 outline-ink')}
      >
        <option value="">Choose</option>
        {optionsFor(group, question).map((option) => (
          <option key={option.key} value={option.key}>
            {option.text && inText ? `${option.key}. ${option.text}` : option.key}
          </option>
        ))}
      </select>
    )

  if (inText) {
    return (
      <span data-question={question.id} className="mx-1 inline-flex max-w-full items-center align-middle">
        <QuestionNumber>{question.number}</QuestionNumber>
        {input}
      </span>
    )
  }
  return (
    <div
      data-question={question.id}
      {...(group.answerFormat === 'SINGLE_CHOICE' && dropProps)}
      className="flex flex-wrap items-center gap-x-3 gap-y-2"
    >
      <span>
        <QuestionNumber>{question.number}</QuestionNumber>
        <span className="whitespace-pre-line">{question.prompt}</span>
      </span>
      {input}
    </div>
  )
}

const choiceClasses =
  'flex min-h-11 cursor-pointer items-start gap-3 rounded-control px-3 py-2 hover:bg-accent-soft has-checked:bg-accent-soft has-disabled:cursor-not-allowed'

type RadioProps = {
  question: QuestionView
  options: Option[]
  value: string | null
  locked: boolean
  onChange: (value: string | null) => void
}

function Radios({ question, options, value, locked, onChange }: RadioProps) {
  const short = options.every((o) => !o.text) // TRUE / FALSE / NOT GIVEN, or paragraph letters
  return (
    <fieldset data-question={question.id} disabled={locked}>
      <legend className="mb-1">
        <QuestionNumber>{question.number}</QuestionNumber>
        <span className="whitespace-pre-line">{question.prompt}</span>
      </legend>
      <div className={cn('ml-9', short ? 'flex flex-wrap gap-x-2' : 'space-y-1')}>
        {options.map((option) => (
          <label key={option.key} className={choiceClasses}>
            <input
              type="radio"
              name={`question-${question.id}`}
              value={option.key}
              checked={value === option.key}
              onChange={() => onChange(option.key)}
              className="mt-1 size-4 shrink-0 accent-ink"
            />
            <span>
              <strong>{option.key}</strong>
              {option.text && <span className="ml-3">{option.text}</span>}
            </span>
          </label>
        ))}
      </div>
      {value !== null && !locked && (
        <button
          type="button"
          onClick={() => onChange(null)}
          aria-label={`Clear answer to question ${question.number}`}
          className="ml-12 min-h-8 text-body-sm text-muted underline"
        >
          Clear answer
        </button>
      )}
    </fieldset>
  )
}

/** "Choose TWO": one set of checkboxes for the whole group. */
function MultiChoice({ group, answers, locked, range, onChange }: Props & { range: string }) {
  const limit = group.questions.length
  const chosen = group.questions.map((q) => answers[q.id]).filter(Boolean)
  const prompts = group.questions.map((q) => q.prompt).filter(Boolean)
  return (
    <fieldset data-question={group.questions.map((q) => q.id).join(' ')} disabled={locked}>
      <legend className="mb-1">
        <QuestionNumber>{range.replace(/^\D+/, '')}</QuestionNumber>
        <span className="whitespace-pre-line">{prompts.join('\n')}</span>
      </legend>
      <div className="ml-9 space-y-1">
        {group.options.map((option) => {
          const checked = chosen.includes(option.key)
          return (
            <label key={option.key} className={cn(choiceClasses, !checked && chosen.length >= limit && 'text-muted')}>
              <input
                type="checkbox"
                value={option.key}
                checked={checked}
                disabled={!checked && chosen.length >= limit}
                onChange={() => onChange(toggleLetter(group, answers, option.key))}
                className="mt-1 size-4 shrink-0 accent-ink"
              />
              <span>
                <strong>{option.key}</strong>
                {option.text && <span className="ml-3">{option.text}</span>}
              </span>
            </label>
          )
        })}
      </div>
      <p role="status" className="mt-2 ml-12 text-body-sm text-muted">
        {chosen.length} of {limit} chosen{chosen.length >= limit && '. Untick one to change your answer.'}
      </p>
    </fieldset>
  )
}
