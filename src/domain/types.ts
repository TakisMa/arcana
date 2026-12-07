/**
 * The data model. Records reference each other by ID only. Stored dates are ISO 8601 strings; rich-text fields are
 * Markdown strings. Nothing here may import Vue, storage or the DOM.
 */

export type Id = string
/** ISO 8601 timestamp, for example `2026-12-06T21:00:00.000Z`. */
export type Timestamp = string
/** Calendar date without a time, `YYYY-MM-DD`. */
export type CalendarDate = string
/** Markdown produced by the rich-text editor. */
export type Markdown = string

export interface BaseRecord {
  id: Id
  createdAt: Timestamp
  updatedAt: Timestamp
}

/** A record owned by a campaign (and, later, by a one-shot adventure). */
export interface OwnedRecord extends BaseRecord {
  ownerId: Id
}

export interface Campaign extends BaseRecord {
  name: string
  description: Markdown
  coverAssetId: Id | null
}

export const SESSION_STATUSES = ['draft', 'ready', 'completed'] as const
export type SessionStatus = (typeof SESSION_STATUSES)[number]

export interface Session extends OwnedRecord {
  title: string
  /** Sort key. The displayed session number is derived from the order, never stored. */
  order: number
  description: Markdown
  summary: Markdown
  generalNotes: Markdown
  plot: Markdown
  playedOn: CalendarDate | null
  status: SessionStatus
  /** The campaign's Session Zero: numbered 0 and always first. */
  isZero: boolean
}

export interface Player extends OwnedRecord {
  /** The character's name. */
  name: string
  /** The person who plays the character. */
  playerName: string
  /** One line, for example "Half-elf Bard, level 3". */
  summary: string
  description: Markdown
  notes: Markdown
}

export const NPC_ROLES = ['antagonist', 'ally', 'neutral'] as const
export type NpcRole = (typeof NPC_ROLES)[number]

export interface Npc extends OwnedRecord {
  name: string
  role: NpcRole
  summary: string
  description: Markdown
  motivation: Markdown
  notes: Markdown
}

export interface Organization extends OwnedRecord {
  name: string
  summary: string
  description: Markdown
  goals: Markdown
  notes: Markdown
}

export interface Location extends OwnedRecord {
  name: string
  /** Free text such as "City", "Dungeon" or "Tavern". */
  kind: string
  summary: string
  description: Markdown
  notes: Markdown
  /** The location this one lies within, for example a tavern inside a city. */
  parentId: Id | null
}

/** Record kinds that can be either end of a Link. */
export const ENTITY_TYPES = ['player', 'npc', 'organization', 'location'] as const
export type EntityType = (typeof ENTITY_TYPES)[number]

export interface EntityRef {
  type: EntityType
  id: Id
}

/** A relationship between two entities, such as "rivals", "owes a debt to" or "member of". */
export interface Link extends OwnedRecord {
  from: EntityRef
  to: EntityRef
  label: string
  notes: Markdown
}

export interface Token extends OwnedRecord {
  name: string
  /** Theme-independent hex color used when the token has no image. */
  color: string
  /** Footprint in grid squares (1 = Medium, 2 = Large, …). */
  size: number
  imageAssetId: Id | null
  /** The player or NPC this token stands for, if any. */
  linkedRef: EntityRef | null
}

export interface GridSettings {
  enabled: boolean
  /** Square size in map pixels. */
  size: number
  offsetX: number
  offsetY: number
}

/** A token placed on a map. Coordinates are the token's top-left corner in map pixels. */
export interface Placement {
  id: Id
  tokenId: Id
  x: number
  y: number
  hidden: boolean
}

export interface BattleMap extends OwnedRecord {
  name: string
  imageAssetId: Id | null
  /** Natural size of the image in pixels; 0 until an image is set. */
  width: number
  height: number
  grid: GridSettings
  locationId: Id | null
  notes: Markdown
  placements: Placement[]
}

/** A binary file, such as a map or token image. Never kept in Pinia. */
export interface Asset extends OwnedRecord {
  name: string
  mime: string
  blob: Blob
}

/** Owned record kinds, named after their stores and storage tables. */
export interface OwnedRecordByKind {
  sessions: Session
  players: Player
  npcs: Npc
  organizations: Organization
  locations: Location
  links: Link
  tokens: Token
  maps: BattleMap
}
export type OwnedKind = keyof OwnedRecordByKind
export const OWNED_KINDS: readonly OwnedKind[] = [
  'sessions',
  'players',
  'npcs',
  'organizations',
  'locations',
  'links',
  'tokens',
  'maps',
]

/** The fields a caller may set: everything except identity, owner and timestamps. */
export type FieldsOf<K extends OwnedKind> = Omit<OwnedRecordByKind[K], keyof OwnedRecord>

export const KIND_OF_ENTITY: Record<EntityType, OwnedKind> = {
  player: 'players',
  npc: 'npcs',
  organization: 'organizations',
  location: 'locations',
}
