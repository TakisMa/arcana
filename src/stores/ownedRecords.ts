import { computed, ref, type Ref } from 'vue'
import { createOwned } from '@/domain/factories'
import { withPatch } from '@/domain/records'
import type { FieldsOf, Id, OwnedKind, OwnedRecordByKind } from '@/domain/types'
import type { OwnedRepository } from '@/services/repository'
import { storage } from '@/services/storage'

export type RecordUpdate<K extends OwnedKind> = { id: Id; patch: Partial<FieldsOf<K>> }

/**
 * The shared part of every owned-record store: the open campaign's records of one kind, by ID. Used inside a
 * `defineStore` setup function, so everything it returns becomes the store's state, getters and actions.
 * Storage is written first; memory changes only after the write succeeds.
 */
export function ownedRecords<K extends OwnedKind>(
  kind: K,
  compare: (a: OwnedRecordByKind[K], b: OwnedRecordByKind[K]) => number,
) {
  type T = OwnedRecordByKind[K]
  const repo = () => storage()[kind] as unknown as OwnedRepository<T>

  const ownerId = ref<Id | null>(null)
  const records = ref(new Map<Id, T>()) as Ref<Map<Id, T>>

  const list = computed<T[]>(() => [...records.value.values()].sort(compare))

  function get(id: Id | null | undefined): T | undefined {
    return id ? records.value.get(id) : undefined
  }

  async function load(owner: Id): Promise<void> {
    const rows = await repo().listByOwner(owner)
    records.value = new Map(rows.map(row => [row.id, row]))
    ownerId.value = owner
  }

  function reset(): void {
    records.value = new Map()
    ownerId.value = null
  }

  async function create(input: Partial<FieldsOf<K>> = {}): Promise<T> {
    if (!ownerId.value) throw new Error(`Open a campaign before creating ${kind}.`)
    const record = createOwned(kind, ownerId.value, input)
    await repo().put(record)
    records.value.set(record.id, record)
    return record
  }

  async function update(id: Id, patch: Partial<FieldsOf<K>>): Promise<T> {
    const [record] = await updateMany([{ id, patch }])
    return record!
  }

  async function updateMany(updates: readonly RecordUpdate<K>[]): Promise<T[]> {
    const next = updates.map(({ id, patch }) => {
      const record = records.value.get(id)
      if (!record) throw new Error(`No ${kind} record ${id}.`)
      return withPatch(record, patch as Partial<T>)
    })
    if (!next.length) return []
    await repo().putMany(next)
    commitPut(next)
    return next
  }

  /** Memory only: records already written by a workspace transaction. */
  function commitPut(rows: readonly T[]): void {
    for (const row of rows) records.value.set(row.id, row)
  }

  /** Memory only: records already deleted by a workspace transaction. */
  function commitRemoved(ids: readonly Id[]): void {
    for (const id of ids) records.value.delete(id)
  }

  return { ownerId, records, list, get, load, reset, create, update, updateMany, commitPut, commitRemoved }
}
