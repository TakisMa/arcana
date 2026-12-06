import type { EntityTable } from 'dexie'
import type { BaseRecord, Id, OwnedRecord } from '@/domain/types'
import { openDatabase, type ArcanaDatabase } from './db'
import { plain } from './plain'
import type { OwnedRepository, Repository, Storage } from './repository'

function repository<T extends BaseRecord>(table: EntityTable<T, 'id'>): Repository<T> {
  return {
    get: id => table.get(id as never),
    list: () => table.toArray(),
    put: async record => {
      await table.put(plain(record) as never)
    },
    putMany: async records => {
      await table.bulkPut(records.map(record => plain(record)) as never)
    },
    remove: ids => table.bulkDelete(ids as never),
  }
}

function ownedRepository<T extends OwnedRecord>(table: EntityTable<T, 'id'>): OwnedRepository<T> {
  return {
    ...repository(table),
    listByOwner: (ownerId: Id) => table.where('ownerId').equals(ownerId).toArray(),
    removeByOwner: async (ownerId: Id) => {
      await table.where('ownerId').equals(ownerId).delete()
    },
  }
}

export function createDexieStorage(db: ArcanaDatabase = openDatabase()): Storage & { db: ArcanaDatabase } {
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
