import {computed, ref} from 'vue'
import {defineStore} from 'pinia'
import {BackupError, backupFileName} from '@/domain/backup'
import {coverProblem, worldMapProblem} from '@/domain/campaigns'
import {createCampaign, createOwned} from '@/domain/factories'
import {withPatch} from '@/domain/records'
import {OWNED_KINDS} from '@/domain/types'
import {normalizeName} from '@/domain/validation'
import {exportCampaigns, importBackup as importBackupFile} from '@/services/backup'
import {storage} from '@/services/storage'
import {createAsset} from './images'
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

	let writes = Promise.resolve()

	/**
	 * Changes one campaign, with the files that come and go with it, in one transaction. Changes run one at a time:
	 * each starts from the result of the one before, so an autosave and an upload never overwrite each other.
	 * `plan(campaign)` returns `{patch, added, removed}`: the new values, new assets and asset IDs to delete.
	 */
	function change(id, plan) {
		const result = writes.then(async () => {
			const campaign = records.value.get(id)
			if (!campaign) throw new Error(`No campaign ${id}.`)
			const {patch, added = [], removed = []} = plan(campaign)
			const next = withPatch(campaign, patch)
			const db = storage()
			await db.transaction(async () => {
				if (added.length) await db.assets.putMany(added)
				await db.campaigns.put(next)
				if (removed.length) await db.assets.remove(removed)
			})
			records.value.set(id, next)
			return next
		})
		writes = result.catch(() => {})
		return result
	}

	function update(id, patch) {
		return change(id, () => ({
			patch: patch.name === undefined ? patch : {...patch, name: normalizeName(patch.name)},
		}))
	}

	/** Sets the cover image, or removes it when `file` is null. The replaced image is deleted. */
	async function setCover(id, file) {
		const problem = file && coverProblem(file)
		if (problem) throw new Error(problem)
		const asset = file ? createAsset(id, file) : null
		await change(id, campaign => ({
			patch: {coverAssetId: asset?.id ?? null},
			added: asset ? [asset] : [],
			removed: campaign.coverAssetId ? [campaign.coverAssetId] : [],
		}))
	}

	/** Adds world map files. Nothing is added when one of them can't be used. */
	async function addWorldMaps(id, files) {
		const problem = files.map(worldMapProblem).find(Boolean)
		if (problem) throw new Error(problem)
		const added = files.map(file => createAsset(id, file))
		await change(id, campaign => ({
			patch: {worldMapAssetIds: [...campaign.worldMapAssetIds, ...added.map(asset => asset.id)]},
			added,
		}))
	}

	async function removeWorldMap(id, assetId) {
		await change(id, campaign => ({
			patch: {worldMapAssetIds: campaign.worldMapAssetIds.filter(other => other !== assetId)},
			removed: campaign.worldMapAssetIds.includes(assetId) ? [assetId] : [],
		}))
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

	return {
		records,
		loaded,
		list,
		get,
		load,
		create,
		update,
		setCover,
		addWorldMaps,
		removeWorldMap,
		remove,
		exportBackup,
		importBackup,
	}
})
