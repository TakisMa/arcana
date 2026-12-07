import {computed, ref} from 'vue'
import {createOwned} from '@/domain/factories'
import {withPatch} from '@/domain/records'

import {storage} from '@/services/storage'

/**
 * The shared part of every owned-record store: the open campaign's records of one kind, by ID. Used inside a
 * `defineStore` setup function, so everything it returns becomes the store's state, getters and actions.
 * Storage is written first; memory changes only after the write succeeds.
 */
export function ownedRecords(kind, compare) {
	const repo = () => storage()[kind]

	const ownerId = ref(null)
	const records = ref(new Map())

	const list = computed(() => [...records.value.values()].sort(compare))

	function get(id) {
		return id ? records.value.get(id) : undefined
	}

	async function load(owner) {
		const rows = await repo().listByOwner(owner)
		records.value = new Map(rows.map(row => [row.id, row]))
		ownerId.value = owner
	}

	function reset() {
		records.value = new Map()
		ownerId.value = null
	}

	async function create(input = {}) {
		if (!ownerId.value) throw new Error(`Open a campaign before creating ${kind}.`)
		const record = createOwned(kind, ownerId.value, input)
		await repo().put(record)
		records.value.set(record.id, record)
		return record
	}

	async function update(id, patch) {
		const [record] = await updateMany([{id, patch}])
		return record
	}

	async function updateMany(updates) {
		const next = updates.map(({id, patch}) => {
			const record = records.value.get(id)
			if (!record) throw new Error(`No ${kind} record ${id}.`)
			return withPatch(record, patch)
		})
		if (!next.length) return []
		await repo().putMany(next)
		commitPut(next)
		return next
	}

	/** Memory only: records already written by a workspace transaction. */
	function commitPut(rows) {
		for (const row of rows) records.value.set(row.id, row)
	}

	/** Memory only: records already deleted by a workspace transaction. */
	function commitRemoved(ids) {
		for (const id of ids) records.value.delete(id)
	}

	return {ownerId, records, list, get, load, reset, create, update, updateMany, commitPut, commitRemoved}
}
