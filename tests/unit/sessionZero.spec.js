import {Dexie} from 'dexie'
import {describe, expect, it} from 'vitest'
import {readBackup, withNewIds} from '@/domain/backup'
import {coverProblem, fitWithin, worldMapProblem} from '@/domain/campaigns'
import {newId} from '@/domain/ids'
import {completedSections, SESSION_ZERO_SECTIONS, toggleSection} from '@/domain/sessionZero'
import {appendDocument, countWords, findMatches} from '@/domain/text'
import {openDatabase} from '@/services/db'
import {useCampaignsStore} from '@/stores/campaigns'
import {useSessionsStore} from '@/stores/records'
import {useWorkspaceStore} from '@/stores/workspace'
import {freshApp} from './helpers'

const png = () => new File(['x'], 'cover.png', {type: 'image/png'})

describe('Session Zero rules', () => {
	it('has seven sections, of which only the first is available', () => {
		expect(SESSION_ZERO_SECTIONS).toHaveLength(7)
		expect(SESSION_ZERO_SECTIONS.filter(s => s.available).map(s => s.key)).toEqual(['world'])
	})

	it('toggles sections and drops unknown or repeated keys', () => {
		expect(toggleSection([], 'world')).toEqual(['world'])
		expect(toggleSection(['world'], 'world')).toEqual([])
		expect(completedSections(['journal', 'nope', 'world', 'world'])).toEqual(['world', 'journal'])
		expect(completedSections('world')).toEqual([])
	})

	it('checks cover and world map files, and never scales a cover up', () => {
		expect(coverProblem({type: 'image/png', size: 1})).toBeNull()
		expect(coverProblem({type: 'application/pdf', size: 1})).toMatch('PNG')
		expect(worldMapProblem({type: 'application/pdf', size: 1})).toBeNull()
		expect(worldMapProblem({type: 'image/png', size: 60 * 1024 * 1024})).toMatch('50 MB')
		expect(fitWithin({width: 3200, height: 1600}, 1600)).toEqual({width: 1600, height: 800})
		expect(fitWithin({width: 100, height: 50}, 1600)).toEqual({width: 100, height: 50})
	})

	it('counts words, finds text and appends documents without replacing', () => {
		expect(countWords('Ο δράκος ξυπνά. The dragon wakes.')).toBe(6)
		expect(findMatches('Keep the KEEP (a)', 'keep')).toEqual([
			{from: 0, to: 4},
			{from: 9, to: 13},
		])
		expect(findMatches('Keep the KEEP (a)', '(a)')).toEqual([{from: 14, to: 17}])
		expect(appendDocument('Old\n', '﻿New\r\nline')).toBe('Old\n\nNew\nline')
		expect(appendDocument('', 'New')).toBe('New')
	})
})

describe('Session Zero storage', () => {
	it('marks sections as done', async () => {
		freshApp()
		const campaign = await useCampaignsStore().create({name: 'Emberfall'})
		await useWorkspaceStore().open(campaign.id)
		const sessions = useSessionsStore()
		await sessions.toggleSectionDone(sessions.list[0].id, 'world')
		expect(sessions.list[0].completedSections).toEqual(['world'])
	})

	it('replaces the cover and removes world maps without leaving files behind', async () => {
		const {storage} = freshApp()
		const campaigns = useCampaignsStore()
		const {id} = await campaigns.create({name: 'Emberfall'})
		await campaigns.setCover(id, png())
		await campaigns.setCover(id, png())
		expect(await storage.assets.listByOwner(id)).toHaveLength(1)
		await campaigns.addWorldMaps(id, [png(), png()])
		await campaigns.removeWorldMap(id, campaigns.get(id).worldMapAssetIds[0])
		await campaigns.setCover(id, null)
		expect((await storage.assets.listByOwner(id)).map(a => a.id)).toEqual(campaigns.get(id).worldMapAssetIds)
		await expect(campaigns.addWorldMaps(id, [new File(['x'], 'a.txt', {type: 'text/plain'})])).rejects.toThrow()
	})
})

describe('simultaneous campaign changes', () => {
	it('keeps both an autosaved field and an upload made at the same time', async () => {
		const {storage} = freshApp()
		const campaigns = useCampaignsStore()
		const {id} = await campaigns.create({name: 'Emberfall'})
		await Promise.all([
			campaigns.update(id, {genre: 'Mystery'}),
			campaigns.setCover(id, png()),
			campaigns.addWorldMaps(id, [png()]),
			campaigns.update(id, {tone: 'Grim'}),
		])
		const stored = await storage.campaigns.get(id)
		expect(stored).toMatchObject({genre: 'Mystery', tone: 'Grim'})
		expect(stored.coverAssetId).toBeTruthy()
		expect(stored.worldMapAssetIds).toHaveLength(1)
	})
})

describe('format version 3', () => {
	const oldFile = campaign => ({
		format: 'arcana-backup',
		formatVersion: 2,
		campaigns: [{campaign, records: {sessions: [{id: 's', isZero: true}]}}],
	})

	it('gives older backups empty world fields and refuses wrong types', () => {
		const [bundle] = readBackup(oldFile({id: 'c', name: 'Old', genre: 7, worldMapAssetIds: 'x'})).campaigns
		expect(bundle.campaign).toMatchObject({name: 'Old', genre: '', worldManuscript: '', worldMapAssetIds: []})
		expect(bundle.records.sessions[0].completedSections).toEqual([])
	})

	it('remaps world map files when importing a copy', () => {
		const [bundle] = readBackup(oldFile({id: 'c', name: 'Old', worldMapAssetIds: ['a', 'gone']})).campaigns
		bundle.assets = [{id: 'a', ownerId: 'c', mime: 'image/png', data: ''}]
		const copy = withNewIds(bundle)
		expect(copy.campaign.worldMapAssetIds).toEqual([copy.assets[0].id])
	})

	it('upgrades a version 2 database', async () => {
		const name = `upgrade-${newId()}`
		const old = new Dexie(name)
		old.version(2).stores({campaigns: 'id, name, updatedAt', sessions: 'id, ownerId'})
		await old.table('campaigns').put({id: 'c', name: 'Παλιά', description: 'Kept'})
		await old.table('sessions').put({id: 's', ownerId: 'c', isZero: true, status: 'draft'})
		old.close()

		const db = openDatabase(name)
		expect(await db.campaigns.get('c')).toMatchObject({
			name: 'Παλιά',
			description: 'Kept',
			setting: '',
			worldMapAssetIds: [],
		})
		expect(await db.sessions.get('s')).toMatchObject({status: 'draft', completedSections: []})
		db.close()
	})
})
