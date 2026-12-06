import { Dexie, type EntityTable } from 'dexie'
import type {
  Asset,
  BattleMap,
  Campaign,
  Link,
  Location,
  Npc,
  Organization,
  Player,
  Session,
  Token,
} from '@/domain/types'

export const DATABASE_NAME = 'arcana'

export type ArcanaDatabase = Dexie & {
  campaigns: EntityTable<Campaign, 'id'>
  sessions: EntityTable<Session, 'id'>
  players: EntityTable<Player, 'id'>
  npcs: EntityTable<Npc, 'id'>
  organizations: EntityTable<Organization, 'id'>
  locations: EntityTable<Location, 'id'>
  links: EntityTable<Link, 'id'>
  tokens: EntityTable<Token, 'id'>
  maps: EntityTable<BattleMap, 'id'>
  assets: EntityTable<Asset, 'id'>
}

/**
 * The schema history. Never edit a published version: add `version(n + 1)` with the new indexes and an `upgrade()`
 * that converts existing rows, plus a unit test that upgrades data written by version n.
 */
export function openDatabase(name = DATABASE_NAME): ArcanaDatabase {
  const db = new Dexie(name) as ArcanaDatabase
  db.version(1).stores({
    campaigns: 'id, name, updatedAt',
    sessions: 'id, ownerId',
    players: 'id, ownerId',
    npcs: 'id, ownerId, role',
    organizations: 'id, ownerId',
    locations: 'id, ownerId, parentId',
    links: 'id, ownerId, from.id, to.id',
    tokens: 'id, ownerId',
    maps: 'id, ownerId',
    assets: 'id, ownerId',
  })
  return db
}
