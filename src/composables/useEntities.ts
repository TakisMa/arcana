import type { RouteLocationRaw } from 'vue-router'
import { KIND_OF_ENTITY, type EntityRef, type EntityType, type Id } from '@/domain/types'
import { useLocationsStore, useNpcsStore, useOrganizationsStore, usePlayersStore } from '@/stores/records'

export interface EntitySummary {
  id: Id
  name: string
}

/** Reads players, NPCs, organizations and locations by reference, for connections and pickers. */
export function useEntities() {
  const stores = {
    player: usePlayersStore(),
    npc: useNpcsStore(),
    organization: useOrganizationsStore(),
    location: useLocationsStore(),
  }

  function list(type: EntityType): EntitySummary[] {
    return stores[type].list
  }

  function nameOf(ref: EntityRef): string {
    return stores[ref.type].get(ref.id)?.name || 'Unnamed'
  }

  function routeOf(ref: EntityRef, campaignId: Id): RouteLocationRaw {
    return { name: KIND_OF_ENTITY[ref.type], params: { campaignId, recordId: ref.id } }
  }

  return { list, nameOf, routeOf }
}
