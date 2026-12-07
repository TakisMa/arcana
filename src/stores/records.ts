import { computed } from 'vue'
import { defineStore } from 'pinia'
import { isConnected } from '@/domain/links'
import { moveItem, nextOrder } from '@/domain/ordering'
import { newId } from '@/domain/ids'
import { canCreateSession, compareSessions, sessionNumbers } from '@/domain/sessions'
import type { EntityRef, FieldsOf, GridSettings, Id, Link, NpcRole, Placement } from '@/domain/types'
import type { Point } from '@/domain/grid'
import { byName } from '@/domain/validation'
import { swapImage } from './images'
import { ownedRecords } from './ownedRecords'

const nameOrder = byName<{ name: string }>(record => record.name)

export const useSessionsStore = defineStore('sessions', () => {
  const base = ownedRecords('sessions', compareSessions)

  /** Session numbers derived from the current order. */
  const numbers = computed(() => sessionNumbers(base.list.value))

  /** False while Session Zero is still to be completed. */
  const canCreate = computed(() => canCreateSession(base.list.value))

  /** New sessions go to the end of the list. */
  async function create(input: Partial<FieldsOf<'sessions'>> = {}) {
    if (!canCreate.value) throw new Error('Complete Session Zero before creating Session 1.')
    return base.create({ ...input, order: nextOrder(base.list.value) })
  }

  /** Session Zero stays first: it never moves, and nothing moves before it. */
  async function move(id: Id, direction: -1 | 1) {
    const movable = base.list.value.filter(session => !session.isZero)
    const changes = moveItem(movable, id, direction)
    await base.updateMany([...changes].map(([sessionId, order]) => ({ id: sessionId, patch: { order } })))
  }

  return { ...base, numbers, canCreate, create, move }
})

export const usePlayersStore = defineStore('players', () => ownedRecords('players', nameOrder))

export const useNpcsStore = defineStore('npcs', () => {
  const base = ownedRecords('npcs', nameOrder)
  const byRole = (role: NpcRole) => base.list.value.filter(npc => npc.role === role)
  return { ...base, byRole }
})

export const useOrganizationsStore = defineStore('organizations', () => ownedRecords('organizations', nameOrder))

export const useLocationsStore = defineStore('locations', () => ownedRecords('locations', nameOrder))

export const useLinksStore = defineStore('links', () => {
  const base = ownedRecords('links', (a: Link, b: Link) => a.createdAt.localeCompare(b.createdAt))

  /** Connects two entities unless they already are. Returns the new link, or null when it already existed. */
  async function connect(from: EntityRef, to: EntityRef, label = ''): Promise<Link | null> {
    if (from.type === to.type && from.id === to.id) return null
    if (isConnected(base.list.value, from, to)) return null
    return base.create({ from, to, label: label.trim() })
  }

  return { ...base, connect }
})

export const useTokensStore = defineStore('tokens', () => {
  const base = ownedRecords('tokens', nameOrder)

  /** Sets or removes the token's image. */
  async function setImage(id: Id, file: Blob | null) {
    const token = base.get(id)
    if (!token) throw new Error(`No token ${id}.`)
    base.commitPut([await swapImage('tokens', token, file)])
  }

  return { ...base, setImage }
})

export const useMapsStore = defineStore('maps', () => {
  const base = ownedRecords('maps', nameOrder)

  function map(id: Id) {
    const found = base.get(id)
    if (!found) throw new Error(`No map ${id}.`)
    return found
  }

  /** Sets the map image and its natural size in pixels. */
  async function setImage(id: Id, file: Blob, size: { width: number; height: number }) {
    base.commitPut([await swapImage('maps', map(id), file, size)])
  }

  function updateGrid(id: Id, grid: Partial<GridSettings>) {
    return base.update(id, { grid: { ...map(id).grid, ...grid } })
  }

  function setPlacements(id: Id, placements: Placement[]) {
    return base.update(id, { placements })
  }

  /** Puts a token on the map. A token can be placed more than once (a band of goblins). */
  async function place(id: Id, tokenId: Id, at: Point): Promise<Placement> {
    const placement: Placement = { id: newId(), tokenId, x: at.x, y: at.y, hidden: false }
    await setPlacements(id, [...map(id).placements, placement])
    return placement
  }

  function movePlacement(id: Id, placementId: Id, to: Point) {
    return setPlacements(
      id,
      map(id).placements.map(p => (p.id === placementId ? { ...p, x: to.x, y: to.y } : p)),
    )
  }

  /** Hidden placements stay visible to the DM, dimmed, for creatures the players haven't spotted yet. */
  function setPlacementHidden(id: Id, placementId: Id, hidden: boolean) {
    return setPlacements(
      id,
      map(id).placements.map(p => (p.id === placementId ? { ...p, hidden } : p)),
    )
  }

  function removePlacement(id: Id, placementId: Id) {
    return setPlacements(
      id,
      map(id).placements.filter(p => p.id !== placementId),
    )
  }

  return { ...base, setImage, updateGrid, place, movePlacement, setPlacementHidden, removePlacement }
})
