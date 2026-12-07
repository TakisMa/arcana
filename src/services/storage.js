import {createDexieStorage} from './dexieStorage'

let current = null

/** The storage the stores use. Created on first use; tests replace it with `useStorageForTests`. */
export function storage() {
	current ??= createDexieStorage()
	return current
}

/** Replaces the storage, for tests only. */
export function useStorageForTests(next) {
	current = next
}
