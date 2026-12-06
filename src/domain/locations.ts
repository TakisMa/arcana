import type { Id, Location } from './types'

/** IDs of every location inside `id`, at any depth. Safe against cycles in stored data. */
export function descendantIds(locations: readonly Location[], id: Id): Set<Id> {
  const children = new Map<Id, Id[]>()
  for (const location of locations) {
    if (location.parentId) children.set(location.parentId, [...(children.get(location.parentId) ?? []), location.id])
  }
  const found = new Set<Id>()
  const queue = [...(children.get(id) ?? [])]
  while (queue.length) {
    const next = queue.shift()!
    if (found.has(next) || next === id) continue
    found.add(next)
    queue.push(...(children.get(next) ?? []))
  }
  return found
}

/** Locations `id` may be placed inside: any but itself and the places within it, so nesting can't loop. */
export function possibleParents(locations: readonly Location[], id: Id): Location[] {
  const excluded = descendantIds(locations, id)
  return locations.filter(location => location.id !== id && !excluded.has(location.id))
}

/** The chain of enclosing locations, outermost first, excluding `id` itself. */
export function ancestry(locations: readonly Location[], id: Id): Location[] {
  const byId = new Map(locations.map(location => [location.id, location]))
  const chain: Location[] = []
  const seen = new Set<Id>([id])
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
