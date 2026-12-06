import { expect, test } from '@playwright/test'
import { checkerboardPng, createCampaign, createRecord, selectField } from './helpers'

test('places a token on a battle map, drags and hides it, and keeps it after a reload', async ({ page }) => {
  await createCampaign(page, 'Crypt Crawl')
  await createRecord(page, 'Players', 'Character name', 'Ari Thornwood')
  await createRecord(page, 'Tokens', 'Token name', 'Ogre')
  await selectField(page, 'Size').click()
  await page.getByRole('option', { name: 'Large' }).click()
  await expect(page.getByRole('list', { name: 'Tokens' })).toContainText('Large')

  await createRecord(page, 'Maps', 'Map name', 'Lower Crypt')
  const chooser = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: 'Upload map image' }).click()
  await (await chooser).setFiles({ name: 'crypt.png', mimeType: 'image/png', buffer: checkerboardPng(1400, 1050) })
  await expect(page.getByRole('application')).toBeVisible()

  const menu = page.getByLabel('Tokens to place')
  await page.getByRole('button', { name: 'Add token' }).click()
  await menu.getByText('Ogre', { exact: true }).click()
  await expect(menu).toBeHidden()
  // A player without a token gets one, linked to them, when placed.
  await page.getByRole('button', { name: 'Add token' }).click()
  await menu.getByText('Ari Thornwood').click()

  const ogre = page.getByRole('button', { name: 'Ogre', exact: true })
  const ari = page.getByRole('button', { name: 'Ari Thornwood', exact: true })
  await expect(ogre).toHaveCSS('width', '140px')
  const position = (token: typeof ogre) => token.evaluate(e => [parseFloat(e.style.left), parseFloat(e.style.top)])

  // The second token is placed beside the first, not on top of it.
  const start = await position(ogre)
  expect(await position(ari)).not.toEqual(start)
  const box = (await ogre.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + 80, box.y + box.height / 2 + 40, { steps: 5 })
  await page.mouse.move(box.x + box.width / 2 + 160, box.y + box.height / 2 + 100, { steps: 5 })
  await page.mouse.up()
  await expect.poll(() => position(ogre)).not.toEqual(start)
  const dropped = await position(ogre)
  expect(dropped.map(value => value % 70)).toEqual([0, 0])

  await ari.focus()
  const before = await position(ari)
  await page.keyboard.press('ArrowRight')
  await expect.poll(() => position(ari)).toEqual([before[0]! + 70, before[1]])
  await page.getByRole('region', { name: 'Selected token' }).getByRole('button', { name: 'Hide from players' }).click()
  await expect(page.getByRole('button', { name: 'Ari Thornwood, hidden from players' })).toBeVisible()

  await page.reload()
  await expect(page.getByRole('application')).toBeVisible()
  await expect.poll(() => position(page.getByRole('button', { name: 'Ogre', exact: true }))).toEqual(dropped)
  await expect(page.getByRole('button', { name: 'Ari Thornwood, hidden from players' })).toBeVisible()

  // Deleting a token takes it off the map.
  await page.getByRole('navigation').getByRole('link', { name: 'Tokens', exact: true }).click()
  await page.getByRole('link', { name: /Ogre/ }).click()
  await page.getByRole('button', { name: 'Delete token' }).click()
  await expect(page.getByRole('dialog')).toContainText('1 placement')
  await page.getByRole('dialog').getByRole('button', { name: 'Delete token' }).click()
  await page.getByRole('navigation').getByRole('link', { name: 'Maps', exact: true }).click()
  await page.getByRole('link', { name: /Lower Crypt/ }).click()
  await expect(page.getByRole('button', { name: /^Ari Thornwood/ })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Ogre', exact: true })).toHaveCount(0)
})
