import { expect, test } from '@playwright/test'
import { createCampaign, createRecord, openSection, selectField } from './helpers'

test('connects players to players and NPCs, seen from both ends', async ({ page }) => {
  await createCampaign(page, 'Web of Debts')
  await createRecord(page, 'Players', 'Character name', 'Ari Thornwood')
  await createRecord(page, 'Players', 'Character name', 'Brannoc')

  // NPCs created from the Antagonists and Allies filters take that role.
  await openSection(page, 'NPCs')
  for (const [filter, name] of [
    ['Antagonists', 'Vex the Grey'],
    ['Allies', 'Mother Ysolde'],
  ]) {
    await page.getByRole('radio', { name: filter }).click()
    await page.getByRole('button', { name: 'New NPC' }).first().click()
    await page.getByRole('dialog').getByLabel('NPC name').fill(name)
    await page.getByRole('dialog').getByRole('button', { name: 'Create' }).click()
    await expect(page.getByRole('heading', { name, level: 2 })).toBeVisible()
  }
  await expect(page.getByRole('radio', { name: 'Allies' })).toBeChecked()
  await expect(selectField(page, 'Role')).toContainText('Ally')

  await openSection(page, 'Players')
  await page.getByRole('link', { name: /Ari Thornwood/ }).click()
  for (const [kind, target, label] of [
    ['Player', 'Brannoc', 'Friend'],
    ['NPC', 'Vex the Grey', 'Rival'],
  ]) {
    await page.getByRole('button', { name: `Add ${kind} connection` }).click()
    const dialog = page.getByRole('dialog')
    await selectField(page, kind).click()
    await page.getByRole('option', { name: target }).click()
    await dialog.getByLabel('Relationship (optional)').fill(label!)
    await dialog.getByRole('button', { name: /Save|Connect|Add/ }).click()
    await expect(page.getByRole('region', { name: `${kind} connections` })).toContainText(target!)
  }

  await page.reload()
  await openSection(page, 'NPCs')
  await page.getByRole('link', { name: /Vex the Grey/ }).click()
  await expect(page.getByRole('region', { name: 'Player connections' })).toContainText('Ari Thornwood')
  await expect(page.getByRole('region', { name: 'Player connections' })).toContainText('Rival')
})
