export const HIGHLIGHT_COLORS = ['yellow', 'orange', 'pink', 'purple', 'blue', 'green', 'grey'] as const
export type HighlightColor = (typeof HIGHLIGHT_COLORS)[number]

/** Characters `start` to `end` of the text in one passage or one set of questions. */
export type Span = { start: number; end: number }
export type Mark = Span & { color: HighlightColor }

/** Colours a span, replacing what was there. A null colour removes the highlight. */
export function paint(marks: Mark[], { start, end }: Span, color: HighlightColor | null): Mark[] {
  const next = marks.flatMap((m) => [
    { ...m, end: Math.min(m.end, start) },
    { ...m, start: Math.max(m.start, end) },
  ])
  if (color) next.push({ start, end, color })
  const merged: Mark[] = []
  for (const mark of next.filter((m) => m.start < m.end).sort((a, b) => a.start - b.start)) {
    const last = merged.at(-1)
    if (last && last.end === mark.start && last.color === mark.color) last.end = mark.end
    else merged.push({ ...mark })
  }
  return merged
}

/** Text that comes and goes while answering. Counting it would move every highlight after it. */
const CHANGING_TEXT = 'button, select, [role="status"]'

function textNodes(root: Node) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, (node) => {
    if (node instanceof Text) return NodeFilter.FILTER_ACCEPT
    return (node as Element).matches(CHANGING_TEXT) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP
  })
  const found: { node: Text; start: number; end: number }[] = []
  let start = 0
  while (walker.nextNode()) {
    const node = walker.currentNode as Text
    found.push({ node, start, end: start + node.length })
    start += node.length
  }
  return found
}

/** The part of a selection inside `root`, without the spaces at its ends. */
export function spanOf(root: Node, range: Range): Span | null {
  const nodes = textNodes(root)
  let start = Infinity
  let end = -1
  for (const { node, start: offset } of nodes) {
    if (!range.intersectsNode(node)) continue
    const from = node === range.startContainer ? range.startOffset : 0
    const to = node === range.endContainer ? range.endOffset : node.length
    if (from >= to) continue
    start = Math.min(start, offset + from)
    end = Math.max(end, offset + to)
  }
  if (end < 0) return null
  const text = nodes.map(({ node }) => node.data).join('')
  while (start < end && !text[start].trim()) start++
  while (start < end && !text[end - 1].trim()) end--
  return start < end ? { start, end } : null
}

/** One range per text node, so buttons and inputs in between are not coloured. */
export function rangesOf(root: Node, span: Span): Range[] {
  return textNodes(root)
    .filter(({ start, end }) => start < span.end && end > span.start)
    .map(({ node, start, end }) => {
      const range = document.createRange()
      range.setStart(node, Math.max(span.start - start, 0))
      range.setEnd(node, Math.min(span.end, end) - start)
      return range
    })
}

/** False in old browsers, where the test works without highlighting. */
export const canHighlight = () => typeof Highlight !== 'undefined' && typeof CSS !== 'undefined' && 'highlights' in CSS

/** Shows the marks without changing the page's elements. Returns the undo. */
export function drawMarks(root: Node, marks: Mark[]) {
  const drawn = marks.flatMap(({ color, ...span }) => {
    const name = `mark-${color}`
    const highlight = CSS.highlights.get(name) ?? new Highlight()
    CSS.highlights.set(name, highlight)
    return rangesOf(root, span).map((range) => {
      highlight.add(range)
      return () => highlight.delete(range)
    })
  })
  return () => drawn.forEach((undo) => undo())
}
