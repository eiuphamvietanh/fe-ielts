import type { Page } from '@playwright/test'
import { expect, test } from './fixtures.ts'

/** What is coloured now, such as { yellow: 'rooftop' }. */
const marked = (page: Page) =>
  page.evaluate(() =>
    Object.fromEntries(
      [...CSS.highlights]
        .map(([name, ranges]) => [name.replace('mark-', ''), [...ranges].map(String).join('|')])
        .filter(([, text]) => text),
    ),
  )

test('highlights the passage and the questions in seven colours and keeps them', async ({ page, backend }) => {
  const id = backend.begin('READING', 'PRACTICE')
  await page.goto(`/attempts/${id}`)
  const bar = page.getByRole('toolbar', { name: 'Highlight colour' })
  const firstParagraph = page.getByRole('region', { name: 'Passage' }).locator('p').first()
  const word = { position: { x: 20, y: 12 } }

  await firstParagraph.dblclick(word)
  await expect(bar.getByRole('button')).toHaveCount(7)
  await bar.getByRole('button', { name: 'Highlight yellow' }).click()
  await expect(bar).toBeHidden()
  const text = (await marked(page)).yellow
  expect(text).toMatch(/^\w+$/)

  const prompt = page.getByText(/Most of Halden/)
  await prompt.click({ clickCount: 3 })
  await expect(bar).toBeVisible()
  await page.keyboard.press('5')
  const question = `1|${await prompt.textContent()}` // a triple click takes the number too
  await expect.poll(() => marked(page)).toEqual({ yellow: text, blue: question })

  // Answering adds a "Clear answer" button, which must not move anything.
  await page.getByRole('group', { name: /Most of Halden/ }).getByRole('radio', { name: 'TRUE' }).check()
  await expect(page.getByText('Saved', { exact: true })).toBeVisible()
  await page.reload()
  await expect.poll(() => marked(page)).toEqual({ yellow: text, blue: question })

  // Clicking a highlight changes or removes it.
  await firstParagraph.click(word)
  await bar.getByRole('button', { name: 'Highlight pink' }).click()
  await expect.poll(() => marked(page)).toEqual({ pink: text, blue: question })
  await firstParagraph.click(word)
  await bar.getByRole('button', { name: 'Remove highlight' }).click()
  await expect.poll(() => marked(page)).toEqual({ blue: question })

  await firstParagraph.dblclick(word)
  await expect(bar).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(bar).toBeHidden()
})

test('the colour bar fits a phone, and highlights belong to their passage', async ({ page, backend }) => {
  await page.setViewportSize({ width: 390, height: 780 })
  const id = backend.begin('READING', 'EXAM')
  await page.goto(`/attempts/${id}`)
  const bar = page.getByRole('toolbar', { name: 'Highlight colour' })
  await page.getByRole('region', { name: 'Passage' }).locator('p').first().click({ clickCount: 3 })
  await expect(bar).toBeInViewport({ ratio: 1 })
  await bar.getByRole('button', { name: 'Highlight green' }).click()
  const before = await marked(page)
  expect(before.green.length).toBeGreaterThan(50)
  // With the eraser the bar is at its widest.
  await page.getByRole('region', { name: 'Passage' }).locator('p').first().click({ clickCount: 3 })
  await expect(bar.getByRole('button')).toHaveCount(8)
  await expect(bar).toBeInViewport({ ratio: 1 })
  await page.keyboard.press('Escape')
  const drawer = page.getByRole('button', { name: /of 40 answered/ })
  await drawer.click()
  await page.getByRole('button', { name: 'Passage 2' }).click()
  expect(await marked(page)).toEqual({})
  await drawer.click()
  await page.getByRole('button', { name: 'Passage 1' }).click()
  expect(await marked(page)).toEqual(before)
})
