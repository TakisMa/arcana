import {openDatabase} from './db'
import {plain} from './plain'

function repository(table) {
	return {
		get: id => table.get(id),
		list: () => table.toArray(),
		put: async record => {
			await table.put(plain(record))
		},
		putMany: async records => {
			await table.bulkPut(records.map(record => plain(record)))
		},
		remove: ids => table.bulkDelete(ids),
	}
}

function ownedRepository(table) {
	return {
		...repository(table),
		listByOwner: ownerId => table.where('ownerId').equals(ownerId).toArray(),
		removeByOwner: async ownerId => {
			await table.where('ownerId').equals(ownerId).delete()
		},
	}
}

export function createDexieStorage(db = openDatabase()) {
	return {
		db,
		campaigns: repository(db.campaigns),
		sessions: ownedRepository(db.sessions),
		players: ownedRepository(db.players),
		npcs: ownedRepository(db.npcs),
		organizations: ownedRepository(db.organizations),
		locations: ownedRepository(db.locations),
		links: ownedRepository(db.links),
		tokens: ownedRepository(db.tokens),
		maps: ownedRepository(db.maps),
		assets: ownedRepository(db.assets),
		transaction: work => db.transaction('rw', db.tables, work),
		clear: () =>
			db.transaction('rw', db.tables, () => Promise.all(db.tables.map(table => table.clear())).then(() => {})),
	}
}
