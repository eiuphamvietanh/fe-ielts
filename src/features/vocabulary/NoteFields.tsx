import { TextAreaField } from '../../shared/ui/Field'

export type NoteAndContext = { note: string; context: string }

type Props = { value: NoteAndContext; onChange: (value: NoteAndContext) => void; errors: Record<string, string> }

export function NoteFields({ value, onChange, errors }: Props) {
  return (
    <>
      <TextAreaField
        label="Your note (optional)"
        maxLength={1000}
        value={value.note}
        error={errors.note}
        onChange={(e) => onChange({ ...value, note: e.target.value })}
      />
      <TextAreaField
        label="Sentence where you found it (optional)"
        maxLength={500}
        value={value.context}
        error={errors.context}
        onChange={(e) => onChange({ ...value, context: e.target.value })}
      />
    </>
  )
}
