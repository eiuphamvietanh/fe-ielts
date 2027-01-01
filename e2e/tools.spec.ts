import type { Page } from '@playwright/test'
import { expect, test } from './fixtures.ts'

const paragraph = (page: Page) => page.getByRole('region', { name: 'Passage' }).locator('p').first()
/** Selects a word in the first paragraph by double-clicking it. */
async function selectWord(page: Page, word: string) {
  const point = await paragraph(page).evaluate((p, text) => {
    const range = document.createRange()
    const at = p.firstChild!.textContent!.indexOf(text)
    range.setStart(p.firstChild!, at)
    range.setEnd(p.firstChild!, at + text.length)
    const box = range.getBoundingClientRect()
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  }, word)
  await page.mouse.dblclick(point.x, point.y)
  return point
}

test('adds a note to selected text, and keeps it after a refresh', async ({ page, backend }) => {
  await page.goto(`/attempts/${backend.begin('READING', 'EXAM')}`)
  const point = await selectWord(page, 'apiary')
  await page.getByRole('button', { name: 'Add note' }).click()
  await page.getByLabel('Note').fill('1 place for bees') // the 1 must not choose a colour
  await page.getByRole('button', { name: 'Save note' }).click()
  await page.reload()
  await expect(paragraph(page)).toBeVisible()
  await page.mouse.click(point.x, point.y)
  await expect(page.getByText('1 place for bees')).toBeVisible()
  await page.getByRole('button', { name: 'Highlight blue' }).click()
  await page.mouse.click(point.x, point.y)
  await expect(page.getByText('1 place for bees')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Edit note' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Add to vocabulary' })).toBeHidden() // closed in exams
})

test('saves a word to the vocabulary with its sentence', async ({ page, backend }) => {
  const id = backend.begin('READING', 'PRACTICE')
  await page.goto(`/attempts/${id}`)
  await selectWord(page, 'hives')
  await page.getByRole('button', { name: 'Add to vocabulary' }).click()
  await expect(page.getByText('The meaning of hive', { exact: true })).toBeVisible()
  await page.waitForTimeout(400) // the panel must stay open after the selection settles
  await page.getByRole('button', { name: 'Save hive' }).click()
  await expect(page.getByText('Saved', { exact: true })).toBeVisible()
  expect(backend.vocabulary.mine[0]).toMatchObject({
    word: { id: 1 },
    context: expect.stringMatching(/^Today the city has more than two hundred hives.*\.$/),
    sectionId: backend.attempt(id).sections[0].id,
  })
  await page.keyboard.press('Escape')
  await selectWord(page, 'rooftop')
  await page.getByRole('button', { name: 'Add to vocabulary' }).click()
  await expect(page.getByText(/“rooftop” is not in the dictionary yet/)).toBeVisible()
})

test('changes text size and colours, and keeps them', async ({ page, backend }) => {
  await page.goto(`/attempts/${backend.begin('READING', 'PRACTICE')}`)
  const style = () =>
    paragraph(page).evaluate((p) => {
      const { fontSize, lineHeight, color } = getComputedStyle(p)
      return [fontSize, (parseFloat(lineHeight) / parseFloat(fontSize)).toFixed(1), color]
    })
  expect(await style()).toEqual(['16px', '1.6', 'rgb(0, 0, 0)'])
  await page.getByRole('button', { name: 'Display settings' }).click()
  await page.getByRole('radio', { name: 'Extra large' }).check()
  await page.getByRole('radio', { name: 'Yellow on black' }).check()
  await page.getByRole('button', { name: 'Done' }).click()
  await page.reload()
  await expect(paragraph(page)).toBeVisible()
  expect(await style()).toEqual(['22px', '1.6', 'rgb(255, 255, 0)'])
})

test('drags a heading to a question, and refuses another group', async ({ page, backend }) => {
  await page.setViewportSize({ width: 1280, height: 2400 }) // everything in view, so nothing scrolls during a drag
  const id = backend.begin('READING', 'PRACTICE')
  await page.goto(`/attempts/${id}`)
  await page.getByRole('button', { name: 'Question 14, not answered' }).click()
  const headings = page.getByRole('region', { name: 'Questions 14-17' })
  await headings.locator('[draggable=true]', { hasText: /^vi$/ }).dragTo(headings.getByLabel(/^Question 14/))
  await expect(headings.getByLabel(/^Question 14/)).toHaveValue('vi')
  await expect.poll(() => backend.answers(id)).toEqual({ 14: 'vi' })
  await headings.locator('[draggable=true]', { hasText: /^ii$/ }).dragTo(page.getByLabel('Question 21', { exact: true }))
  await expect(page.getByLabel('Question 21', { exact: true })).toHaveValue('')
})

test('Tab moves from blank to blank', async ({ page, backend }) => {
  await page.goto(`/attempts/${backend.begin('LISTENING', 'PRACTICE')}`)
  await page.getByLabel('Question 1', { exact: true }).focus()
  for (const number of [2, 3, 4]) {
    await page.keyboard.press('Tab')
    await expect(page.getByLabel(`Question ${number}`, { exact: true })).toBeFocused()
  }
})

test('practice player: pause, move, go back and change speed', async ({ page, backend }) => {
  await page.goto(`/attempts/${backend.begin('LISTENING', 'PRACTICE')}`)
  const audio = page.locator('audio')
  const read = <K extends 'currentTime' | 'paused' | 'playbackRate'>(key: K) =>
    audio.evaluate((a: HTMLAudioElement, k) => a[k], key)
  await page.getByLabel('Speed').selectOption('1.5')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect.poll(() => read('currentTime')).toBeGreaterThan(0.3)
  expect(await read('playbackRate')).toBe(1.5)
  await page.getByRole('button', { name: 'Pause' }).click()
  await expect.poll(() => read('paused')).toBe(true)
  await page.getByLabel('Position').fill('40')
  await page.getByRole('button', { name: 'Back 10 seconds' }).click()
  await page.getByRole('button', { name: 'Back 5 seconds' }).click()
  expect(await read('currentTime')).toBe(25)
  await page.getByRole('button', { name: 'Part 2' }).click()
  await expect.poll(() => read('playbackRate')).toBe(1.5)
})

test('a map is beside its questions on desktop, and opens on a tap on phones', async ({ page, backend }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto(`/attempts/${backend.begin('LISTENING', 'PRACTICE')}`)
  await page.getByRole('button', { name: 'Question 11, not answered' }).click()
  const map = page.getByRole('button', { name: /Enlarge image/ })
  const question = page.getByLabel(/^Question 11: /)
  const [mapBox, questionBox] = [(await map.boundingBox())!, (await question.boundingBox())!]
  expect(questionBox.x).toBeGreaterThan(mapBox.x + mapBox.width)
  await page.setViewportSize({ width: 390, height: 780 })
  const small = (await map.boundingBox())!
  expect(small.x + small.width).toBeLessThanOrEqual(390)
  await map.click()
  await expect(page.getByRole('dialog')).toBeVisible()
})

test('phone menu holds the exam actions', async ({ page, backend }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await page.goto(`/attempts/${backend.begin('READING', 'EXAM')}`)
  await page.getByRole('button', { name: 'Display settings' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Quit exam' }).click()
  await expect(page.getByRole('dialog', { name: 'Quit this exam?' })).toBeVisible()
})
