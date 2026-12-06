import type { EntityType, Location, Npc, NpcRole, Organization, Player } from '@/domain/types'

export type EntityKind = 'players' | 'npcs' | 'organizations' | 'locations'

export type FieldDef =
  | { key: string; label: string; type: 'text'; hint?: string; placeholder?: string; cols?: number }
  | { key: string; label: string; type: 'markdown'; hint?: string; minHeight?: number }
  | { key: string; label: string; type: 'role'; cols?: number }
  | { key: string; label: string; type: 'parentLocation'; cols?: number }

export interface EntityConfig {
  kind: EntityKind
  type: EntityType
  nameLabel: string
  emptyHeadline: string
  emptyText: string
  fields: FieldDef[]
  /** The entity types offered as connection tabs, in order. */
  connections: EntityType[]
}

export const ENTITY_CONFIGS: Record<EntityKind, EntityConfig> = {
  players: {
    kind: 'players',
    type: 'player',
    nameLabel: 'Character name',
    emptyHeadline: 'Add the party',
    emptyText: 'Track each player character and how they connect to each other and to your NPCs.',
    fields: [
      { key: 'playerName', label: 'Played by', type: 'text', cols: 6 },
      { key: 'summary', label: 'Summary', type: 'text', placeholder: 'Half-elf Bard, level 3', cols: 6 },
      { key: 'description', label: 'Description', type: 'markdown', hint: 'Appearance, background, goals.' },
      { key: 'notes', label: 'DM notes', type: 'markdown', hint: 'Secrets, hooks and reminders. Only you see these.' },
    ],
    connections: ['player', 'npc', 'organization'],
  },
  npcs: {
    kind: 'npcs',
    type: 'npc',
    nameLabel: 'NPC name',
    emptyHeadline: 'Populate your world',
    emptyText: 'Antagonists, allies and everyone in between.',
    fields: [
      { key: 'role', label: 'Role', type: 'role', cols: 4 },
      { key: 'summary', label: 'Summary', type: 'text', placeholder: 'Harbor master, secretly a cultist', cols: 8 },
      { key: 'description', label: 'Description', type: 'markdown', hint: 'Appearance, manner, voice.' },
      { key: 'motivation', label: 'Motivation', type: 'markdown', hint: 'What they want, and what they fear.' },
      { key: 'notes', label: 'DM notes', type: 'markdown', hint: 'Secrets and stat block references.' },
    ],
    connections: ['player', 'npc', 'organization', 'location'],
  },
  organizations: {
    kind: 'organizations',
    type: 'organization',
    nameLabel: 'Organization name',
    emptyHeadline: 'Add factions and guilds',
    emptyText: 'Cults, guilds, noble houses: who they are, what they want and who belongs.',
    fields: [
      { key: 'summary', label: 'Summary', type: 'text', placeholder: 'Smugglers who run the night docks' },
      { key: 'description', label: 'Description', type: 'markdown' },
      { key: 'goals', label: 'Goals', type: 'markdown', hint: 'What the organization is working toward.' },
      { key: 'notes', label: 'DM notes', type: 'markdown' },
    ],
    connections: ['npc', 'player', 'location', 'organization'],
  },
  locations: {
    kind: 'locations',
    type: 'location',
    nameLabel: 'Location name',
    emptyHeadline: 'Map out your world',
    emptyText: 'Realms, cities, dungeons and taverns, nested inside each other.',
    fields: [
      { key: 'kind', label: 'Type', type: 'text', placeholder: 'City, dungeon, tavern…', cols: 4 },
      { key: 'parentId', label: 'Located in', type: 'parentLocation', cols: 8 },
      { key: 'summary', label: 'Summary', type: 'text' },
      { key: 'description', label: 'Description', type: 'markdown', hint: 'What the players see, hear and smell.' },
      { key: 'notes', label: 'DM notes', type: 'markdown', hint: 'Hidden doors, traps and treasure.' },
    ],
    connections: ['npc', 'organization', 'player', 'location'],
  },
}

export const ROLE_FILTERS: (NpcRole | 'all')[] = ['all', 'antagonist', 'ally', 'neutral']

export type EntityRecord = Player | Npc | Organization | Location

/** The parts of a players/NPCs/organizations/locations store that the shared entity screens use. */
export interface EntityStore {
  list: EntityRecord[]
  get(id: string | null | undefined): EntityRecord | undefined
  create(input: Record<string, unknown>): Promise<EntityRecord>
  update(id: string, patch: Record<string, unknown>): Promise<unknown>
}
