import { expect, test } from 'vitest'
import { HIGHLIGHT_COLORS, paint, rangesOf, sentenceOf, spanOf, type Mark } from './highlights'

const yellow: Mark = { start: 10, end: 20, color: 'yellow' }

test('offers seven colours', () => expect(new Set(HIGHLIGHT_COLORS).size).toBe(7))

test('a new colour replaces only the part it covers', () => {
  expect(paint([yellow], { start: 13, end: 16 }, 'blue')).toEqual([
    { start: 10, end: 13, color: 'yellow' },
    { start: 13, end: 16, color: 'blue' },
    { start: 16, end: 20, color: 'yellow' },
  ])
})

test('joins neighbours of the same colour', () => {
  expect(paint([yellow], { start: 15, end: 30 }, 'yellow')).toEqual([{ start: 10, end: 30, color: 'yellow' }])
})

test('removes part of a highlight, or all of it', () => {
  expect(paint([yellow], { start: 5, end: 15 }, null)).toEqual([{ start: 15, end: 20, color: 'yellow' }])
  expect(paint([yellow], { start: 10, end: 20 }, null)).toEqual([])
})

function page(html: string) {
  const root = document.createElement('div')
  root.innerHTML = html
  return root
}

test('keeps its place when a button appears earlier in the text', () => {
  const before = page('<p>First one</p><p>Second <b>one</b></p>')
  const range = document.createRange()
  range.setStart(before.querySelectorAll('p')[1].firstChild!, 0)
  range.setEnd(before.querySelector('b')!.firstChild!, 3)
  const span = spanOf(before, range)!
  expect(span).toEqual({ start: 9, end: 19 })

  const after = page('<p>First one</p><button>Clear answer</button><p>Second <b>one</b></p>')
  expect(rangesOf(after, span).map(String)).toEqual(['Second ', 'one'])
})

test('ignores spaces at the ends and empty selections', () => {
  const root = page('<p> bees </p>')
  const range = document.createRange()
  range.selectNodeContents(root)
  expect(spanOf(root, range)).toEqual({ start: 1, end: 5 })
  range.setEnd(root.querySelector('p')!.firstChild!, 1)
  expect(spanOf(root, range)).toBeNull()
})

test('a note stays with its text, once', () => {
  const noted: Mark = { ...yellow, note: 'why?' }
  expect(paint([noted], { start: 13, end: 16 }, 'blue').map((m) => m.note)).toEqual(['why?', undefined, undefined])
  expect(paint([noted], { start: 10, end: 20 }, 'blue', 'why?')).toEqual([{ start: 10, end: 20, color: 'blue', note: 'why?' }])
  expect(paint([noted], { start: 20, end: 25 }, 'yellow')).toHaveLength(2)
})

test('finds the sentence around a word', () => {
  const root = page('<p>Bees fly. City bees make honey! They rest.</p><p>Next.</p>')
  expect(sentenceOf(root, { start: 15, end: 19 })).toBe('City bees make honey!')
  expect(sentenceOf(root, { start: 42, end: 46 })).toBe('Next.')
  const marked = page('<p>Bees fly. City <mark>bees make</mark> honey!</p>')
  expect(sentenceOf(marked, { start: 25, end: 30 })).toBe('City bees make honey!')
})
