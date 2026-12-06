import { computed } from 'vue'
import { defineStore } from 'pinia'
import { isConnected } from '@/domain/links'
import { compareByOrder, displayNumbers, moveItem, nextOrder } from '@/domain/ordering'
import type { EntityRef, FieldsOf, Id, Link, NpcRole } from '@/domain/types'
import { byName } from '@/domain/validation'
import { ownedRecords } from './ownedRecords'

const nameOrder = byName<{ name: string }>(record => record.name)

export const useSessionsStore = defineStore('sessions', () => {
  const base = ownedRecords('sessions', compareByOrder)

  /** Session numbers derived from the current order. */
  const numbers = computed(() => displayNumbers(base.list.value))

  /** New sessions go to the end of the list. */
  function create(input: Partial<FieldsOf<'sessions'>> = {}) {
    return base.create({ ...input, order: nextOrder(base.list.value) })
  }

  async function move(id: Id, direction: -1 | 1) {
    const changes = moveItem(base.list.value, id, direction)
    await base.updateMany([...changes].map(([sessionId, order]) => ({ id: sessionId, patch: { order } })))
  }

  return { ...base, numbers, create, move }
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

export const useTokensStore = defineStore('tokens', () => ownedRecords('tokens', nameOrder))

export const useMapsStore = defineStore('maps', () => ownedRecords('maps', nameOrder))
