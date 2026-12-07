import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { createCampaign, createRecord, saved } from './helpers'

test('exports a campaign, restores it after deletion, and adds a copy when it already exists', async ({ page }) => {
  await createCampaign(page, 'Ζωντανή Ιστορία')
  await createRecord(page, 'NPCs', 'NPC name', 'Vex the Grey')
  await page.getByLabel('Summary').fill('Harbor master, secretly a cultist')
  await saved(page)
  await page.getByRole('link', { name: 'Arcana, all campaigns' }).click()

  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'More actions for Ζωντανή Ιστορία' }).click()
  await page.getByRole('listitem').filter({ hasText: 'Export backup' }).click()
  const file = await (await download).path()
  const backup = JSON.parse(await readFile(file, 'utf8'))
  expect(backup).toMatchObject({ format: 'arcana-backup', formatVersion: 2 })
  expect(backup.campaigns[0].records.npcs[0].name).toBe('Vex the Grey')

  await page.getByRole('button', { name: 'More actions for Ζωντανή Ιστορία' }).click()
  await page.getByRole('listitem').filter({ hasText: 'Delete' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete campaign' }).click()
  await expect(page.getByText('Start your first campaign')).toBeVisible()

  let chooser = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: 'Import Campaign' }).click()
  await (await chooser).setFiles(file)
  await expect(page.getByText('Imported “Ζωντανή Ιστορία”.')).toBeVisible()

  await page.getByRole('link', { name: 'Ζωντανή Ιστορία' }).click()
  await page.getByRole('navigation').getByRole('link', { name: 'NPCs', exact: true }).click()
  await page.getByRole('link', { name: /Vex the Grey/ }).click()
  await expect(page.getByLabel('Summary')).toHaveValue('Harbor master, secretly a cultist')

  await page.getByRole('link', { name: 'Arcana, all campaigns' }).click()
  chooser = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: 'Import Campaign' }).click()
  await (await chooser).setFiles(file)
  await expect(page.getByText('already here, so a copy was added')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ζωντανή Ιστορία' })).toHaveCount(2)
})

test('refuses a file that is not a backup', async ({ page }) => {
  await page.goto('/')
  const chooser = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: 'Import Campaign' }).click()
  await (await chooser).setFiles({ name: 'notes.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') })
  await expect(page.getByText('This file is not an Arcana backup.')).toBeVisible()
})
