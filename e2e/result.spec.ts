import { expect, test } from './fixtures.ts'

test('submits a practice test and reviews it with the evidence', async ({ page, backend }) => {
  const id = backend.begin('LISTENING', 'PRACTICE')
  await page.goto(`/attempts/${id}`)
  await page.getByLabel('Question 1', { exact: true }).fill('Whitlock')
  await page.getByLabel('Question 4', { exact: true }).fill('green')
  await page.getByRole('button', { name: 'Submit' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('38 questions are still blank')
  await dialog.getByRole('button', { name: 'Submit' }).click()

  await expect(page).toHaveURL(`/attempts/${id}/result`)
  await expect(page.getByText('1/40')).toBeVisible()
  await page.getByRole('radio', { name: 'Wrong only' }).check()
  await expect(page.getByRole('listitem', { name: 'Question 1', exact: true })).toBeHidden()

  await page.getByRole('button', { name: 'Show in transcript for question 4' }).click()
  await expect(page.locator('mark')).toHaveText('we have a grey one')
  await page.getByRole('button', { name: /Play the answer to question 4/ }).click()
  const audio = page.getByLabel('Recording for part 1', { exact: true })
  const time = () => audio.evaluate((a: HTMLAudioElement) => (a.paused ? a.currentTime : -1))
  await expect.poll(time, { timeout: 8000 }).toBeGreaterThanOrEqual(33)
  expect(await time()).toBeLessThan(34)

  // While it plays, the transcript follows, until that is switched off.
  await page.getByLabel('Position').fill('30')
  await page.getByRole('button', { name: 'Show in transcript for question 5' }).click()
  await expect(page.locator('mark')).not.toHaveText('we have a grey one')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.locator('mark')).toHaveText('we have a grey one')
  await page.getByRole('checkbox', { name: /as it is spoken/ }).uncheck()
  await expect(page.locator('mark')).not.toHaveText('we have a grey one')

  await page.goto('/history')
  await expect(page.getByText('Band 5.5 (practice)')).toBeVisible()
})
