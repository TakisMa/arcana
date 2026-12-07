/**
 * The data model. Records reference each other by ID only. Stored dates are ISO 8601 strings; rich-text fields are
 * Markdown strings. Nothing here may import Vue, storage or the DOM.
 *
 * The typedefs document the shape of stored records. Nothing checks them at build time.
 */

/** @typedef {string} Id */
/** @typedef {string} Timestamp ISO 8601, for example `2026-12-06T21:00:00.000Z`. */
/** @typedef {string} CalendarDate A date without a time, `YYYY-MM-DD`. */
/** @typedef {string} Markdown Markdown produced by the rich-text editor. */

/**
 * @typedef {object} BaseRecord
 * @property {Id} id
 * @property {Timestamp} createdAt
 * @property {Timestamp} updatedAt
 */

/**
 * A record owned by a campaign (and, later, by a one-shot adventure).
 * @typedef {BaseRecord & {ownerId: Id}} OwnedRecord
 */

/**
 * @typedef {BaseRecord & {
 *   name: string,
 *   description: Markdown,
 *   coverAssetId: Id | null,
 *   tagline: string,
 *   privateNotes: string,
 *   setting: string,
 *   era: string,
 *   startingRegion: string,
 *   startingYear: string,
 *   worldManuscript: Markdown,
 *   importedNotes: string,
 *   genre: string,
 *   tone: string,
 *   themes: string,
 *   inspirations: string,
 *   playStyle: string,
 *   worldMapAssetIds: Id[],
 * }} Campaign
 * `description` is the short overview. The fields after `coverAssetId` are optional preparation written in Session
 * Zero, for the DM only. `worldMapAssetIds` are Assets (images or PDFs), unrelated to battle maps.
 */

export const SESSION_STATUSES = ['draft', 'ready', 'completed']
/** @typedef {'draft' | 'ready' | 'completed'} SessionStatus */

/**
 * @typedef {OwnedRecord & {
 *   title: string,
 *   order: number,
 *   description: Markdown,
 *   summary: Markdown,
 *   generalNotes: Markdown,
 *   plot: Markdown,
 *   playedOn: CalendarDate | null,
 *   status: SessionStatus,
 *   isZero: boolean,
 *   completedSections: string[],
 * }} Session
 * `order` is the sort key; the displayed session number is derived from it, never stored. `isZero` marks the
 * campaign's Session Zero: numbered 0 and always first. `completedSections` are the Session Zero section keys the
 * DM marked as done (see `sessionZero.js`).
 */

/**
 * @typedef {OwnedRecord & {
 *   name: string,
 *   playerName: string,
 *   summary: string,
 *   description: Markdown,
 *   notes: Markdown,
 * }} Player
 * `name` is the character's name, `playerName` the person who plays it, and `summary` one line such as
 * "Half-elf Bard, level 3".
 */

export const NPC_ROLES = ['antagonist', 'ally', 'neutral']
/** @typedef {'antagonist' | 'ally' | 'neutral'} NpcRole */

/**
 * @typedef {OwnedRecord & {
 *   name: string,
 *   role: NpcRole,
 *   summary: string,
 *   description: Markdown,
 *   motivation: Markdown,
 *   notes: Markdown,
 * }} Npc
 */

/**
 * @typedef {OwnedRecord & {
 *   name: string,
 *   summary: string,
 *   description: Markdown,
 *   goals: Markdown,
 *   notes: Markdown,
 * }} Organization
 */

/**
 * @typedef {OwnedRecord & {
 *   name: string,
 *   kind: string,
 *   summary: string,
 *   description: Markdown,
 *   notes: Markdown,
 *   parentId: Id | null,
 * }} Location
 * `kind` is free text such as "City", "Dungeon" or "Tavern". `parentId` is the location this one lies within, for
 * example a tavern inside a city.
 */

/** Record kinds that can be either end of a Link. */
export const ENTITY_TYPES = ['player', 'npc', 'organization', 'location']
/** @typedef {'player' | 'npc' | 'organization' | 'location'} EntityType */

/** @typedef {{type: EntityType, id: Id}} EntityRef */

/**
 * A relationship between two entities, such as "rivals", "owes a debt to" or "member of".
 * @typedef {OwnedRecord & {from: EntityRef, to: EntityRef, label: string, notes: Markdown}} Link
 */

/**
 * @typedef {OwnedRecord & {
 *   name: string,
 *   color: string,
 *   size: number,
 *   imageAssetId: Id | null,
 *   linkedRef: EntityRef | null,
 * }} Token
 * `color` is a theme-independent hex color used when there is no image. `size` is the footprint in grid squares
 * (1 = Medium, 2 = Large, …). `linkedRef` is the player or NPC the token stands for, if any.
 */

/**
 * @typedef {object} GridSettings
 * @property {boolean} enabled
 * @property {number} size Square size in map pixels.
 * @property {number} offsetX
 * @property {number} offsetY
 */

/**
 * A token placed on a map. Coordinates are the token's top-left corner in map pixels.
 * @typedef {{id: Id, tokenId: Id, x: number, y: number, hidden: boolean}} Placement
 */

/**
 * @typedef {OwnedRecord & {
 *   name: string,
 *   imageAssetId: Id | null,
 *   width: number,
 *   height: number,
 *   grid: GridSettings,
 *   locationId: Id | null,
 *   notes: Markdown,
 *   placements: Placement[],
 * }} BattleMap
 * `width` and `height` are the image's natural size in pixels; 0 until an image is set.
 */

/**
 * A binary file, such as a map or token image. Never kept in Pinia.
 * @typedef {OwnedRecord & {name: string, mime: string, blob: Blob}} Asset
 */

/** Owned record kinds, named after their stores and storage tables. */
export const OWNED_KINDS = ['sessions', 'players', 'npcs', 'organizations', 'locations', 'links', 'tokens', 'maps']
/** @typedef {'sessions' | 'players' | 'npcs' | 'organizations' | 'locations' | 'links' | 'tokens' | 'maps'} OwnedKind */

export const KIND_OF_ENTITY = {
	player: 'players',
	npc: 'npcs',
	organization: 'organizations',
	location: 'locations',
}
