import {BackupError, BACKUP_FORMAT, BACKUP_FORMAT_VERSION, readBackup, withNewIds} from '@/domain/backup'
import {now} from '@/domain/ids'
import {OWNED_KINDS} from '@/domain/types'

async function toBase64(blob) {
	const bytes = new Uint8Array(await blob.arrayBuffer())
	let binary = ''
	for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
	return btoa(binary)
}

function fromBase64(data, mime) {
	const binary = atob(data)
	const bytes = new Uint8Array(binary.length)
	for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
	return new Blob([bytes], {type: mime})
}

/** Everything the given campaigns own, as a backup file with images inlined. */
export async function exportCampaigns(db, campaignIds) {
	const campaigns = []
	for (const id of campaignIds) {
		const campaign = await db.campaigns.get(id)
		if (!campaign) continue
		const records = {}
		for (const kind of OWNED_KINDS) records[kind] = await db[kind].listByOwner(id)
		const assets = []
		for (const {blob, ...asset} of await db.assets.listByOwner(id)) {
			assets.push({...asset, data: await toBase64(blob)})
		}
		campaigns.push({campaign, records: records, assets})
	}
	return {format: BACKUP_FORMAT, formatVersion: BACKUP_FORMAT_VERSION, exportedAt: now(), campaigns}
}

/**
 * Adds the campaigns of a backup file. A campaign already on this device is never overwritten: it is imported as a
 * copy with new IDs. Everything is written in one transaction, so a damaged file changes nothing.
 *
 * Returns `campaignIds` (the campaigns as stored, in file order) and `copies` (how many were already on this device).
 */
export async function importBackup(db, json) {
	const backup = readBackup(json)
	const bundles = []
	let copies = 0
	for (const bundle of backup.campaigns) {
		const exists = !!(await db.campaigns.get(bundle.campaign.id))
		if (exists) copies++
		bundles.push(exists ? withNewIds(bundle) : bundle)
	}
	// Decode before the transaction: it may only await storage calls.
	const assets = bundles.map(bundle =>
		bundle.assets.map(({data, ...asset}) => {
			try {
				return {...asset, blob: fromBase64(data, asset.mime)}
			} catch {
				throw new BackupError(`An image of “${bundle.campaign.name}” is damaged.`)
			}
		}),
	)
	await db.transaction(async () => {
		for (const [index, bundle] of bundles.entries()) {
			await db.campaigns.put(bundle.campaign)
			for (const kind of OWNED_KINDS) {
				await db[kind].putMany(bundle.records[kind])
			}
			await db.assets.putMany(assets[index])
		}
	})
	return {campaignIds: bundles.map(bundle => bundle.campaign.id), copies}
}
