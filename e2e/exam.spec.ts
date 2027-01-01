import { expect, test } from './fixtures.ts'

test('runs an exam to the end: refresh, last answer, automatic submission', async ({ page, backend }) => {
  // The device clock is three hours fast.
  await page.clock.install({ time: new Date(Date.now() + 3 * 3600_000) })
  await page.goto('/practice/reading')
  await page.getByRole('button', { name: 'Take Sample Reading Test as an exam' }).click()
  await expect(page.getByRole('dialog')).toContainText('60 minutes')
  await page.getByRole('button', { name: 'Start the exam' }).click()
  await expect(page.getByRole('timer')).toHaveText(/^(60:00|59:5\d)$/)
  await page.getByLabel('Question 5', { exact: true }).fill('wind')
  await page.clock.runFor(1500)
  await expect.poll(() => backend.answers(100)).toEqual({ 5: 'wind' })

  // 59 minutes and 50 seconds later
  backend.skewMs += 59 * 60_000 + 50_000
  await page.reload()
  await expect(page.getByLabel('Question 5', { exact: true })).toHaveValue('wind')
  await expect(page.getByRole('timer')).toHaveText(/^0:\d+$/)
  await expect(page.getByText('Less than 5 minutes left')).toBeVisible()

  await page.getByLabel('Question 7', { exact: true }).fill('shallow dish')
  backend.skewMs += 11_000
  await page.clock.runFor(11_000)
  await expect(page).toHaveURL('/attempts/100/result')
  expect(backend.answers(100)).toEqual({ 5: 'wind', 7: 'shallow dish' })
  await expect(page.getByText('2/40')).toBeVisible()
  await expect(page.getByText('Estimated band (exam)')).toBeVisible()
})

test('plays the recording once and continues after a refresh', async ({ page, backend }) => {
  backend.audioSeconds = 4
  const id = backend.begin('LISTENING', 'EXAM')
  await page.goto(`/attempts/${id}`)
  await page.getByRole('button', { name: 'Start the recording' }).click()
  const time = () => page.locator('audio').evaluate((a: HTMLAudioElement) => a.currentTime)
  await expect.poll(time).toBeGreaterThan(1.5)
  await page.locator('audio').evaluate((a: HTMLAudioElement) => a.pause())
  await expect.poll(() => page.locator('audio').evaluate((a: HTMLAudioElement) => a.paused)).toBe(false)

  await page.reload()
  const resume = page.getByRole('button', { name: 'Continue the recording' })
  await expect(resume).toBeVisible()
  await expect.poll(time).toBeGreaterThan(1.4)
  await resume.click()
  await expect(page.getByText('Playing part 2 of 4')).toBeVisible({ timeout: 8000 })
  await expect.poll(time).toBeGreaterThan(0.3)
})

test('offers to resume a running exam, and quits after a confirmation', async ({ page, backend }) => {
  const id = backend.begin('LISTENING', 'EXAM')
  await page.goto('/practice/reading')
  await page.getByRole('button', { name: 'Take Sample Reading Test as an exam' }).click()
  await page.getByRole('button', { name: 'Start the exam' }).click()
  await expect(page.getByText('You already have an exam in progress')).toBeVisible()
  await page.getByRole('link', { name: 'Resume Sample Listening Test' }).click()
  await expect(page).toHaveURL(`/attempts/${id}`)

  await page.getByRole('button', { name: 'Quit exam' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Quit exam' }).click()
  await expect(page.getByText('Quit, no score')).toBeVisible()
})
