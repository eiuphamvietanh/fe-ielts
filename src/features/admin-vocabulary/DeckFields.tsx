import { TextAreaField, TextField } from '../../shared/ui/Field'

export type DeckForm = { name: string; description: string }

type Props = { value: DeckForm; errors: Record<string, string>; onChange: (value: DeckForm) => void }

export function DeckFields({ value, errors, onChange }: Props) {
  return (
    <>
      <TextField
        label="Name"
        required
        maxLength={200}
        value={value.name}
        error={errors.name}
        onChange={(e) => onChange({ ...value, name: e.target.value })}
      />
      <TextAreaField
        label="Description"
        hint="Optional. Students see it. If the words come from somewhere else, credit the source and its licence here."
        rows={5}
        maxLength={2000}
        value={value.description}
        error={errors.description}
        onChange={(e) => onChange({ ...value, description: e.target.value })}
      />
    </>
  )
}
