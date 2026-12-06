import { sameRef, touches } from './links'
import type { EntityRef, EntityType, FieldsOf, Id, OwnedKind, OwnedRecordByKind } from './types'

/** Every owned record of one campaign, by kind. */
export type OwnerSnapshot = { [K in OwnedKind]: readonly OwnedRecordByKind[K][] }

export type RecordPatch<K extends OwnedKind> = { id: Id; patch: Partial<FieldsOf<K>> }

/** What deleting one record means for the rest of the campaign. Applied in a single storage transaction. */
export interface DeletionPlan {
  remove: { [K in OwnedKind]?: Id[] }
  update: { [K in OwnedKind]?: RecordPatch<K>[] }
  assets: Id[]
}

const ENTITY_OF_KIND: Partial<Record<OwnedKind, EntityType>> = {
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
 */
export function planDeletion(kind: OwnedKind, id: Id, data: OwnerSnapshot): DeletionPlan {
  const plan: DeletionPlan = { remove: { [kind]: [id] }, update: {}, assets: [] }

  const entityType = ENTITY_OF_KIND[kind]
  if (entityType) {
    const ref: EntityRef = { type: entityType, id }
    const links = data.links.filter(link => touches(link, ref)).map(link => link.id)
    if (links.length) plan.remove.links = links
    const tokens = data.tokens.filter(token => token.linkedRef && sameRef(token.linkedRef, ref))
    if (tokens.length) plan.update.tokens = tokens.map(token => ({ id: token.id, patch: { linkedRef: null } }))
  }

  if (kind === 'locations') {
    const children = data.locations.filter(location => location.parentId === id)
    if (children.length) plan.update.locations = children.map(child => ({ id: child.id, patch: { parentId: null } }))
    const maps = data.maps.filter(map => map.locationId === id)
    if (maps.length) plan.update.maps = maps.map(map => ({ id: map.id, patch: { locationId: null } }))
  }

  if (kind === 'tokens') {
    const token = data.tokens.find(t => t.id === id)
    if (token?.imageAssetId) plan.assets.push(token.imageAssetId)
    const maps = data.maps.filter(map => map.placements.some(p => p.tokenId === id))
    if (maps.length) {
      plan.update.maps = maps.map(map => ({
        id: map.id,
        patch: { placements: map.placements.filter(p => p.tokenId !== id) },
      }))
    }
  }

  if (kind === 'maps') {
    const map = data.maps.find(m => m.id === id)
    if (map?.imageAssetId) plan.assets.push(map.imageAssetId)
  }

  return plan
}
