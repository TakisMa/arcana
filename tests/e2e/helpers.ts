import { deflateSync } from 'node:zlib'
import { expect, type Page } from '@playwright/test'

/** A made-up campaign, opened on its session selection. */
export async function createCampaign(page: Page, name: string) {
  await page.goto('/')
  await page.getByRole('button', { name: 'New Campaign' }).first().click()
  await page.getByRole('dialog').getByLabel('Campaign name').fill(name)
  await page.getByRole('dialog').getByRole('button', { name: 'Create' }).click()
  await expect(page.getByRole('heading', { name: 'Select your session' })).toBeVisible()
}

export async function openSection(page: Page, name: string) {
  await page.getByRole('navigation').getByRole('link', { name, exact: true }).click()
}

/** Creates a named record from a section's "New …" button and waits for its editor. */
export async function createRecord(page: Page, section: string, nameLabel: string, name: string) {
  await openSection(page, section)
  await page.getByRole('button', { name: /^New / }).first().click()
  await page.getByRole('dialog').getByLabel(nameLabel).fill(name)
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /^Create/ })
    .click()
  await expect(page.getByRole('heading', { name, level: 2 })).toBeVisible()
}

/** Opens a Vuetify select or autocomplete by its label. */
export function selectField(page: Page, label: string) {
  return page
    .locator('.v-input')
    .filter({ has: page.getByRole('combobox', { name: label, exact: true }) })
    .locator('.v-field')
}

/** Waits until the editor has saved what was typed (autosave runs shortly after the last change). */
export async function saved(page: Page) {
  await page.waitForTimeout(500)
  await expect(page.getByRole('status').filter({ hasText: 'Saved' })).toBeVisible()
}

/** A checkerboard PNG of `width` × `height` pixels with 70-pixel squares. */
export function checkerboardPng(width: number, height: number): Buffer {
  const rows = Buffer.alloc((width * 3 + 1) * height)
  for (let y = 0; y < height; y++) {
    const start = y * (width * 3 + 1)
    for (let x = 0; x < width; x++) {
      const dark = (Math.floor(x / 70) + Math.floor(y / 70)) % 2
      rows.set(dark ? [60, 90, 60] : [80, 110, 80], start + 1 + x * 3)
    }
  }
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    return c >>> 0
  })
  const crc = (data: Buffer) => {
    let c = 0xffffffff
    for (const byte of data) c = crcTable[(c ^ byte) & 0xff]! ^ (c >>> 8)
    return (c ^ 0xffffffff) >>> 0
  }
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
    const length = Buffer.alloc(4)
    length.writeUInt32BE(data.length)
    const sum = Buffer.alloc(4)
    sum.writeUInt32BE(crc(body))
    return Buffer.concat([length, body, sum])
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header.set([8, 2, 0, 0, 0], 8)
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(rows)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}
