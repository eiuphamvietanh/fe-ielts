import { expect, test } from './fixtures.ts'

test('logs in with a fresh CSRF token each time, practises and submits', async ({ page, backend }) => {
  backend.loggedIn = false
  await page.goto('/practice/reading')
  await page.getByLabel('Email or username').fill('sam')
  await page.getByLabel('Password').fill('secret123')
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page).toHaveURL('/practice/reading')
  expect(backend.csrf).toBe('token-2')

  // This POST only works with the token that changed at login.
  await page.getByRole('button', { name: 'Practise Sample Reading Test' }).click()
  await page.getByRole('group', { name: /Most of Halden/ }).getByRole('radio', { name: 'TRUE' }).check()
  await page.getByLabel('Question 7', { exact: true }).fill('shallow dish')
  await page.getByRole('checkbox', { name: /Sponsorship/ }).check()
  await page.getByRole('checkbox', { name: /Training/ }).check()
  await expect(page.getByText('Saved', { exact: true })).toBeVisible()
  expect(backend.answers(100)).toEqual({ 1: 'TRUE', 7: 'shallow dish', 11: 'A', 12: 'C' })
})

test('recovers answers after a lost connection and a refresh', async ({ page, backend }) => {
  const id = backend.begin('READING', 'PRACTICE')
  await page.goto(`/attempts/${id}`)
  await page.getByLabel('Question 5', { exact: true }).fill('wind')
  await expect(page.getByText('Saved', { exact: true })).toBeVisible()

  backend.offline = true
  await page.getByLabel('Question 6', { exact: true }).fill('wooden')
  await expect(page.getByText('Not saved, retrying')).toBeVisible()
  expect(backend.answers(id)).toEqual({ 5: 'wind' })

  // The page itself can still load: only the API is down.
  await page.reload()
  await expect(page.getByText(/Cannot reach the server/)).toBeVisible({ timeout: 15_000 })
  backend.offline = false
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByLabel('Question 6', { exact: true })).toHaveValue('wooden')
  await expect.poll(() => backend.answers(id)).toEqual({ 5: 'wind', 6: 'wooden' })
})

test('saves when leaving straight after a change', async ({ page, backend }) => {
  const id = backend.begin('LISTENING', 'PRACTICE')
  await page.goto(`/attempts/${id}`)
  await page.getByLabel('Question 1', { exact: true }).fill('Whitlock')
  await page.getByRole('link', { name: 'Save and leave' }).click()
  await expect.poll(() => backend.answers(id)).toEqual({ 1: 'Whitlock' })
})

test('works by keyboard alone', async ({ page, backend }) => {
  const id = backend.begin('READING', 'PRACTICE')
  await page.goto(`/attempts/${id}`)
  await page.getByRole('button', { name: 'Question 1, not answered' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('group', { name: /Most of Halden/ }).getByRole('radio').first()).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect.poll(() => backend.answers(id)).toEqual({ 1: 'FALSE' })
})

test('fits a phone, with tabs for the passage and the questions', async ({ page, backend }) => {
  await page.setViewportSize({ width: 390, height: 780 })
  const id = backend.begin('READING', 'PRACTICE')
  await page.goto(`/attempts/${id}`)
  await expect(page.getByRole('region', { name: 'Passage' })).toBeVisible()
  await page.getByRole('button', { name: 'Questions', exact: true }).click()
  await expect(page.getByRole('group', { name: /Most of Halden/ })).toBeVisible()
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow).toBeLessThanOrEqual(0)
})
