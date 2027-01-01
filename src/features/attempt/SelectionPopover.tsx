import { useEffect, useRef, useState, type Ref } from 'react'
import { BookPlus, Eraser, StickyNote } from 'lucide-react'
import { Button } from '../../shared/ui/Button'
import { AddToVocabulary } from '../vocabulary/AddToVocabulary'
import { HIGHLIGHT_COLORS, NOTE_LENGTH, type HighlightColor, type Mark } from './highlights'

export type Panel = 'note' | 'vocabulary' | null

type Props = {
  ref: Ref<HTMLDivElement>
  position: { top: number; left: number }
  /** The highlights inside the selected text. */
  existing: Mark[]
  text: string
  context: string
  /** Where saved words come from. Null where vocabulary is closed, such as in exams. */
  sectionId: number | null
  panel: Panel
  onPanel: (panel: Panel) => void
  /** Null where text cannot be coloured. Notes belong to colours, so they are hidden too. */
  onColor: ((color: HighlightColor | null) => void) | null
  onNote: (note: string) => void
}

/** What can be done with selected text: colour it, write a note, or save the word. */
export function SelectionPopover(props: Props) {
  const { ref, position, existing, text, context, sectionId, panel, onPanel, onColor, onNote } = props
  const inside = useRef<HTMLDivElement>(null)
  const oldNote = existing.find((m) => m.note)?.note ?? ''

  useEffect(() => {
    if (panel) inside.current?.scrollIntoView({ block: 'nearest' })
  }, [panel])

  return (
    <div
      ref={ref}
      style={position}
      onMouseDown={(e) => {
        if (!(e.target as Element).closest('[data-panel]')) e.preventDefault() // keeps the text selected
      }}
      className="absolute z-(--z-dropdown) w-[326px] max-w-full border border-line-strong bg-panel p-1 text-body-sm shadow-overlay"
    >
      {onColor && (
        <div role="toolbar" aria-label="Highlight colour" className="flex flex-wrap gap-1">
          {HIGHLIGHT_COLORS.map((color, i) => (
            <button
              key={color}
              type="button"
              title={`${color[0].toUpperCase()}${color.slice(1)} (${i + 1})`}
              aria-label={`Highlight ${color}`}
              aria-pressed={existing.length === 1 && existing[0].color === color}
              onClick={() => onColor(color)}
              style={{ background: `var(--color-mark-${color})` }}
              className="size-9 border border-line-strong hover:border-ink aria-pressed:border-3 aria-pressed:border-ink"
            />
          ))}
          {existing.length > 0 && (
            <button
              type="button"
              title="Remove highlight"
              aria-label="Remove highlight"
              onClick={() => onColor(null)}
              className="inline-flex size-9 items-center justify-center hover:bg-accent-soft"
            >
              <Eraser className="size-5" aria-hidden />
            </button>
          )}
        </div>
      )}
      {oldNote && panel !== 'note' && <p className="max-h-32 overflow-y-auto px-2 pt-2 whitespace-pre-wrap">{oldNote}</p>}
      <div className="mt-1 flex flex-wrap gap-1">
        {onColor && (
          <PanelButton open={panel === 'note'} onClick={() => onPanel(panel === 'note' ? null : 'note')}>
            <StickyNote className="size-4" aria-hidden />
            {oldNote ? 'Edit note' : 'Add note'}
          </PanelButton>
        )}
        {sectionId !== null && (
          <PanelButton open={panel === 'vocabulary'} onClick={() => onPanel(panel === 'vocabulary' ? null : 'vocabulary')}>
            <BookPlus className="size-4" aria-hidden />
            Add to vocabulary
          </PanelButton>
        )}
      </div>
      {panel && (
        <div ref={inside} data-panel className="mt-1 scroll-mb-4 border-t border-line p-2">
          {panel === 'note' && <NoteForm initial={oldNote} onSave={onNote} />}
          {panel === 'vocabulary' && sectionId !== null && (
            <AddToVocabulary text={text} context={context} sectionId={sectionId} />
          )}
        </div>
      )}
    </div>
  )
}

type PanelButtonProps = { open: boolean; onClick: () => void; children: React.ReactNode }

function PanelButton({ open, onClick, children }: PanelButtonProps) {
  return (
    <button
      type="button"
      aria-expanded={open}
      onClick={onClick}
      className="inline-flex min-h-9 items-center gap-1.5 px-2 font-semibold hover:bg-accent-soft aria-expanded:bg-accent-soft"
    >
      {children}
    </button>
  )
}

function NoteForm({ initial, onSave }: { initial: string; onSave: (note: string) => void }) {
  const [note, setNote] = useState(initial)
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onSave(note.trim())
      }}
      className="space-y-2"
    >
      <textarea
        autoFocus
        aria-label="Note"
        rows={3}
        maxLength={NOTE_LENGTH}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        className="block w-full rounded-control border border-input-border bg-input-bg p-2 text-body"
      />
      <Button type="submit" size="sm">
        Save note
      </Button>
    </form>
  )
}
