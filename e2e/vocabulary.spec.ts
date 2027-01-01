import type { Page } from '@playwright/test'
import { expect, test } from './fixtures.ts'

const noSidewaysScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), page.url()).toBe(true)

test('learns from a deck, reviews by keyboard, and sees the numbers change', async ({ page, backend }) => {
  await page.goto('/vocabulary')
  await expect(page.getByText('Nothing to review now')).toBeVisible()
  await page.getByRole('link', { name: 'Learn new words' }).click()
  await expect(page.getByText('0 of 3 words saved')).toBeVisible()
  await page.getByRole('button', { name: 'Learn new words' }).click()
  await page.getByLabel('How many words?').fill('2')
  await page.getByRole('button', { name: 'Add words' }).click()
  await expect(page.getByText(/2 words added/)).toContainText('You can learn 18 more')
  await page.getByRole('link', { name: 'Start reviewing' }).click()

  await expect(page.getByRole('heading', { name: 'hive' })).toBeVisible()
  await expect(page.getByText('The meaning of hive')).toBeHidden()
  await page.keyboard.press('Space')
  await expect(page.getByText('The meaning of hive')).toBeVisible()
  await page.keyboard.press('1')
  await expect(page.getByRole('heading', { name: 'honey' })).toBeVisible()
  await page.keyboard.press('Space')
  await page.keyboard.press('4')
  await expect(page.getByText('Well done. 2 reviews finished')).toBeVisible()
  expect(backend.vocabulary.reviews.map((r) => r.rating)).toEqual(['AGAIN', 'EASY'])

  backend.skewMs += 61_000
  await page.getByRole('button', { name: 'Check for words' }).click()
  await expect(page.getByRole('heading', { name: 'hive' })).toBeVisible()
  await page.goto('/vocabulary')
  await expect(page.getByText('1 word to review now')).toBeVisible()
  await expect(page.getByText('2 of 3 words saved')).toBeVisible()
})

test('a lost connection keeps the card, and an exam closes vocabulary', async ({ page, backend }) => {
  await page.goto('/vocabulary/search')
  await page.getByLabel('Search for a word').fill('hon')
  await page.getByRole('button', { name: 'Save “honey”' }).click()
  await page.getByLabel(/Your note/).fill('<b>sweet</b>')
  await page.getByRole('button', { name: 'Save word' }).click()
  await expect(page.getByText('Saved', { exact: true })).toBeVisible()
  await page.goto('/vocabulary/review')
  await page.getByRole('button', { name: 'Show answer' }).click()
  await expect(page.getByText('<b>sweet</b>')).toBeVisible()
  backend.offline = true
  await page.getByRole('button', { name: /^Good/ }).click()
  await expect(page.getByText(/Your answer was not saved/)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'honey' })).toBeVisible()
  backend.offline = false
  backend.begin('READING', 'EXAM')
  await page.getByRole('button', { name: /^Good/ }).click()
  await expect(page.getByText('This is not available during your exam')).toBeVisible()
  await expect(page.getByRole('button', { name: /^Good/ })).toBeHidden()
})

test('saves a word from a finished test, with its whole sentence', async ({ page, backend }) => {
  const id = backend.begin('READING', 'PRACTICE')
  backend.attempt(id).status = 'SUBMITTED'
  backend.attempt(id).submittedAt = '2026-01-01T09:00:00Z'
  await page.goto(`/attempts/${id}/result`)
  await page.getByRole('button', { name: /^Show in passage/ }).first().click()
  await expect(page.locator('mark')).toBeVisible()
  const at = await page.getByRole('region', { name: 'Passage' }).evaluate((region) => {
    const walker = document.createTreeWalker(region, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const node = walker.currentNode as Text
      const start = node.data.indexOf('hives')
      if (start < 0) continue
      node.parentElement!.scrollIntoView({ block: 'center' })
      const range = document.createRange()
      range.setStart(node, start)
      range.setEnd(node, start + 5)
      const box = range.getBoundingClientRect()
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
    }
  })
  await page.mouse.dblclick(at!.x, at!.y)
  await expect(page.getByRole('button', { name: 'Highlight yellow' })).toBeHidden()
  await expect(page.getByRole('button', { name: 'Add note' })).toBeHidden()
  await page.getByRole('button', { name: 'Add to vocabulary' }).click()
  await page.getByLabel('Note for your vocabulary (optional)').fill('bees')
  await page.getByRole('button', { name: 'Save hive', exact: true }).click()
  await expect(page.getByText('Saved', { exact: true })).toBeVisible()
  expect(backend.vocabulary.mine[0]).toMatchObject({
    word: { word: 'hive' },
    note: 'bees',
    context: expect.stringMatching(/^[A-Z].*hives.*\.$/),
    sectionId: backend.attempt(id).sections[0].id,
  })
})

test('an admin imports words into a new deck, orders and publishes it', async ({ page, backend }) => {
  backend.admin = true
  await page.goto('/admin/decks')
  await page.getByRole('button', { name: 'New deck' }).click()
  await page.getByLabel('Name').fill('Garden')
  await page.getByRole('button', { name: 'Create deck' }).click()
  await expect(page).toHaveURL('/admin/decks/2')
  await page.getByRole('button', { name: 'Publish' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Publish' }).click()
  await expect(page.getByText('Add at least one word before publishing')).toBeVisible()
  await page.getByRole('button', { name: 'Cancel' }).click()

  await page.getByRole('link', { name: 'Import words into this deck' }).click()
  const row = (word: string, partOfSpeech: string) => ({ word, partOfSpeech, meanings: [{ definition: `a ${word}` }] })
  await page.getByLabel('Choose a JSON file').setInputFiles({
    name: 'words.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify([row('petal', 'NOUN'), row('dig', 'ACTION')])),
  })
  await page.getByRole('button', { name: 'Preview' }).click()
  await page.getByRole('button', { name: 'Import 2 words' }).click()
  await expect(page.getByText(/^Row 2 \(dig\): partOfSpeech/)).toBeVisible()
  await page.getByLabel('Or paste JSON').fill(JSON.stringify([row('petal', 'NOUN'), row('dig', 'VERB')]))
  await page.getByRole('button', { name: 'Preview' }).click()
  await page.getByRole('button', { name: 'Import 2 words' }).click()
  await page.getByRole('link', { name: 'Open the deck' }).click()

  await page.getByLabel('Search the dictionary').fill('pol')
  await page.getByRole('button', { name: 'Add “pollen”' }).click()
  await expect(page.getByText('In the deck', { exact: true })).toBeVisible()
  const position = page.getByLabel('Position of “pollen”')
  await position.fill('1')
  await position.press('Enter')
  await expect(page.getByLabel('Position of “pollen”')).toBeFocused()
  await page.getByRole('link', { name: 'All decks' }).click()
  await page.getByRole('button', { name: 'Stay' }).click()
  await page.getByRole('button', { name: 'Save order' }).click()
  await expect(page.getByRole('button', { name: 'Save order' })).toBeHidden()
  expect(backend.vocabulary.decks[1].wordIds).toEqual([5, 6, 7])
  await page.getByRole('button', { name: 'Publish' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Publish' }).click()
  await expect(page.getByText('Published · students can see it')).toBeVisible()
})

test('every vocabulary page fits a phone', async ({ page, backend }) => {
  backend.admin = true
  await page.setViewportSize({ width: 360, height: 740 })
  const pages = ['', '/decks/1', '/search?q=h', '/words/1', '/mine', '/review'].map((p) => `/vocabulary${p}`)
  backend.vocabulary.respond('POST', new URL('http://x/api/vocabulary/mine'), { wordId: 1, note: 'n', context: 'A hive.' })
  for (const path of [...pages, '/admin/words', '/admin/words/1', '/admin/words/import', '/admin/decks', '/admin/decks/1']) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await page.waitForLoadState('networkidle')
    await noSidewaysScroll(page)
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/v${path.replace(/\W/g, '-')}.png`, fullPage: true })
  }
})
