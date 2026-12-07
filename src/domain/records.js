import {now} from './ids'

/** A record with the patch applied and a fresh `updatedAt`. Identity, owner and creation time never change. */
export function withPatch(record, patch) {
	const {id: _id, createdAt: _createdAt, ownerId: _ownerId, ...rest} = patch
	return {...record, ...rest, updatedAt: now()}
}
