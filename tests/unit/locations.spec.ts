import { describe, expect, it } from 'vitest'
import { createOwned } from '@/domain/factories'
import { ancestry, descendantIds, possibleParents } from '@/domain/locations'
import { matchesQuery } from '@/domain/search'

function world() {
  const realm = createOwned('locations', 'c', { name: 'Realm' })
  const city = createOwned('locations', 'c', { name: 'Highport', parentId: realm.id })
  const tavern = createOwned('locations', 'c', { name: 'The Gull', parentId: city.id })
  const cave = createOwned('locations', 'c', { name: 'Cave' })
  return { realm, city, tavern, cave, all: [realm, city, tavern, cave] }
}

describe('locations', () => {
  it('finds every place inside a location', () => {
    const { realm, city, tavern, all } = world()
    expect(descendantIds(all, realm.id)).toEqual(new Set([city.id, tavern.id]))
    expect(descendantIds(all, tavern.id).size).toBe(0)
  })

  it('never offers a location, or a place inside it, as its own parent', () => {
    const { realm, city, cave, all } = world()
    expect(possibleParents(all, city.id).map(l => l.id)).toEqual([realm.id, cave.id])
  })

  it('lists enclosing locations outermost first', () => {
    const { realm, city, tavern, all } = world()
    expect(ancestry(all, tavern.id).map(l => l.id)).toEqual([realm.id, city.id])
  })

  it('survives cycles in stored data', () => {
    const a = createOwned('locations', 'c', { name: 'A' })
    const b = createOwned('locations', 'c', { name: 'B', parentId: a.id })
    a.parentId = b.id
    expect(ancestry([a, b], a.id).map(l => l.name)).toEqual(['B'])
    expect(descendantIds([a, b], a.id)).toEqual(new Set([b.id]))
  })
})

describe('matchesQuery', () => {
  it('ignores case and accents, in any script', () => {
    expect(matchesQuery('Zénon the Wise', 'zenon')).toBe(true)
    expect(matchesQuery('Ζήνων', 'ζηνων')).toBe(true)
    expect(matchesQuery('Vex', '')).toBe(true)
    expect(matchesQuery('Vex', 'rook')).toBe(false)
  })
})
