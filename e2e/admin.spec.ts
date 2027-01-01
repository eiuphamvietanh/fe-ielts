import { readFileSync } from 'node:fs'
import { expect, test } from './fixtures.ts'

test('pastes a sample, previews it, fixes a problem, publishes and archives', async ({ page, backend }) => {
  backend.admin = true
  await page.goto('/')
  await page.getByRole('button', { name: 'Menu' }).click()
  await page.getByRole('link', { name: 'Manage tests' }).click()
  await page.getByRole('link', { name: 'New test' }).click()

  const sample = JSON.parse(readFileSync('samples/reading.json', 'utf8'))
  sample.title = 'Pasted test'
  sample.sections[1].groups[0].questions[0].explanation = null
  await page.getByRole('button', { name: 'Paste JSON' }).click()
  await page.getByLabel('Test JSON').fill('{"title": "x", "skill": "COOKING"}')
  await page.getByRole('button', { name: 'Load into the form' }).click()
  await expect(page.getByText(/"COOKING" is not valid/)).toBeVisible()
  await page.getByLabel('Test JSON').fill(JSON.stringify(sample))
  await page.getByRole('button', { name: 'Load into the form' }).click()
  await page.getByRole('button', { name: 'Save draft' }).click()
  await expect(page).toHaveURL('/admin/tests/3')

  await page.getByRole('button', { name: 'Preview' }).click()
  await expect(page.getByRole('heading', { name: 'Preview: Pasted test' })).toBeVisible()
  await page.getByRole('button', { name: 'Question 21, not answered' }).click()
  await page.getByLabel('Question 21', { exact: true }).selectOption('A')
  await page.getByRole('link', { name: 'Back to the test' }).click()

  await page.getByRole('button', { name: 'Publish' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Publish' }).click()
  await page.getByRole('button', { name: 'Question 14: explanation is missing' }).click()
  const question = page.locator('#edit-1-0-0')
  await question.getByLabel('Explanation').fill('Names are arbitrary labels.')
  await page.getByRole('button', { name: 'Publish' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Save and publish' }).click()
  await expect(page.getByText(/^Published/)).toBeVisible()
  expect(backend.tests[2].sections).toHaveLength(3)

  await page.getByRole('button', { name: 'Archive' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Archive' }).click()
  await expect(page.getByText(/^Archived/)).toBeVisible()
})
