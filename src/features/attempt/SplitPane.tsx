import type { CSSProperties, KeyboardEvent, PointerEvent, ReactNode } from 'react'
import { cn } from '../../shared/lib/cn'
import { useStored } from '../../shared/lib/useStored'

export type Side = 'left' | 'right'

type Props = {
  /** Where this browser keeps the width. */
  storageKey: string
  names: Record<Side, string>
  left: ReactNode
  right: ReactNode
  /** The side on screen when there is no room for both. */
  tab: Side
  onTabChange: (tab: Side) => void
}

const MIN = 30
const MAX = 70
const STEP = 2

/** Two scrolling panes with a divider to drag, or tabs on phones and tablets. Both panes always stay on the page. */
export function SplitPane({ storageKey, names, left, right, tab, onTabChange }: Props) {
  const [stored, setStored] = useStored(storageKey, 50)
  const width = clamp(stored)

  function drag(e: PointerEvent<HTMLElement>) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const box = e.currentTarget.parentElement!.getBoundingClientRect()
    setStored(clamp(((e.clientX - box.left) / box.width) * 100))
  }

  function onKeyDown(e: KeyboardEvent) {
    const next = { ArrowLeft: width - STEP, ArrowRight: width + STEP, Home: MIN, End: MAX }[e.key]
    if (next === undefined) return
    e.preventDefault()
    setStored(clamp(next))
  }

  // Both panes share one cell on small screens. The hidden one keeps its size, and so its scroll position.
  const pane = (side: Side) =>
    cn('col-start-1 row-start-1 min-h-0 min-w-0', side === 'right' && 'lg:col-start-3', tab !== side && 'invisible lg:visible')

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="grid grid-cols-2 border-b border-line bg-panel lg:hidden">
        {(['left', 'right'] as const).map((side) => (
          <button
            key={side}
            type="button"
            aria-pressed={tab === side}
            onClick={() => onTabChange(side)}
            className={cn('min-h-11 border-b-4 border-transparent font-semibold', tab === side && 'border-ink')}
          >
            {names[side]}
          </button>
        ))}
      </div>
      <div
        style={{ '--left': `${width}%` } as CSSProperties}
        className="grid min-h-0 flex-1 grid-cols-1 grid-rows-1 lg:grid-cols-[var(--left)_auto_minmax(0,1fr)]"
      >
        <div className={pane('left')}>{left}</div>
        <div
          role="separator"
          tabIndex={0}
          aria-orientation="vertical"
          aria-label={`Resize ${names.left} and ${names.right}`}
          aria-valuenow={Math.round(width)}
          aria-valuemin={MIN}
          aria-valuemax={MAX}
          title="Drag to resize. Double-click to reset."
          onPointerDown={(e) => {
            e.preventDefault() // no text selection while dragging
            e.currentTarget.focus({ preventScroll: true })
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerMove={drag}
          onDoubleClick={() => setStored(50)}
          onKeyDown={onKeyDown}
          className="group col-start-2 row-start-1 hidden w-4 cursor-col-resize touch-none items-center justify-center border-x border-line bg-panel-muted hover:bg-accent-soft focus-visible:-outline-offset-2 lg:flex"
        >
          <span aria-hidden className="h-10 w-1 rounded-pill bg-line-strong group-hover:bg-ink" />
        </div>
        <div className={pane('right')}>{right}</div>
      </div>
    </div>
  )
}

const clamp = (width: number) => Math.min(MAX, Math.max(MIN, width))
