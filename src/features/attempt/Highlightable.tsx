import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import {
  canHighlight,
  draw,
  drawMarks,
  HIGHLIGHT_COLORS,
  paint,
  rangesOf,
  sentenceOf,
  spanOf,
  textOf,
  type HighlightColor,
  type Mark,
  type Span,
} from './highlights'
import { SelectionPopover, type Panel } from './SelectionPopover'

type Props = {
  marks: Mark[]
  /** Null where text can be looked up but not coloured, as on the result page. */
  onChange: ((marks: Mark[]) => void) | null
  disabled: boolean
  /** For saving words. Null where vocabulary is closed. */
  sectionId: number | null
  children: ReactNode
}

/** `pinned` targets stay when the browser's selection goes, such as after a click or while writing a note. */
type Target = Span & { top: number; left: number; pinned: boolean; panel: Panel; text: string; context: string }

const BAR = { width: 326, height: 88, gap: 8 }
const NO_MARKS: Mark[] = []

/** Text the student can colour: select it, or click a highlight, and choose what to do with it. Needs a scrolling `data-pane` around it. */
export function Highlightable({ marks, onChange, disabled, sectionId, children }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const [target, setTarget] = useState<Target | null>(null)
  const open = target !== null && !disabled

  useLayoutEffect(() => {
    if (content.current && canHighlight()) return drawMarks(content.current, marks)
  }, [marks])

  // Writing a note takes the browser's selection away, so the text is marked in another way.
  useLayoutEffect(() => {
    if (content.current && target?.panel && open) return draw(content.current, target, 'pending')
  }, [target, open])

  useEffect(() => {
    if (disabled || !canHighlight()) return
    let timer = 0
    let dragging = false
    const check = () => {
      const selection = getSelection()
      const range = selection?.rangeCount && !selection.isCollapsed ? selection.getRangeAt(0) : null
      const root = content.current
      const span = root && range && root.contains(range.startContainer) ? spanOf(root, range) : null
      // The same text again must not close an open panel.
      if (span) {
        const next = place(box.current!, root!, span, false)
        setTarget((t) => (t?.pinned && t.start === span.start && t.end === span.end ? t : next))
      }
      else setTarget((t) => (t?.pinned ? t : null))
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

  const existing = target ? marks.filter((m) => m.start < target.end && m.end > target.start) : []

  function openPanel(next: Panel) {
    if (target) setTarget({ ...target, panel: next, pinned: true })
  }

  function choose(color: HighlightColor | null) {
    if (!target || !onChange) return
    // Recolouring a whole highlight keeps its note.
    const same = existing.find((m) => m.start === target.start && m.end === target.end)
    onChange(paint(marks, target, color, same?.note))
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
      if (e.target instanceof HTMLElement && e.target.matches('input[type="text"], input[type="range"], select, textarea')) return
      const color = HIGHLIGHT_COLORS[Number(e.key) - 1]
      if (e.key === 'Escape') close()
      else if (color && onChange) choose(color)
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
    if (!mark) return
    setTarget(place(box.current!, root, mark, true))
  }

  return (
    <div ref={box} className="relative">
      <div ref={content} onClick={onClick}>
        {children}
      </div>
      {open && (
        <SelectionPopover
          key={`${target.start}-${target.end}`}
          ref={bar}
          position={{ top: target.top, left: target.left }}
          existing={existing}
          text={target.text}
          context={target.context}
          sectionId={sectionId}
          panel={target.panel}
          onPanel={openPanel}
          onColor={onChange && choose}
          onNote={(note) => {
            onChange?.(paint(marks, target, existing[0]?.color ?? HIGHLIGHT_COLORS[0], note))
            close()
          }}
        />
      )}
    </div>
  )
}

/** Text on a finished test: words can be looked up and saved, and nothing else. */
export function Lookup({ sectionId, children }: { sectionId: number; children: ReactNode }) {
  return (
    <Highlightable marks={NO_MARKS} onChange={null} disabled={false} sectionId={sectionId}>
      {children}
    </Highlightable>
  )
}

const pane = (box: HTMLElement) => box.closest<HTMLElement>('[data-pane]')!

const rectsOf = (root: Node, span: Span) => rangesOf(root, span).flatMap((range) => [...range.getClientRects()])

/** Under the text if it fits there, else above it, and always in view. */
function place(box: HTMLElement, root: Node, { start, end }: Span, pinned: boolean): Target | null {
  const rects = rectsOf(root, { start, end })
  const last = rects.at(-1)
  if (!last) return null
  const origin = box.getBoundingClientRect()
  const view = pane(box).getBoundingClientRect()
  const height = BAR.height * Math.ceil(BAR.width / origin.width) // it wraps in a narrow pane
  const lowest = view.bottom - height - BAR.gap
  const below = last.bottom + BAR.gap
  const top = below <= lowest ? below : rects[0].top - height - BAR.gap
  return {
    start,
    end,
    pinned,
    panel: null,
    text: textOf(root, { start, end }),
    context: sentenceOf(root, { start, end }),
    top: Math.max(view.top + BAR.gap, Math.min(top, lowest)) - origin.top,
    left: Math.max(0, Math.min(last.left - origin.left, origin.width - BAR.width)),
  }
}
