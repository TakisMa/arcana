import {Dexie} from 'dexie'
import {withCampaignDefaults} from '@/domain/campaigns'
import {legacySessionFields} from '@/domain/sessions'

export const DATABASE_NAME = 'arcana'

/**
 * The schema history. Never edit a published version: add `version(n + 1)` with the new indexes and an `upgrade()`
 * that converts existing rows, plus a unit test that upgrades data written by version n.
 */
export function openDatabase(name = DATABASE_NAME) {
	const db = new Dexie(name)
	db.version(1).stores({
		campaigns: 'id, name, updatedAt',
		sessions: 'id, ownerId',
		players: 'id, ownerId',
		npcs: 'id, ownerId, role',
		organizations: 'id, ownerId',
		locations: 'id, ownerId, parentId',
		links: 'id, ownerId, from.id, to.id',
		tokens: 'id, ownerId',
		maps: 'id, ownerId',
		assets: 'id, ownerId',
	})
	// Version 2: sessions gained a status and Session Zero. No index changes.
	db.version(2).upgrade(tx =>
		tx
			.table('sessions')
			.toCollection()
			.modify(session => {
				Object.assign(session, legacySessionFields(session))
			}),
	)
	// Version 3: campaigns gained world, theme and tone fields; sessions gained completed sections. No index changes.
	db.version(3).upgrade(async tx => {
		await tx
			.table('campaigns')
			.toCollection()
			.modify(campaign => {
				Object.assign(campaign, withCampaignDefaults(campaign))
			})
		await tx
			.table('sessions')
			.toCollection()
			.modify(session => {
				session.completedSections ??= []
			})
	})
	return db
}
