import type { Asset, BaseRecord, Campaign, Id, OwnedKind, OwnedRecord, OwnedRecordByKind } from '@/domain/types'

/** The only way stores reach stored data. Today's implementation is Dexie; a server could plug in behind it. */
export interface Repository<T extends BaseRecord> {
  get(id: Id): Promise<T | undefined>
  list(): Promise<T[]>
  put(record: T): Promise<void>
  putMany(records: readonly T[]): Promise<void>
  remove(ids: readonly Id[]): Promise<void>
}

export interface OwnedRepository<T extends OwnedRecord> extends Repository<T> {
  listByOwner(ownerId: Id): Promise<T[]>
  removeByOwner(ownerId: Id): Promise<void>
}

export type OwnedRepositories = { [K in OwnedKind]: OwnedRepository<OwnedRecordByKind[K]> }

export interface Storage extends OwnedRepositories {
  campaigns: Repository<Campaign>
  assets: OwnedRepository<Asset>
  /**
   * Runs `work` atomically: if it throws, nothing it wrote is kept. Inside, await only storage calls (no timers or
   * network), or the transaction ends early.
   */
  transaction<R>(work: () => Promise<R>): Promise<R>
  /** Deletes every record. Used by backup restore. */
  clear(): Promise<void>
}
