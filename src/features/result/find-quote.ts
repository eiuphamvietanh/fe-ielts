/** Where a quote is in a text, ignoring differences in spaces and line breaks, as the backend's check does. */
export function findQuote(text: string, quote: string | null): [start: number, end: number] | null {
  const words = quote?.trim().split(/\s+/).filter(Boolean) ?? []
  if (words.length === 0) return null
  const pattern = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+')
  const match = new RegExp(pattern).exec(text)
  return match && [match.index, match.index + match[0].length]
}
