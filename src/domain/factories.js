import {campaignDefaults} from './campaigns'
import {newId, now} from './ids'

const DEFAULTS = {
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
		completedSections: [],
	}),
	players: () => ({name: '', playerName: '', summary: '', description: '', notes: ''}),
	npcs: () => ({name: '', role: 'neutral', summary: '', description: '', motivation: '', notes: ''}),
	organizations: () => ({name: '', summary: '', description: '', goals: '', notes: ''}),
	locations: () => ({name: '', kind: '', summary: '', description: '', notes: '', parentId: null}),
	links: () => ({from: {type: 'player', id: ''}, to: {type: 'player', id: ''}, label: '', notes: ''}),
	tokens: () => ({name: '', color: '#b48cf0', size: 1, imageAssetId: null, linkedRef: null}),
	maps: () => ({
		name: '',
		imageAssetId: null,
		width: 0,
		height: 0,
		grid: {enabled: true, size: 70, offsetX: 0, offsetY: 0},
		locationId: null,
		notes: '',
		placements: [],
	}),
}

export function createCampaign(input = {}) {
	const at = now()
	return {
		id: newId(),
		createdAt: at,
		updatedAt: at,
		name: '',
		description: '',
		coverAssetId: null,
		...campaignDefaults(),
		...input,
	}
}

/** A new record of the given kind with defaults for every field the input leaves out. */
export function createOwned(kind, ownerId, input = {}) {
	const at = now()
	return {...DEFAULTS[kind](), ...input, id: newId(), ownerId, createdAt: at, updatedAt: at}
}
