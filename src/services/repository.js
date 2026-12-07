/**
 * The storage contract. It is documentation only: nothing imports this module, and `dexieStorage.js` implements it.
 */

/**
 * The only way stores reach stored data. Today's implementation is Dexie; a server could plug in behind it.
 * @template T A record with an `id`.
 * @typedef {object} Repository
 * @property {(id: string) => Promise<T | undefined>} get
 * @property {() => Promise<T[]>} list
 * @property {(record: T) => Promise<void>} put
 * @property {(records: T[]) => Promise<void>} putMany
 * @property {(ids: string[]) => Promise<void>} remove
 */

/**
 * @template T A record with an `id` and an `ownerId`.
 * @typedef {Repository<T> & {
 *   listByOwner: (ownerId: string) => Promise<T[]>,
 *   removeByOwner: (ownerId: string) => Promise<void>,
 * }} OwnedRepository
 */

/**
 * `campaigns` is a Repository; `assets` and one table per owned kind (see `OWNED_KINDS`) are OwnedRepositories.
 *
 * `transaction(work)` runs `work` atomically: if it throws, nothing it wrote is kept. Inside, await only storage calls
 * (no timers or network), or the transaction ends early. `clear()` deletes every record and is used by backup restore.
 * @typedef {object} Storage
 * @property {<R>(work: () => Promise<R>) => Promise<R>} transaction
 * @property {() => Promise<void>} clear
 */

export {}
