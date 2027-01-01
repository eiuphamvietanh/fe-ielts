// Templates hold gaps such as {{14}}, line breaks and Markdown tables. Everything else is plain text.

export type Piece = { text: string } | { gap: number }
export type Block = { type: 'line'; pieces: Piece[] } | { type: 'table'; head: Piece[][]; rows: Piece[][][] }

const GAP = /\{\{\s*(\d+)\s*\}\}/g
const SEPARATOR = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/

export function parsePieces(text: string): Piece[] {
  const pieces: Piece[] = []
  let from = 0
  for (const match of text.matchAll(GAP)) {
    if (match.index > from) pieces.push({ text: text.slice(from, match.index) })
    pieces.push({ gap: Number(match[1]) })
    from = match.index + match[0].length
  }
  if (from < text.length) pieces.push({ text: text.slice(from) })
  return pieces
}

function parseRow(line: string): Piece[][] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/(?<!\\)\|$/, '')
    .split(/(?<!\\)\|/)
    .map((cell) => parsePieces(cell.trim().replaceAll('\\|', '|')))
}

export function parseTemplate(template: string): Block[] {
  const lines = template.replaceAll('\r\n', '\n').split('\n')
  const blocks: Block[] = []
  for (let i = 0; i < lines.length; i++) {
    const isTable = lines[i].includes('|') && lines[i + 1]?.includes('|') && SEPARATOR.test(lines[i + 1])
    if (!isTable) {
      blocks.push({ type: 'line', pieces: parsePieces(lines[i]) })
      continue
    }
    const head = parseRow(lines[i])
    const rows: Piece[][][] = []
    i += 2
    while (i < lines.length && lines[i].includes('|')) rows.push(parseRow(lines[i++]))
    i--
    blocks.push({ type: 'table', head, rows })
  }
  return blocks
}

export function templateGaps(template: string): number[] {
  return [...template.matchAll(GAP)].map((match) => Number(match[1]))
}
