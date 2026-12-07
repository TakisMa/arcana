import { expect, test } from '@playwright/test'
import { createCampaign, createRecord, saved, selectField } from './helpers'

test('plans a session with all its fields and keeps it after a reload', async ({ page }) => {
  await createCampaign(page, 'The Glass Tower')
  const newSession = page.getByRole('button', { name: 'New session' })
  await expect(newSession).toBeDisabled()
  await expect(page.getByRole('alert')).toContainText('Complete Session Zero')
  await page.getByRole('link', { name: 'Continue preparation' }).click()
  await expect(page.getByRole('heading', { name: 'Session 0' })).toBeVisible()
  await selectField(page, 'Status').click()
  await page.getByRole('option', { name: 'Completed' }).click()
  await saved(page)
  await page.getByRole('link', { name: 'Back to sessions' }).click()
  await newSession.click()
  await expect(page.getByRole('heading', { name: 'Session 1' })).toBeVisible()

  await page.getByLabel('Title').fill('Arrival at Saltmere')
  await page.getByLabel('Played on').fill('2026-03-14')
  const texts = {
    Description: 'The party reaches the port.',
    Plot: 'The harbor master hides a secret.',
    Summary: 'Nobody trusted the harbor master.',
    'General notes': 'Ask about the missing ship.',
  }
  for (const [label, text] of Object.entries(texts)) {
    await page.getByRole('textbox', { name: label, exact: true }).fill(text)
  }
  await saved(page)

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Session 1' })).toBeVisible()
  await expect(page.getByLabel('Title')).toHaveValue('Arrival at Saltmere')
  await expect(page.getByLabel('Played on')).toHaveValue('2026-03-14')
  for (const [label, text] of Object.entries(texts)) {
    await expect(page.getByRole('textbox', { name: label, exact: true })).toHaveText(text)
  }
  await page.getByRole('link', { name: 'Back to sessions' }).click()
  const list = page.getByRole('list', { name: 'Sessions' })
  await expect(list).toContainText('Arrival at Saltmere')
  await page.getByRole('textbox', { name: 'Find session by title or number' }).fill('saltmere')
  await expect(page.getByText('1 / 2 sessions')).toBeVisible()
  await expect(list).not.toContainText('Session Zero')
})

test('deletes a campaign with everything in it after confirmation', async ({ page }) => {
  await createCampaign(page, 'Doomed Campaign')
  await createRecord(page, 'NPCs', 'NPC name', 'Short-lived Villain')
  await page.getByRole('link', { name: 'Arcana, all campaigns' }).click()

  await page.getByRole('button', { name: 'More actions for Doomed Campaign' }).click()
  await page.getByRole('listitem').filter({ hasText: 'Delete' }).click()
  await expect(page.getByRole('dialog')).toContainText('can’t be undone')
  await page.getByRole('dialog').getByRole('button', { name: 'Delete campaign' }).click()

  await expect(page.getByText('Start your first campaign')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Start your first campaign')).toBeVisible()
})
