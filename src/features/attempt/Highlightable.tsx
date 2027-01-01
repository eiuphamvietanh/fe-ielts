import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { Eraser } from 'lucide-react'
import {
  canHighlight,
  drawMarks,
  HIGHLIGHT_COLORS,
  paint,
  rangesOf,
  spanOf,
  type HighlightColor,
  type Mark,
  type Span,
} from './highlights'

type Props = {
  marks: Mark[]
  onChange: (marks: Mark[]) => void
  disabled: boolean
  children: ReactNode
}

type Target = Span & { top: number; left: number; clicked: boolean }

const BAR = { width: 326, height: 46, gap: 8 }

/** Text the student can colour: select it, or click a highlight, and choose from the bar. Needs a scrolling `data-pane` around it. */
export function Highlightable({ marks, onChange, disabled, children }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const [target, setTarget] = useState<Target | null>(null)
  const open = target !== null && !disabled

  useLayoutEffect(() => {
    if (content.current && canHighlight()) return drawMarks(content.current, marks)
  }, [marks])

  useEffect(() => {
    if (disabled || !canHighlight()) return
    let timer = 0
    let dragging = false
    const check = () => {
      const selection = getSelection()
      const range = selection?.rangeCount && !selection.isCollapsed ? selection.getRangeAt(0) : null
      const root = content.current
      const span = root && range && root.contains(range.startContainer) ? spanOf(root, range) : null
      if (span) setTarget(place(box.current!, root!, span, false))
      else setTarget((t) => (t?.clicked ? t : null))
    }
    // Waits for the selection to settle: on phones it changes with every move of a handle.
    const soon = () => {
      clearTimeout(timer)
      if (!dragging) timer = window.setTimeout(check, 150)
    }
    const down = (e: PointerEvent) => {
      if (bar.current?.contains(e.target as Node)) return
      dragging = true
      setTarget(null)
    }
    const up = () => {
      dragging = false
      soon()
    }
    document.addEventListener('selectionchange', soon)
    document.addEventListener('pointerdown', down)
    document.addEventListener('pointerup', up)
    document.addEventListener('pointercancel', up)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('selectionchange', soon)
      document.removeEventListener('pointerdown', down)
      document.removeEventListener('pointerup', up)
      document.removeEventListener('pointercancel', up)
    }
  }, [disabled])

  function choose(color: HighlightColor | null) {
    if (!target) return
    onChange(paint(marks, target, color))
    close()
  }

  function close() {
    if (bar.current?.contains(document.activeElement)) pane(box.current!).focus({ preventScroll: true })
    getSelection()?.removeAllRanges()
    setTarget(null)
  }

  // Number keys, because Tab may reach other controls before the bar.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.target instanceof HTMLElement && e.target.matches('input[type="text"], input[type="range"], select')) return
      const color = HIGHLIGHT_COLORS[Number(e.key) - 1]
      if (e.key === 'Escape') close()
      else if (color) choose(color)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  function onClick(e: MouseEvent) {
    const root = content.current
    if (disabled || !root || !canHighlight() || getSelection()?.isCollapsed === false) return
    if ((e.target as Element).closest('label, button, input, select, a')) return // these clicks answer the question
    const mark = marks.find((m) =>
      rectsOf(root, m).some(
        (r) => e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom,
      ),
    )
    if (mark) setTarget(place(box.current!, root, mark, true))
  }

  const existing = target ? marks.filter((m) => m.start < target.end && m.end > target.start) : []

  return (
    <div ref={box} className="relative">
      <div ref={content} onClick={onClick}>
        {children}
      </div>
      {open && (
        <div
          ref={bar}
          role="toolbar"
          aria-label="Highlight colour"
          onMouseDown={(e) => e.preventDefault()} // keeps the text selected
          style={{ top: target.top, left: target.left }}
          className="absolute z-(--z-dropdown) flex gap-1 border border-line-strong bg-panel p-1 shadow-overlay"
        >
          {HIGHLIGHT_COLORS.map((color, i) => (
            <button
              key={color}
              type="button"
              title={`${color[0].toUpperCase()}${color.slice(1)} (${i + 1})`}
              aria-label={`Highlight ${color}`}
              aria-pressed={existing.length === 1 && existing[0].color === color}
              onClick={() => choose(color)}
              style={{ background: `var(--color-mark-${color})` }}
              className="size-9 border border-line-strong hover:border-ink aria-pressed:border-3 aria-pressed:border-ink"
            />
          ))}
          {existing.length > 0 && (
            <button
              type="button"
              title="Remove highlight"
              aria-label="Remove highlight"
              onClick={() => choose(null)}
              className="inline-flex size-9 items-center justify-center hover:bg-accent-soft"
            >
              <Eraser className="size-5" aria-hidden />
            </button>
          )}
        </div>
      )}
    </div>
  )
}

const pane = (box: HTMLElement) => box.closest<HTMLElement>('[data-pane]')!

const rectsOf = (root: Node, span: Span) => rangesOf(root, span).flatMap((range) => [...range.getClientRects()])

/** Under the text if it fits there, else above it, and always in view. */
function place(box: HTMLElement, root: Node, { start, end }: Span, clicked: boolean): Target | null {
  const rects = rectsOf(root, { start, end })
  const last = rects.at(-1)
  if (!last) return null
  const origin = box.getBoundingClientRect()
  const view = pane(box).getBoundingClientRect()
  const lowest = view.bottom - BAR.height - BAR.gap
  const below = last.bottom + BAR.gap
  const top = below <= lowest ? below : rects[0].top - BAR.height - BAR.gap
  return {
    start,
    end,
    clicked,
    top: Math.max(view.top + BAR.gap, Math.min(top, lowest)) - origin.top,
    left: Math.max(0, Math.min(last.left - origin.left, origin.width - BAR.width)),
  }
}
