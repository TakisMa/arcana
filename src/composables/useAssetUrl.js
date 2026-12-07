import {ref, watch} from 'vue'

import {storage} from '@/services/storage'

/** Object URLs shared by every component showing the same image, revoked when the last one lets go. */
const cache = new Map()

function acquire(id) {
	let entry = cache.get(id)
	if (!entry) {
		entry = {
			url: storage()
				.assets.get(id)
				.then(asset => (asset ? URL.createObjectURL(asset.blob) : null)),
			users: 0,
		}
		cache.set(id, entry)
	}
	entry.users++
	return entry.url
}

function release(id) {
	const entry = cache.get(id)
	if (!entry || --entry.users > 0) return
	cache.delete(id)
	void entry.url.then(url => url && URL.revokeObjectURL(url))
}

/** A displayable URL for a stored image, or null while loading or when there is none. */
export function useAssetUrl(assetId) {
	const url = ref(null)
	watch(
		assetId,
		(id, _previous, onCleanup) => {
			url.value = null
			if (!id) return
			let current = true
			void acquire(id).then(value => {
				if (current) url.value = value
			})
			onCleanup(() => {
				current = false
				release(id)
			})
		},
		{immediate: true},
	)
	return url
}
