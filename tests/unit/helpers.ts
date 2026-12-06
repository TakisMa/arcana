import { createPinia, setActivePinia } from 'pinia'
import { newId } from '@/domain/ids'
import { openDatabase } from '@/services/db'
import { createDexieStorage } from '@/services/dexieStorage'
import { useStorageForTests } from '@/services/storage'

/** A fresh, empty database (in fake-indexeddb) and a fresh Pinia for one test. */
export function freshApp() {
  const db = openDatabase(`test-${newId()}`)
  const storage = createDexieStorage(db)
  useStorageForTests(storage)
  setActivePinia(createPinia())
  return { db, storage }
}

/** A new Pinia over the same storage: what the app sees after a page reload. */
export function reload() {
  setActivePinia(createPinia())
}
