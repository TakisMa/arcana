import {onBeforeUnmount, reactive, ref, watch} from 'vue'

/**
 * A local, editable copy of some fields of a record, saved automatically shortly after each change.
 *
 * The form reloads only when a different record is shown, never when the store updates the current one, so typing is
 * never interrupted. Pending changes are saved before the record changes, when the component unmounts and when the
 * page is hidden.
 */
export function useAutosave(record, fields, save, delay = 400) {
	const form = reactive({})
	const status = ref('saved')
	let recordId = null
	let saved = {}
	let timer
	let loading = false

	function copy(value) {
		return value === null || typeof value !== 'object' ? value : JSON.parse(JSON.stringify(value))
	}

	function changes() {
		const patch = {}
		for (const field of fields) {
			const value = form[field]
			if (JSON.stringify(value) !== JSON.stringify(saved[field])) patch[field] = copy(value)
		}
		return patch
	}

	async function flush() {
		clearTimeout(timer)
		timer = undefined
		const id = recordId
		const patch = changes()
		if (!id || !Object.keys(patch).length) {
			if (status.value === 'pending') status.value = 'saved'
			return
		}
		status.value = 'saving'
		saved = {...saved, ...patch}
		try {
			await save(id, patch)
			if (!timer) status.value = 'saved'
		} catch (error) {
			status.value = 'error'
			throw error
		}
	}

	function load(next) {
		loading = true
		recordId = next?.id ?? null
		saved = {}
		for (const field of fields) {
			const value = next ? copy(next[field]) : undefined
			form[field] = value
			saved[field] = copy(value)
		}
		status.value = 'saved'
		queueMicrotask(() => (loading = false))
	}

	watch(
		() => record.value?.id,
		(id, previous) => {
			if (previous && id !== previous) void flush()
			load(record.value)
		},
		{immediate: true},
	)

	watch(
		() => form,
		() => {
			if (loading || !recordId) return
			status.value = 'pending'
			clearTimeout(timer)
			timer = setTimeout(() => void flush(), delay)
		},
		{deep: true},
	)

	const onHide = () => void flush()
	window.addEventListener('pagehide', onHide)
	onBeforeUnmount(() => {
		window.removeEventListener('pagehide', onHide)
		void flush()
	})

	return {form, status, flush}
}
