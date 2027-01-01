import { useQuery } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { errorMessage } from '../../shared/api/client'
import { getQuestionTypes } from '../../shared/api/endpoints'
import type { QuestionType } from '../../shared/api/types'
import { QUESTION_TYPE_NAMES } from '../../shared/config/labels'
import type { SkillInfo } from '../../shared/config/skills'
import { Alert } from '../../shared/ui/Alert'
import { Button } from '../../shared/ui/Button'
import { SelectField } from '../../shared/ui/Field'
import { ErrorState, Loading } from '../../shared/ui/States'
import { useStartAttempt } from './useStartAttempt'

export function QuestionTypes({ info }: { info: SkillInfo }) {
  const [type, setType] = useState<QuestionType | null>(null)
  const [count, setCount] = useState(3)
  const start = useStartAttempt()
  const types = useQuery({ queryKey: ['question-types', info.skill], queryFn: () => getQuestionTypes(info.skill) })
  if (types.isPending) return <Loading />
  if (types.isError) return <ErrorState error={types.error} onRetry={() => void types.refetch()} />

  function submit(event: FormEvent) {
    event.preventDefault()
    if (type) start.mutate({ scope: 'QUESTION_TYPE', skill: info.skill, questionType: type, groupCount: count })
  }
  return (
    <form onSubmit={submit}>
      <fieldset>
        <legend className="mb-4 font-semibold">Which question type?</legend>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {types.data.map(({ questionType, groupCount }) => (
            <label
              key={questionType}
              className="flex cursor-pointer items-start gap-3 border border-line bg-panel p-4 hover:border-ink has-checked:border-ink has-checked:bg-accent-soft has-disabled:cursor-not-allowed has-disabled:bg-panel-muted has-disabled:text-muted has-disabled:hover:border-line"
            >
              <input
                type="radio"
                name="question-type"
                required
                disabled={groupCount === 0}
                checked={type === questionType}
                onChange={() => setType(questionType)}
                className="mt-1 size-4 accent-ink"
              />
              <span>
                <span className="font-semibold">{QUESTION_TYPE_NAMES[questionType]}</span>
                <span className="block text-body-sm text-muted">
                  {groupCount === 0 ? 'None yet' : groupCount === 1 ? '1 group' : `${groupCount} groups`}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="mt-8 max-w-60">
        <SelectField
          label="How many groups?"
          hint="Groups you have not seen come first."
          value={count}
          onChange={(e) => setCount(Number(e.target.value))}
        >
          {Array.from({ length: 10 }, (_, i) => (
            <option key={i} value={i + 1}>
              {i + 1}
            </option>
          ))}
        </SelectField>
      </div>
      {start.error && <Alert className="mt-4">{errorMessage(start.error)}</Alert>}
      <Button type="submit" className="mt-6" loading={start.isPending} disabled={!type}>
        Start practice
      </Button>
    </form>
  )
}
