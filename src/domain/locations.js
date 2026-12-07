/** IDs of every location inside `id`, at any depth. Safe against cycles in stored data. */
export function descendantIds(locations, id) {
	const children = new Map()
	for (const location of locations) {
		if (location.parentId)
			children.set(location.parentId, [...(children.get(location.parentId) ?? []), location.id])
	}
	const found = new Set()
	const queue = [...(children.get(id) ?? [])]
	while (queue.length) {
		const next = queue.shift()
		if (found.has(next) || next === id) continue
		found.add(next)
		queue.push(...(children.get(next) ?? []))
	}
	return found
}

/** Locations `id` may be placed inside: any but itself and the places within it, so nesting can't loop. */
export function possibleParents(locations, id) {
	const excluded = descendantIds(locations, id)
	return locations.filter(location => location.id !== id && !excluded.has(location.id))
}

/** The chain of enclosing locations, outermost first, excluding `id` itself. */
export function ancestry(locations, id) {
	const byId = new Map(locations.map(location => [location.id, location]))
	const chain = []
	const seen = new Set([id])
	let parentId = byId.get(id)?.parentId ?? null
	while (parentId && !seen.has(parentId)) {
		const parent = byId.get(parentId)
		if (!parent) break
		chain.unshift(parent)
		seen.add(parentId)
		parentId = parent.parentId
	}
	return chain
}
