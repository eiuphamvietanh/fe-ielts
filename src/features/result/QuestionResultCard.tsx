import { Check, X } from 'lucide-react'
import type { Option, QuestionResult } from '../../shared/api/types'
import { WRONG_REASONS } from '../../shared/config/labels'
import { cn } from '../../shared/lib/cn'
import { Button } from '../../shared/ui/Button'

type Props = {
  result: QuestionResult
  prompt: string | null
  options: Option[]
  selected: boolean
  evidenceLabel: string
  onShowEvidence: () => void
}

export function QuestionResultCard({ result, prompt, options, selected, evidenceLabel, onShowEvidence }: Props) {
  const withText = (key: string) => {
    const text = options.find((o) => o.key.toLowerCase() === key.toLowerCase())?.text
    return text ? `${key}. ${text}` : key
  }
  const { correct } = result
  return (
    <li
      aria-label={`Question ${result.number}`}
      className={cn(
        'border border-l-4 border-line bg-panel p-4',
        correct ? 'border-l-correct' : 'border-l-wrong',
        selected && 'outline-2 outline-ink',
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <p>
          <strong className="mr-2">{result.number}</strong>
          <span className="whitespace-pre-line">{prompt}</span>
        </p>
        <span
          className={cn('flex shrink-0 items-center gap-1 font-semibold', correct ? 'text-correct' : 'text-wrong')}
        >
          {correct ? <Check className="size-5" aria-hidden /> : <X className="size-5" aria-hidden />}
          {correct ? 'Right' : 'Wrong'}
        </span>
      </div>
      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        <dt className="text-muted">Your answer</dt>
        <dd className="break-words">{result.answer === null ? <em>Blank</em> : withText(result.answer)}</dd>
        <dt className="text-muted">{result.acceptedAnswers.length > 1 ? 'Accepted answers' : 'Accepted answer'}</dt>
        <dd className="font-semibold">{result.acceptedAnswers.map(withText).join(' / ')}</dd>
      </dl>
      {result.wrongReason && <p className="mt-3">{WRONG_REASONS[result.wrongReason]}</p>}
      {result.wrongOptionReason && (
        <p className="mt-1">
          <strong>Why not {result.answer}?</strong> {result.wrongOptionReason}
        </p>
      )}
      {result.explanation && <p className="mt-3 whitespace-pre-line text-muted">{result.explanation}</p>}
      {result.evidence.quote && (
        <Button
          variant="secondary"
          size="sm"
          className="mt-3"
          aria-pressed={selected}
          aria-label={`${evidenceLabel} for question ${result.number}`}
          onClick={onShowEvidence}
        >
          {evidenceLabel}
        </Button>
      )}
    </li>
  )
}
