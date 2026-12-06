import { isProxy, toRaw } from 'vue'

/**
 * A deep copy without Vue proxies, safe to store in IndexedDB. Blobs, Files and Dates are kept as they are (Blobs are
 * immutable, so sharing them is safe).
 */
export function plain<T>(value: T): T {
  const raw = isProxy(value) ? toRaw(value) : value
  if (Array.isArray(raw)) return raw.map(item => plain(item)) as T
  if (raw && typeof raw === 'object' && !(raw instanceof Blob) && !(raw instanceof Date)) {
    return Object.fromEntries(Object.entries(raw).map(([key, item]) => [key, plain(item)])) as T
  }
  return raw
}
