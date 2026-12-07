import {sameRef, touches} from './links'

const ENTITY_OF_KIND = {
	players: 'player',
	npcs: 'npc',
	organizations: 'organization',
	locations: 'location',
}

/**
 * Plans the deletion of one record so nothing is left pointing at it:
 * - players, NPCs, organizations and locations lose every link that touches them, and tokens stop standing for them;
 * - locations also release their sub-locations and the maps set in them;
 * - tokens are lifted off every map, and their image is deleted;
 * - maps delete their image.
 *
 * `data` holds every owned record of one campaign, by kind. The returned plan, `{remove, update, assets}` (IDs by kind,
 * `{id, patch}` entries by kind, and asset IDs), is applied in a single storage transaction.
 */
export function planDeletion(kind, id, data) {
	const plan = {remove: {[kind]: [id]}, update: {}, assets: []}

	const entityType = ENTITY_OF_KIND[kind]
	if (entityType) {
		const ref = {type: entityType, id}
		const links = data.links.filter(link => touches(link, ref)).map(link => link.id)
		if (links.length) plan.remove.links = links
		const tokens = data.tokens.filter(token => token.linkedRef && sameRef(token.linkedRef, ref))
		if (tokens.length) plan.update.tokens = tokens.map(token => ({id: token.id, patch: {linkedRef: null}}))
	}

	if (kind === 'locations') {
		const children = data.locations.filter(location => location.parentId === id)
		if (children.length) plan.update.locations = children.map(child => ({id: child.id, patch: {parentId: null}}))
		const maps = data.maps.filter(map => map.locationId === id)
		if (maps.length) plan.update.maps = maps.map(map => ({id: map.id, patch: {locationId: null}}))
	}

	if (kind === 'tokens') {
		const token = data.tokens.find(t => t.id === id)
		if (token?.imageAssetId) plan.assets.push(token.imageAssetId)
		const maps = data.maps.filter(map => map.placements.some(p => p.tokenId === id))
		if (maps.length) {
			plan.update.maps = maps.map(map => ({
				id: map.id,
				patch: {placements: map.placements.filter(p => p.tokenId !== id)},
			}))
		}
	}

	if (kind === 'maps') {
		const map = data.maps.find(m => m.id === id)
		if (map?.imageAssetId) plan.assets.push(map.imageAssetId)
	}

	return plan
}
