export const HIGHLIGHT_COLORS = ['yellow', 'orange', 'pink', 'purple', 'blue', 'green', 'grey'] as const
export type HighlightColor = (typeof HIGHLIGHT_COLORS)[number]

/** Characters `start` to `end` of the text in one passage or one set of questions. */
export type Span = { start: number; end: number }
export type Mark = Span & { color: HighlightColor; note?: string }

export const NOTE_LENGTH = 300

/** Colours a span, replacing what was there. A null colour removes the highlight. */
export function paint(marks: Mark[], { start, end }: Span, color: HighlightColor | null, note?: string): Mark[] {
  const next: Mark[] = marks.flatMap((m) => {
    const before = { ...m, end: Math.min(m.end, start) }
    const after = { ...m, start: Math.max(m.start, end) }
    if (before.start < before.end) delete after.note // a note stays in one place when its text is split
    return [before, after]
  })
  if (color) next.push({ start, end, color, ...(note && { note }) })
  const merged: Mark[] = []
  for (const mark of next.filter((m) => m.start < m.end).sort((a, b) => a.start - b.start)) {
    const last = merged.at(-1)
    if (last && last.end === mark.start && last.color === mark.color && !last.note && !mark.note) last.end = mark.end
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

export const textOf = (root: Node, span: Span) => rangesOf(root, span).map(String).join(' ').replace(/\s+/g, ' ')

/** The sentence a span starts in. */
export function sentenceOf(root: Node, span: Span) {
  const nodes = textNodes(root)
  const at = nodes.findIndex(({ end }) => end > span.start)
  if (at < 0) return ''
  // A <mark> cuts a paragraph into several text nodes, so join the ones around it.
  const block = ({ node }: { node: Text }) => node.parentElement?.closest('mark')?.parentElement ?? node.parentElement
  let [first, last] = [at, at]
  while (first > 0 && block(nodes[first - 1]) === block(nodes[at])) first--
  while (last < nodes.length - 1 && block(nodes[last + 1]) === block(nodes[at])) last++
  const text = nodes.slice(first, last + 1).map(({ node }) => node.data).join('')
  let from = nodes[first].start
  for (const sentence of text.split(/(?<=[.!?]["”’)]?)\s/)) {
    if (span.start < from + sentence.length + 1) return sentence.trim()
    from += sentence.length + 1
  }
  return text.trim()
}

/** False in old browsers, where the test works without highlighting. */
export const canHighlight = () => typeof Highlight !== 'undefined' && typeof CSS !== 'undefined' && 'highlights' in CSS

/** Shows the marks without changing the page's elements. Returns the undo. */
export function drawMarks(root: Node, marks: Mark[]) {
  const undo = marks.flatMap((m) => [draw(root, m, m.color), ...(m.note ? [draw(root, m, 'note')] : [])])
  return () => undo.forEach((u) => u())
}

/** Styles a span as `::highlight(mark-<name>)`. */
export function draw(root: Node, span: Span, name: string) {
  const highlight = CSS.highlights.get(`mark-${name}`) ?? new Highlight()
  CSS.highlights.set(`mark-${name}`, highlight)
  const ranges = rangesOf(root, span)
  ranges.forEach((range) => highlight.add(range))
  return () => ranges.forEach((range) => highlight.delete(range))
}
