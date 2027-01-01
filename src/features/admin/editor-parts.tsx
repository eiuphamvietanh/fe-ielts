import { useContext, useState, type ReactNode } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import type { Option, QuestionType } from '../../shared/api/types'
import { cn } from '../../shared/lib/cn'
import { Button } from '../../shared/ui/Button'
import { controlClasses } from '../../shared/ui/control-classes'
import { TextField } from '../../shared/ui/Field'
import { removeAt, replaceAt } from './lists'
import { PlaceTargetContext, type PlaceTarget } from './place-target'
import { nextOption } from './test-form'

/** Error messages by field name, relative to the part of the test being edited. */
export type FieldErrors = (field: string) => string | undefined

type PlaceProps = { id: string; title: string; onRemove: () => void; children: ReactNode }

const contains = (id: string, target: PlaceTarget) => target !== null && `${target.id}-`.startsWith(`${id}-`)

/**
 * A part of the test that opens and closes. Its fields exist only while it is open, because a whole test has
 * hundreds. A problem link opens every part around its target.
 */
export function Place({ id, title, onRemove, children }: PlaceProps) {
  const { target } = useContext(PlaceTargetContext)
  const [seenTarget, setSeenTarget] = useState(target)
  const [open, setOpen] = useState(() => contains(id, target))
  if (target !== seenTarget) {
    setSeenTarget(target)
    if (contains(id, target)) setOpen(true)
  }
  return (
    <details
      id={id}
      open={open}
      onToggle={(event) => {
        if (event.target === event.currentTarget) setOpen(event.currentTarget.open)
      }}
      className="scroll-mt-24 border border-line bg-panel"
    >
      <summary className="cursor-pointer px-5 py-3 font-semibold hover:bg-accent-soft">{title}</summary>
      {open && (
        <div className="space-y-5 border-t border-line p-5">
          {children}
          <Button variant="outline" size="sm" aria-label={`Remove ${title}`} onClick={onRemove}>
            <Trash2 className="size-4" aria-hidden />
            Remove
          </Button>
        </div>
      )}
    </details>
  )
}

export function AddButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <Button variant="secondary" size="sm" onClick={onClick}>
      <Plus className="size-4" aria-hidden />
      {children}
    </Button>
  )
}

type NumberFieldProps = {
  label: string
  value: number | null
  min?: number
  max?: number
  hint?: string
  error?: string
  onChange: (value: number | null) => void
}

export function NumberField({ value, min = 0, onChange, ...props }: NumberFieldProps) {
  return (
    <TextField
      {...props}
      type="number"
      min={min}
      step={1}
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value === '' ? null : Math.trunc(Number(e.target.value)))}
    />
  )
}

export function CheckField({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="size-4 accent-ink"
      />
      {label}
    </label>
  )
}

type OptionsProps = { options: Option[]; type: QuestionType; onChange: (options: Option[]) => void }

export function OptionsEditor({ options, type, onChange }: OptionsProps) {
  return (
    <fieldset>
      <legend className="mb-2 text-body-sm font-semibold">Options</legend>
      <ul className="space-y-2">
        {options.map((option, i) => (
          <li key={i} className="flex gap-2">
            <input
              aria-label={`Key of option ${i + 1}`}
              maxLength={10}
              value={option.key}
              onChange={(e) => onChange(replaceAt(options, i, { ...option, key: e.target.value }))}
              className={cn(controlClasses, 'w-20 shrink-0')}
            />
            <input
              aria-label={`Text of option ${i + 1}`}
              maxLength={1000}
              placeholder={type === 'PLAN_MAP_DIAGRAM_LABELLING' ? 'Leave empty if the letter is on the image' : undefined}
              value={option.text ?? ''}
              onChange={(e) => onChange(replaceAt(options, i, { ...option, text: e.target.value }))}
              className={controlClasses}
            />
            <Button variant="outline" aria-label={`Remove option ${option.key}`} onClick={() => onChange(removeAt(options, i))}>
              <Trash2 className="size-4" aria-hidden />
            </Button>
          </li>
        ))}
      </ul>
      <div className="mt-2">
        <AddButton onClick={() => onChange([...options, nextOption(options, type)])}>Add option</AddButton>
      </div>
    </fieldset>
  )
}
