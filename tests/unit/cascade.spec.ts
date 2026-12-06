import { describe, expect, it } from 'vitest'
import { planDeletion, type OwnerSnapshot } from '@/domain/cascade'
import { createOwned } from '@/domain/factories'

const OWNER = 'c1'

function snapshot(): OwnerSnapshot & { ids: Record<string, string> } {
  const player = createOwned('players', OWNER, { name: 'Ari' })
  const npc = createOwned('npcs', OWNER, { name: 'Vex', role: 'antagonist' })
  const city = createOwned('locations', OWNER, { name: 'Highport' })
  const tavern = createOwned('locations', OWNER, { name: 'The Gull', parentId: city.id })
  const playerToken = createOwned('tokens', OWNER, { name: 'Ari', linkedRef: { type: 'player', id: player.id } })
  const npcToken = createOwned('tokens', OWNER, {
    name: 'Vex',
    imageAssetId: 'asset-token',
    linkedRef: { type: 'npc', id: npc.id },
  })
  const map = createOwned('maps', OWNER, {
    name: 'Docks',
    imageAssetId: 'asset-map',
    locationId: city.id,
    placements: [
      { id: 'pl1', tokenId: npcToken.id, x: 0, y: 0, hidden: false },
      { id: 'pl2', tokenId: playerToken.id, x: 70, y: 0, hidden: false },
    ],
  })
  const links = [
    createOwned('links', OWNER, { from: { type: 'player', id: player.id }, to: { type: 'npc', id: npc.id } }),
    createOwned('links', OWNER, { from: { type: 'npc', id: npc.id }, to: { type: 'location', id: city.id } }),
  ]
  return {
    sessions: [],
    players: [player],
    npcs: [npc],
    organizations: [],
    locations: [city, tavern],
    links,
    tokens: [playerToken, npcToken],
    maps: [map],
    ids: { player: player.id, npc: npc.id, city: city.id, tavern: tavern.id, npcToken: npcToken.id, map: map.id },
  }
}

describe('planDeletion', () => {
  it('removes an NPC with its links and unlinks its token', () => {
    const data = snapshot()
    const plan = planDeletion('npcs', data.ids.npc!, data)
    expect(plan.remove.npcs).toEqual([data.ids.npc])
    expect(plan.remove.links).toEqual(data.links.map(l => l.id))
    expect(plan.update.tokens).toEqual([{ id: data.ids.npcToken, patch: { linkedRef: null } }])
    expect(plan.assets).toEqual([])
  })

  it('releases sub-locations and maps of a deleted location', () => {
    const data = snapshot()
    const plan = planDeletion('locations', data.ids.city!, data)
    expect(plan.update.locations).toEqual([{ id: data.ids.tavern, patch: { parentId: null } }])
    expect(plan.update.maps).toEqual([{ id: data.ids.map, patch: { locationId: null } }])
    expect(plan.remove.links).toHaveLength(1)
  })

  it('lifts a deleted token off every map and deletes its image', () => {
    const data = snapshot()
    const plan = planDeletion('tokens', data.ids.npcToken!, data)
    expect(plan.update.maps?.[0]?.patch.placements?.map(p => p.id)).toEqual(['pl2'])
    expect(plan.assets).toEqual(['asset-token'])
  })

  it('deletes a map image with the map', () => {
    const data = snapshot()
    expect(planDeletion('maps', data.ids.map!, data).assets).toEqual(['asset-map'])
  })

  it('deletes a session alone', () => {
    const data = snapshot()
    expect(planDeletion('sessions', 's1', data)).toEqual({ remove: { sessions: ['s1'] }, update: {}, assets: [] })
  })
})
