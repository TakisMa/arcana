import {KIND_OF_ENTITY} from '@/domain/types'
import {useLocationsStore, useNpcsStore, useOrganizationsStore, usePlayersStore} from '@/stores/records'

/** Reads players, NPCs, organizations and locations by reference, for connections and pickers. */
export function useEntities() {
	const stores = {
		player: usePlayersStore(),
		npc: useNpcsStore(),
		organization: useOrganizationsStore(),
		location: useLocationsStore(),
	}

	function list(type) {
		return stores[type].list
	}

	function nameOf(ref) {
		return stores[ref.type].get(ref.id)?.name || 'Unnamed'
	}

	function routeOf(ref, campaignId) {
		return {name: KIND_OF_ENTITY[ref.type], params: {campaignId, recordId: ref.id}}
	}

	return {list, nameOf, routeOf}
}
