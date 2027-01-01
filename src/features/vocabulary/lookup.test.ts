import { mockApi } from '../../test/render'
import { isWord, lookupForms, lookUp } from './lookup'

it('tries the selected text first, then its basic forms', () => {
  expect(lookupForms('Hives')).toEqual(['hives', 'hiv', 'hive'])
  expect(lookupForms('“studied,”')).toEqual(['studied', 'study', 'studi', 'studie'])
  expect(lookupForms('rooftop   apiary')).toEqual(['rooftop apiary'])
})

it('keeps exact words only, not every word that starts the same', async () => {
  const word = (id: number, text: string) => ({ word: { id, word: text }, myWordId: null })
  const { calls } = mockApi({
    'GET /api/vocabulary/words': ({ path }) => ({
      body: { items: path.includes('search=hive&') ? [word(1, 'Hive'), word(2, 'hive mind')] : [] },
    }),
  })
  expect((await lookUp('hives')).map((w) => w.word.id)).toEqual([1])
  expect(calls).toHaveLength(3)
})

it('refuses whole sentences', () => {
  expect(isWord('take into account')).toBe(true)
  expect(isWord('Most of them are on public buildings')).toBe(false)
})
