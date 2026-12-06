import { describe, expect, it } from 'vitest'
import { createCampaign, createOwned } from '@/domain/factories'
import { clampToMap, snapToGrid, tokenExtent } from '@/domain/grid'
import { newId } from '@/domain/ids'
import { connectionsOfType, isConnected, npcConnections, otherEnd, playerConnections } from '@/domain/links'
import { displayNumbers, moveItem, nextOrder, sortByOrder } from '@/domain/ordering'
import { withPatch } from '@/domain/records'
import type { GridSettings, Link } from '@/domain/types'
import { byName, requiredName } from '@/domain/validation'

const OWNER = 'campaign-1'

function session(id: string, order: number, createdAt = '2026-01-01T00:00:00.000Z') {
  return { id, order, createdAt }
}

function link(from: Link['from'], to: Link['to']): Link {
  return createOwned('links', OWNER, { from, to })
}

describe('ids', () => {
  it('creates distinct UUIDs', () => {
    const ids = new Set(Array.from({ length: 100 }, newId))
    expect(ids.size).toBe(100)
    expect([...ids][0]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  })
})

describe('factories', () => {
  it('fills defaults and keeps the input', () => {
    const npc = createOwned('npcs', OWNER, { name: 'Vex' })
    expect(npc).toMatchObject({ ownerId: OWNER, name: 'Vex', role: 'neutral', notes: '' })
    expect(npc.createdAt).toBe(npc.updatedAt)
  })

  it('never lets input override identity or owner', () => {
    const npc = createOwned('npcs', OWNER, { id: 'forged', ownerId: 'other' } as never)
    expect(npc.id).not.toBe('forged')
    expect(npc.ownerId).toBe(OWNER)
  })

  it('creates campaigns', () => {
    expect(createCampaign({ name: 'The Sunken Crown' })).toMatchObject({ name: 'The Sunken Crown', coverAssetId: null })
  })
})

describe('withPatch', () => {
  it('applies a patch, keeps identity and refreshes updatedAt', () => {
    const npc = { ...createOwned('npcs', OWNER, { name: 'Vex' }), updatedAt: '2000-01-01T00:00:00.000Z' }
    const next = withPatch(npc, { name: 'Vex the Grey', id: 'x', ownerId: 'y' } as never)
    expect(next).toMatchObject({ id: npc.id, ownerId: OWNER, name: 'Vex the Grey' })
    expect(next.updatedAt > npc.updatedAt).toBe(true)
  })
})

describe('validation', () => {
  it('requires a non-blank name of reasonable length', () => {
    expect(requiredName('  ')).toBe('Enter a name.')
    expect(requiredName('x'.repeat(201))).toMatch(/200 characters/)
    expect(requiredName(' Ζήνων ')).toBe(true)
  })

  it('sorts names case-insensitively and numerically', () => {
    const names = ['b', 'Goblin 10', 'A', 'Goblin 2'].sort(byName<string>(n => n, 'en'))
    expect(names).toEqual(['A', 'b', 'Goblin 2', 'Goblin 10'])
  })
})

describe('ordering', () => {
  const items = [session('c', 3), session('a', 1), session('b', 2)]

  it('sorts and numbers by order', () => {
    expect(sortByOrder(items).map(i => i.id)).toEqual(['a', 'b', 'c'])
    expect([...displayNumbers(items)]).toEqual([
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ])
    expect(nextOrder(items)).toBe(4)
    expect(nextOrder([])).toBe(1)
  })

  it('breaks order ties by creation time', () => {
    const tied = [session('late', 1, '2026-02-01T00:00:00Z'), session('early', 1, '2026-01-01T00:00:00Z')]
    expect(sortByOrder(tied).map(i => i.id)).toEqual(['early', 'late'])
  })

  it('moves an item and reports only changed orders', () => {
    expect([...moveItem(items, 'c', -1)]).toEqual([
      ['c', 2],
      ['b', 3],
    ])
    expect(moveItem(items, 'a', -1).size).toBe(0)
    expect(moveItem(items, 'c', 1).size).toBe(0)
  })
})

describe('links', () => {
  const p1 = { type: 'player', id: 'p1' } as const
  const p2 = { type: 'player', id: 'p2' } as const
  const n1 = { type: 'npc', id: 'n1' } as const
  const o1 = { type: 'organization', id: 'o1' } as const
  const links = [link(p1, p2), link(n1, p1), link(p2, n1), link(n1, o1)]

  it('finds player and NPC connections in both directions', () => {
    expect(playerConnections(links, 'p1').map(l => otherEnd(l, p1))).toEqual([p2])
    expect(npcConnections(links, 'p1').map(l => otherEnd(l, p1))).toEqual([n1])
    expect(connectionsOfType(links, n1, 'organization')).toHaveLength(1)
  })

  it('detects existing connections either way round', () => {
    expect(isConnected(links, p2, p1)).toBe(true)
    expect(isConnected(links, p1, o1)).toBe(false)
  })
})

describe('grid', () => {
  const grid: GridSettings = { enabled: true, size: 50, offsetX: 10, offsetY: 0 }

  it('snaps to the nearest intersection, honoring the offset', () => {
    expect(snapToGrid({ x: 34, y: 76 }, grid)).toEqual({ x: 10, y: 100 })
    expect(snapToGrid({ x: 36, y: 74 }, grid)).toEqual({ x: 60, y: 50 })
  })

  it('only rounds when the grid is off', () => {
    expect(snapToGrid({ x: 34.4, y: 76.6 }, { ...grid, enabled: false })).toEqual({ x: 34, y: 77 })
  })

  it('keeps tokens on the map', () => {
    expect(clampToMap({ x: -5, y: 990 }, 50, 1000, 1000)).toEqual({ x: 0, y: 950 })
    expect(tokenExtent(2, grid)).toBe(100)
  })
})
