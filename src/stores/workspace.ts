import { ref } from 'vue'
import { defineStore } from 'pinia'
import { planDeletion, type OwnerSnapshot } from '@/domain/cascade'
import { withPatch } from '@/domain/records'
import { OWNED_KINDS, type Id, type OwnedKind } from '@/domain/types'
import { storage } from '@/services/storage'
import {
  useLinksStore,
  useLocationsStore,
  useMapsStore,
  useNpcsStore,
  useOrganizationsStore,
  usePlayersStore,
  useSessionsStore,
  useTokensStore,
} from './records'

/** Every owned-record store, by kind. */
export function ownedStores() {
  return {
    sessions: useSessionsStore(),
    players: usePlayersStore(),
    npcs: useNpcsStore(),
    organizations: useOrganizationsStore(),
    locations: useLocationsStore(),
    links: useLinksStore(),
    tokens: useTokensStore(),
    maps: useMapsStore(),
  }
}

/** The open campaign. Loads its records into the stores, and deletes records together with what depends on them. */
export const useWorkspaceStore = defineStore('workspace', () => {
  const ownerId = ref<Id | null>(null)
  const loading = ref(false)

  async function open(id: Id): Promise<void> {
    if (ownerId.value === id) return
    loading.value = true
    try {
      await Promise.all(Object.values(ownedStores()).map(store => store.load(id)))
      ownerId.value = id
    } finally {
      loading.value = false
    }
  }

  function close(): void {
    for (const store of Object.values(ownedStores())) store.reset()
    ownerId.value = null
  }

  function snapshot(): OwnerSnapshot {
    const stores = ownedStores()
    return Object.fromEntries(OWNED_KINDS.map(kind => [kind, stores[kind].list])) as unknown as OwnerSnapshot
  }

  /** Deletes one record and, in the same transaction, everything that would otherwise point at it. */
  async function remove(kind: OwnedKind, id: Id): Promise<void> {
    const stores = ownedStores()
    const plan = planDeletion(kind, id, snapshot())
    const db = storage()

    const updated = OWNED_KINDS.flatMap(k =>
      (plan.update[k] ?? []).map(({ id: recordId, patch }) => {
        const record = stores[k].get(recordId)
        if (!record) throw new Error(`No ${k} record ${recordId}.`)
        return { kind: k, record: withPatch(record as never, patch as never) }
      }),
    )

    await db.transaction(async () => {
      for (const k of OWNED_KINDS) {
        const ids = plan.remove[k]
        if (ids?.length) await db[k].remove(ids)
      }
      for (const { kind: k, record } of updated) await db[k].put(record as never)
      if (plan.assets.length) await db.assets.remove(plan.assets)
    })

    for (const k of OWNED_KINDS) {
      const ids = plan.remove[k]
      if (ids?.length) stores[k].commitRemoved(ids)
    }
    for (const { kind: k, record } of updated) stores[k].commitPut([record as never])
  }

  return { ownerId, loading, open, close, remove }
})
