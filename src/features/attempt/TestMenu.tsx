import { useState, type ReactNode } from 'react'
import { ALargeSmall, EllipsisVertical } from 'lucide-react'
import { Button } from '../../shared/ui/Button'
import { Dialog } from '../../shared/ui/Dialog'
import { CONTRASTS, TEXT_SIZES, type Display } from './display'

type Props = {
  display: Display
  onChange: (display: Display) => void
  /** Actions that do not fit in the header on phones. */
  phoneActions?: (close: () => void) => ReactNode
}

/** Text size and colours. On phones it is also the menu for everything else. */
export function TestMenu({ display, onChange, phoneActions }: Props) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        aria-label="Display settings"
        aria-haspopup="dialog"
        className="max-md:size-10 max-md:px-0"
        onClick={() => setOpen(true)}
      >
        <EllipsisVertical className="size-5 md:hidden" aria-hidden />
        <ALargeSmall className="size-5 max-md:hidden" aria-hidden />
        <span className="max-md:hidden">Display</span>
      </Button>
      {open && (
        <Dialog title="Display" onClose={close}>
          <div className="space-y-6">
            <Choice
              legend="Text size"
              options={TEXT_SIZES}
              value={display.text}
              onChange={(text) => onChange({ ...display, text })}
            />
            <Choice
              legend="Colours"
              options={CONTRASTS}
              value={display.contrast}
              onChange={(contrast) => onChange({ ...display, contrast })}
            />
            <div className="flex flex-wrap gap-3">
              <Button onClick={close}>Done</Button>
              <div className="md:hidden">{phoneActions?.(close)}</div>
            </div>
          </div>
        </Dialog>
      )}
    </>
  )
}

type ChoiceProps<T extends string> = {
  legend: string
  options: Record<T, string>
  value: T
  onChange: (value: T) => void
}

function Choice<T extends string>({ legend, options, value, onChange }: ChoiceProps<T>) {
  return (
    <fieldset>
      <legend className="font-semibold">{legend}</legend>
      {(Object.keys(options) as T[]).map((key) => (
        <label key={key} className="flex min-h-11 cursor-pointer items-center gap-3">
          <input
            type="radio"
            name={legend}
            checked={value === key}
            onChange={() => onChange(key)}
            className="size-4 accent-ink"
          />
          {options[key]}
        </label>
      ))}
    </fieldset>
  )
}
