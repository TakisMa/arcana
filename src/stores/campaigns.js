import {computed, ref} from 'vue'
import {defineStore} from 'pinia'
import {BackupError, backupFileName} from '@/domain/backup'
import {createCampaign, createOwned} from '@/domain/factories'
import {withPatch} from '@/domain/records'
import {OWNED_KINDS} from '@/domain/types'
import {normalizeName} from '@/domain/validation'
import {exportCampaigns, importBackup as importBackupFile} from '@/services/backup'
import {storage} from '@/services/storage'
import {useWorkspaceStore} from './workspace'

export const useCampaignsStore = defineStore('campaigns', () => {
	const records = ref(new Map())
	const loaded = ref(false)

	/** Most recently changed first. */
	const list = computed(() => [...records.value.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)))

	function get(id) {
		return id ? records.value.get(id) : undefined
	}

	async function load() {
		const rows = await storage().campaigns.list()
		records.value = new Map(rows.map(row => [row.id, row]))
		loaded.value = true
	}

	/** A new campaign starts with its Session Zero. */
	async function create(input) {
		const campaign = createCampaign({...input, name: normalizeName(input.name)})
		const db = storage()
		const sessionZero = createOwned('sessions', campaign.id, {isZero: true})
		await db.transaction(async () => {
			await db.campaigns.put(campaign)
			await db.sessions.put(sessionZero)
		})
		records.value.set(campaign.id, campaign)
		return campaign
	}

	async function update(id, patch) {
		const campaign = records.value.get(id)
		if (!campaign) throw new Error(`No campaign ${id}.`)
		const next = withPatch(campaign, patch.name === undefined ? patch : {...patch, name: normalizeName(patch.name)})
		await storage().campaigns.put(next)
		records.value.set(id, next)
		return next
	}

	/** Deletes the campaign with everything it owns, in one transaction. */
	async function remove(id) {
		const db = storage()
		await db.transaction(async () => {
			await db.campaigns.remove([id])
			await Promise.all([...OWNED_KINDS.map(kind => db[kind].removeByOwner(id)), db.assets.removeByOwner(id)])
		})
		records.value.delete(id)
		const workspace = useWorkspaceStore()
		if (workspace.ownerId === id) workspace.close()
	}

	/** A backup file of the given campaigns (all of them when none are given), ready to download. */
	async function exportBackup(ids = list.value.map(c => c.id)) {
		const backup = await exportCampaigns(storage(), ids)
		const blob = new Blob([JSON.stringify(backup, null, 2)], {type: 'application/json'})
		return {
			blob,
			name: backupFileName(
				backup.campaigns.map(bundle => bundle.campaign),
				new Date(),
			),
		}
	}

	/** Adds the campaigns in a backup file. Campaigns already here are kept, and the file's copies added beside them. */
	async function importBackup(file) {
		let json
		try {
			json = JSON.parse(await file.text())
		} catch {
			throw new BackupError('This file is not an Arcana backup.')
		}
		const result = await importBackupFile(storage(), json)
		await load()
		return result
	}

	return {records, loaded, list, get, load, create, update, remove, exportBackup, importBackup}
})
