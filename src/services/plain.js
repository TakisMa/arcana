import {isProxy, toRaw} from 'vue'

/**
 * A deep copy without Vue proxies, safe to store in IndexedDB. Blobs, Files and Dates are kept as they are (Blobs are
 * immutable, so sharing them is safe).
 */
export function plain(value) {
	const raw = isProxy(value) ? toRaw(value) : value
	if (Array.isArray(raw)) return raw.map(item => plain(item))
	if (raw && typeof raw === 'object' && !(raw instanceof Blob) && !(raw instanceof Date)) {
		return Object.fromEntries(Object.entries(raw).map(([key, item]) => [key, plain(item)]))
	}
	return raw
}
