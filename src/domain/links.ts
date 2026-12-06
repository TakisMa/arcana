import type { EntityRef, EntityType, Link } from './types'

export function sameRef(a: EntityRef, b: EntityRef): boolean {
  return a.type === b.type && a.id === b.id
}

export function touches(link: Link, ref: EntityRef): boolean {
  return sameRef(link.from, ref) || sameRef(link.to, ref)
}

/** The other end of a link, seen from `ref`. Links are shown in both directions. */
export function otherEnd(link: Link, ref: EntityRef): EntityRef {
  return sameRef(link.from, ref) ? link.to : link.from
}

/** Links between `ref` and any entity of `type`, in either direction. */
export function connectionsOfType(links: readonly Link[], ref: EntityRef, type: EntityType): Link[] {
  return links.filter(link => touches(link, ref) && otherEnd(link, ref).type === type)
}

/** A player's connections to other players. */
export function playerConnections(links: readonly Link[], playerId: string): Link[] {
  return connectionsOfType(links, { type: 'player', id: playerId }, 'player')
}

/** A player's connections to NPCs. */
export function npcConnections(links: readonly Link[], playerId: string): Link[] {
  return connectionsOfType(links, { type: 'player', id: playerId }, 'npc')
}

/** True when a link between the two entities already exists, in either direction. */
export function isConnected(links: readonly Link[], a: EntityRef, b: EntityRef): boolean {
  return links.some(link => touches(link, a) && sameRef(otherEnd(link, a), b))
}
