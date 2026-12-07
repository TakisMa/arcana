/** Campaign rules: the world, theme and tone fields, cover images and world maps. */

/** Text fields of a campaign's world, theme and tone. All optional. */
export const CAMPAIGN_TEXT_FIELDS = [
	'tagline',
	'privateNotes',
	'setting',
	'era',
	'startingRegion',
	'startingYear',
	'worldManuscript',
	'importedNotes',
	'genre',
	'tone',
	'themes',
	'inspirations',
	'playStyle',
]

export const COVER_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']
export const WORLD_MAP_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf']
export const MAX_FILE_BYTES = 50 * 1024 * 1024
/** Static covers with a longer side than this are scaled down before they are stored. */
export const COVER_MAX_SIDE = 1600

/** Values for a campaign that has none yet: a new one, or one stored before these fields existed. */
export function campaignDefaults() {
	return {...Object.fromEntries(CAMPAIGN_TEXT_FIELDS.map(field => [field, ''])), worldMapAssetIds: []}
}

/** The campaign with every world field present and of the right type. For stored and imported data. */
export function withCampaignDefaults(campaign) {
	const next = {...campaign}
	for (const field of CAMPAIGN_TEXT_FIELDS) {
		if (typeof next[field] !== 'string') next[field] = ''
	}
	next.worldMapAssetIds = Array.isArray(next.worldMapAssetIds)
		? next.worldMapAssetIds.filter(id => typeof id === 'string' && id)
		: []
	return next
}

/** Why a file can't be used as a campaign cover, or null when it can. */
export function coverProblem(file) {
	if (!COVER_TYPES.includes(file.type)) return 'Choose a PNG, JPEG, WebP or GIF image.'
	if (file.size > MAX_FILE_BYTES) return 'This image is larger than 50 MB. Choose a smaller file.'
	return null
}

/** Why a file can't be added as a world map, or null when it can. */
export function worldMapProblem(file) {
	if (!WORLD_MAP_TYPES.includes(file.type)) return 'Choose PNG, JPEG, WebP or PDF files.'
	if (file.size > MAX_FILE_BYTES) return 'This file is larger than 50 MB. Choose a smaller file.'
	return null
}

/** The size scaled down so neither side is longer than `max`; never scaled up. */
export function fitWithin({width, height}, max) {
	const scale = Math.min(1, max / Math.max(width, height))
	return {width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale))}
}
