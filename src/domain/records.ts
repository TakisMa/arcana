import { now } from './ids'
import type { BaseRecord } from './types'

/** A record with the patch applied and a fresh `updatedAt`. Identity, owner and creation time never change. */
export function withPatch<T extends BaseRecord>(record: T, patch: Partial<T>): T {
  const { id: _id, createdAt: _createdAt, ownerId: _ownerId, ...rest } = patch as Partial<T> & { ownerId?: unknown }
  return { ...record, ...rest, updatedAt: now() }
}
