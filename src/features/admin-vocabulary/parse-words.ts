export const MAX_ROWS = 500

/** One row as written. Its values are not checked here, because the server reports them by row. */
export type ImportRow = Record<string, unknown> & { meanings?: Record<string, unknown>[] | null }

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** Accepts a list of words, or an object with a "words" list. Checks only what the server could not answer by row. */
export function parseWords(source: string): { rows: ImportRow[]; errors: string[] } {
  const fail = (...errors: string[]) => ({ rows: [], errors })
  let json: unknown
  try {
    json = JSON.parse(source)
  } catch (error) {
    return fail(`This is not valid JSON. ${(error as Error).message}`)
  }
  const list = isObject(json) ? json.words : json
  if (!Array.isArray(list)) return fail('Expected a list of words: [{ "word": … }, …]')
  if (list.length === 0) return fail('The list is empty.')
  if (list.length > MAX_ROWS) return fail(`There are ${list.length} words. You can import up to ${MAX_ROWS} at a time.`)
  const errors = list.flatMap((row: unknown, i) => {
    if (!isObject(row)) return [`Row ${i + 1}: must be an object in { }`]
    const { meanings } = row
    if (meanings != null && !(Array.isArray(meanings) && meanings.every(isObject))) {
      return [`Row ${i + 1}: "meanings" must be a list of objects`]
    }
    return []
  })
  return errors.length > 0 ? fail(...errors) : { rows: list as ImportRow[], errors }
}
