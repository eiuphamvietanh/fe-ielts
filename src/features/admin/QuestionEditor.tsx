import type { GroupDto, QuestionDto, SectionDto, Skill } from '../../shared/api/types'
import { SelectField, TextAreaField, TextField } from '../../shared/ui/Field'
import { NumberField, OptionsEditor, Place, type FieldErrors } from './editor-parts'
import { answerKeys } from './test-form'
import { optionOwner } from './type-rules'

type Props = {
  id: string
  skill: Skill
  section: SectionDto
  group: GroupDto
  question: QuestionDto
  errors: FieldErrors
  onChange: (question: QuestionDto) => void
  onRemove: () => void
}

export function QuestionEditor({ id, skill, section, group, question: q, errors, onChange, onRemove }: Props) {
  const set = (change: Partial<QuestionDto>) => onChange({ ...q, ...change })
  const typed = group.answerFormat === 'TEXT'
  const keys = answerKeys(group, q, section)
  const answer = q.acceptedAnswers[0] ?? ''
  const wrongKeys = typed ? [] : keys.filter((key) => key !== answer)

  return (
    <Place id={id} title={`Question ${q.number}`} onRemove={onRemove}>
      <div className="grid gap-5 sm:grid-cols-[8rem_1fr]">
        <NumberField
          label="Number"
          min={1}
          max={40}
          value={q.number}
          error={errors('number')}
          onChange={(number) => set({ number: number ?? 1 })}
        />
        <TextField
          label="Question text"
          hint={group.template ? 'Not needed when the template has the gap' : undefined}
          maxLength={2000}
          value={q.prompt ?? ''}
          error={errors('prompt')}
          onChange={(e) => set({ prompt: e.target.value })}
        />
      </div>

      {optionOwner(group) === 'question' && (
        <OptionsEditor options={q.options} type={group.questionType} onChange={(options) => set({ options })} />
      )}

      {typed ? (
        <div className="grid gap-5 sm:grid-cols-[1fr_12rem]">
          <TextAreaField
            label="Accepted answers, one per line"
            hint="List every spelling and number form. Brackets mark optional parts: (the) library"
            value={q.acceptedAnswers.join('\n')}
            error={errors('acceptedAnswers')}
            onChange={(e) => set({ acceptedAnswers: e.target.value.split('\n') })}
          />
          <NumberField
            label="Any-order set"
            hint="Same number for answers that can be swapped"
            value={q.anyOrderSet}
            error={errors('anyOrderSet')}
            onChange={(anyOrderSet) => set({ anyOrderSet })}
          />
        </div>
      ) : (
        <SelectField
          label="Correct answer"
          value={answer}
          error={errors('acceptedAnswers')}
          onChange={(e) => set({ acceptedAnswers: e.target.value ? [e.target.value] : [] })}
        >
          <option value="">Choose</option>
          {[...new Set(answer ? [...keys, answer] : keys)].map((key) => (
            <option key={key} value={key}>
              {key}
            </option>
          ))}
        </SelectField>
      )}

      <TextAreaField
        label="Explanation"
        maxLength={5000}
        value={q.explanation ?? ''}
        error={errors('explanation')}
        onChange={(e) => set({ explanation: e.target.value })}
      />
      <TextAreaField
        label="Evidence quote"
        hint={`Copy it exactly from the ${skill === 'READING' ? 'paragraph' : 'transcript'}`}
        rows={2}
        maxLength={5000}
        value={q.evidenceQuote ?? ''}
        error={errors('evidenceQuote')}
        onChange={(e) => set({ evidenceQuote: e.target.value })}
      />
      {skill === 'READING' ? (
        <SelectField
          label="Evidence paragraph"
          value={q.evidenceParagraph ?? ''}
          error={errors('evidenceParagraph')}
          onChange={(e) => set({ evidenceParagraph: e.target.value || null })}
        >
          <option value="">Choose</option>
          {[...new Set([...section.paragraphs.map((p) => p.label), q.evidenceParagraph])].map(
            (label) =>
              label && (
                <option key={label} value={label}>
                  {label}
                </option>
              ),
          )}
        </SelectField>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          <NumberField
            label="Evidence starts at (seconds)"
            value={q.evidenceStart}
            error={errors('evidenceStart')}
            onChange={(evidenceStart) => set({ evidenceStart })}
          />
          <NumberField
            label="Evidence ends at (seconds)"
            value={q.evidenceEnd}
            error={errors('evidenceEnd')}
            onChange={(evidenceEnd) => set({ evidenceEnd })}
          />
        </div>
      )}

      {wrongKeys.length > 0 && (
        <details>
          <summary className="cursor-pointer text-body-sm font-semibold">Why other options are wrong (optional)</summary>
          <div className="mt-3 space-y-3">
            {wrongKeys.map((key) => (
              <TextField
                key={key}
                label={`Why not ${key}?`}
                maxLength={2000}
                value={q.wrongOptionReasons[key] ?? ''}
                onChange={(e) => set({ wrongOptionReasons: { ...q.wrongOptionReasons, [key]: e.target.value } })}
              />
            ))}
          </div>
        </details>
      )}
    </Place>
  )
}
