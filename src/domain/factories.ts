import { newId, now } from './ids'
import type { Campaign, FieldsOf, Id, OwnedKind, OwnedRecordByKind } from './types'

const DEFAULTS: { [K in OwnedKind]: () => FieldsOf<K> } = {
  sessions: () => ({
    title: '',
    order: 0,
    description: '',
    summary: '',
    generalNotes: '',
    plot: '',
    playedOn: null,
    status: 'draft',
    isZero: false,
  }),
  players: () => ({ name: '', playerName: '', summary: '', description: '', notes: '' }),
  npcs: () => ({ name: '', role: 'neutral', summary: '', description: '', motivation: '', notes: '' }),
  organizations: () => ({ name: '', summary: '', description: '', goals: '', notes: '' }),
  locations: () => ({ name: '', kind: '', summary: '', description: '', notes: '', parentId: null }),
  links: () => ({ from: { type: 'player', id: '' }, to: { type: 'player', id: '' }, label: '', notes: '' }),
  tokens: () => ({ name: '', color: '#b48cf0', size: 1, imageAssetId: null, linkedRef: null }),
  maps: () => ({
    name: '',
    imageAssetId: null,
    width: 0,
    height: 0,
    grid: { enabled: true, size: 70, offsetX: 0, offsetY: 0 },
    locationId: null,
    notes: '',
    placements: [],
  }),
}

export function createCampaign(input: Partial<Omit<Campaign, 'id' | 'createdAt' | 'updatedAt'>> = {}): Campaign {
  const at = now()
  return { id: newId(), createdAt: at, updatedAt: at, name: '', description: '', coverAssetId: null, ...input }
}

/** A new record of the given kind with defaults for every field the input leaves out. */
export function createOwned<K extends OwnedKind>(
  kind: K,
  ownerId: Id,
  input: Partial<FieldsOf<K>> = {},
): OwnedRecordByKind[K] {
  const at = now()
  return { ...DEFAULTS[kind](), ...input, id: newId(), ownerId, createdAt: at, updatedAt: at } as OwnedRecordByKind[K]
}
