import {expect, test} from '@playwright/test'
import {checkerboardPng, createCampaign, openSection, saved, selectField} from './helpers'

test('prepares the world in Session Zero and keeps it after a reload', async ({page}) => {
	await createCampaign(page, 'The Ember Road')
	await page.getByRole('link', {name: 'Continue preparation'}).click()
	await expect(page.getByRole('heading', {name: 'Campaign, World & Tone'})).toBeVisible()
	await expect(page.getByText('0 of 7 sections completed')).toBeVisible()

	await page.getByRole('textbox', {name: 'Campaign description'}).fill('A caravan crosses the burned lands.')
	await page.getByRole('combobox', {name: 'Setting / World'}).fill('Greyhawk')
	await page.getByRole('combobox', {name: 'Tone'}).fill('Grim but hopeful')
	await page.getByRole('textbox', {name: 'Starting Year'}).fill('591 CY')
	await page.getByRole('textbox', {name: 'World manuscript'}).fill('The road remembers every traveler.')
	await page.getByRole('button', {name: 'Import a document'}).click()
	await page.locator('input[type=file][accept^=".md"]').setInputFiles({
		name: 'lore.md',
		mimeType: 'text/markdown',
		buffer: Buffer.from('Ash falls at dusk.'),
	})
	await page.getByRole('button', {name: 'Add to manuscript'}).click()
	await expect(page.getByRole('textbox', {name: 'World manuscript'})).toContainText('Ash falls at dusk.')

	const image = {name: 'ember.png', mimeType: 'image/png', buffer: checkerboardPng(1800, 900)}
	await page.getByLabel('Choose cover', {exact: true}).setInputFiles(image)
	await expect(page.getByRole('img', {name: 'Campaign cover'}).first()).toBeVisible()
	await page.getByLabel('Add world maps', {exact: true}).setInputFiles(image)
	await expect(page.getByRole('list', {name: 'World maps'})).toContainText('ember.png')

	await page.getByRole('button', {name: 'Mark as done'}).click()
	await expect(page.getByText('1 of 7 sections completed')).toBeVisible()
	await saved(page)

	await page.reload()
	await expect(page.getByRole('textbox', {name: 'Campaign description'})).toHaveValue(
		'A caravan crosses the burned lands.',
	)
	await expect(page.getByRole('combobox', {name: 'Setting / World'})).toHaveValue('Greyhawk')
	await expect(page.getByRole('combobox', {name: 'Tone'})).toHaveValue('Grim but hopeful')
	await expect(page.getByRole('textbox', {name: 'Starting Year'})).toHaveValue('591 CY')
	const manuscript = page.getByRole('textbox', {name: 'World manuscript'})
	await expect(manuscript).toContainText('The road remembers every traveler.')
	await expect(manuscript).toContainText('Ash falls at dusk.')
	await expect(page.getByRole('img', {name: 'Campaign cover'}).first()).toBeVisible()
	await expect(page.getByRole('list', {name: 'World maps'})).toContainText('ember.png')
	await expect(page.getByText('1 of 7 sections completed')).toBeVisible()
})

test('changes the Session Zero status from the top of the page', async ({page}) => {
	await createCampaign(page, 'The Salt Choir')
	await page.getByRole('link', {name: 'Continue preparation'}).click()
	await selectField(page, 'Status').click()
	await page.getByRole('option', {name: 'Completed'}).click()
	await page.reload()
	await expect(selectField(page, 'Status')).toContainText('Completed')
	await openSection(page, 'Sessions')
	await expect(page.getByRole('button', {name: 'New session'})).toBeEnabled()
})

test('keeps the campaign sections in the top bar during Session Zero', async ({page}) => {
	await createCampaign(page, 'The Glass Orchard')
	await page.getByRole('link', {name: 'Continue preparation'}).click()
	const sections = page.getByRole('navigation', {name: 'Campaign sections'})
	await expect(sections.getByRole('link', {name: 'Sessions', exact: true})).toHaveAttribute('aria-current', 'page')
	await openSection(page, 'NPCs')
	await expect(page).toHaveURL(/\/npcs$/)
	await expect(sections.getByRole('link', {name: 'NPCs', exact: true})).toHaveAttribute('aria-current', 'page')
	await expect(page.getByRole('heading', {name: 'Campaign, World & Tone'})).toHaveCount(0)
})
