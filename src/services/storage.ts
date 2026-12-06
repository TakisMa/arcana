import { createDexieStorage } from './dexieStorage'
import type { Storage } from './repository'

let current: Storage | null = null

/** The storage the stores use. Created on first use; tests replace it with `useStorageForTests`. */
export function storage(): Storage {
  current ??= createDexieStorage()
  return current
}

/** Replaces the storage, for tests only. */
export function useStorageForTests(next: Storage): void {
  current = next
}
