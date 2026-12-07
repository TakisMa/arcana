import { describe, expect, it } from 'vitest'
import { useCampaignsStore } from '@/stores/campaigns'
import {
  useLinksStore,
  useLocationsStore,
  useMapsStore,
  useNpcsStore,
  usePlayersStore,
  useSessionsStore,
  useTokensStore,
} from '@/stores/records'
import { useWorkspaceStore } from '@/stores/workspace'
import { freshApp, reload } from './helpers'

async function openNewCampaign(name = 'The Sunken Crown') {
  const campaign = await useCampaignsStore().create({ name: `  ${name} `, description: '' })
  await useWorkspaceStore().open(campaign.id)
  return campaign
}

describe('campaigns store', () => {
  it('creates, renames and keeps campaigns across reloads', async () => {
    freshApp()
    const campaign = await openNewCampaign()
    expect(campaign.name).toBe('The Sunken Crown')
    await useCampaignsStore().update(campaign.id, { name: 'The Risen Crown' })

    reload()
    const campaigns = useCampaignsStore()
    await campaigns.load()
    expect(campaigns.list.map(c => c.name)).toEqual(['The Risen Crown'])
  })

  it('deletes a campaign with everything it owns and leaves other campaigns alone', async () => {
    const { storage } = freshApp()
    const other = await openNewCampaign('Other')
    await useNpcsStore().create({ name: 'Keep me' })
    const doomed = await openNewCampaign('Doomed')
    await useNpcsStore().create({ name: 'Vex' })
    await storage.assets.put({
      id: 'a1',
      ownerId: doomed.id,
      createdAt: '',
      updatedAt: '',
      name: 'x',
      mime: 'image/png',
      blob: new Blob(['x']),
    })

    await useCampaignsStore().remove(doomed.id)

    expect(useWorkspaceStore().ownerId).toBeNull()
    expect(useNpcsStore().list).toEqual([])
    expect(await storage.npcs.listByOwner(doomed.id)).toEqual([])
    expect(await storage.sessions.listByOwner(doomed.id)).toEqual([])
    expect(await storage.assets.list()).toEqual([])
    expect((await storage.npcs.listByOwner(other.id)).map(n => n.name)).toEqual(['Keep me'])
  })
})

describe('workspace store', () => {
  it('loads only the open campaign’s records', async () => {
    freshApp()
    const first = await openNewCampaign('First')
    await usePlayersStore().create({ name: 'Ari' })
    await openNewCampaign('Second')
    expect(usePlayersStore().list).toEqual([])
    await useWorkspaceStore().open(first.id)
    expect(usePlayersStore().list.map(p => p.name)).toEqual(['Ari'])
  })

  it('refuses to create records without an open campaign', async () => {
    freshApp()
    await expect(useNpcsStore().create({ name: 'Orphan' })).rejects.toThrow(/Open a campaign/)
  })

  it('deletes an NPC with its links and unlinks its token, in storage and in memory', async () => {
    const { storage } = freshApp()
    await openNewCampaign()
    const player = await usePlayersStore().create({ name: 'Ari' })
    const npc = await useNpcsStore().create({ name: 'Vex', role: 'antagonist' })
    await useLinksStore().connect({ type: 'player', id: player.id }, { type: 'npc', id: npc.id }, 'hunted by')
    const token = await useTokensStore().create({ name: 'Vex', linkedRef: { type: 'npc', id: npc.id } })

    await useWorkspaceStore().remove('npcs', npc.id)

    expect(useNpcsStore().list).toEqual([])
    expect(useLinksStore().list).toEqual([])
    expect(useTokensStore().get(token.id)?.linkedRef).toBeNull()
    expect(await storage.links.list()).toEqual([])
    expect((await storage.tokens.get(token.id))?.linkedRef).toBeNull()
  })

  it('lifts a deleted token off its maps', async () => {
    const { storage } = freshApp()
    await openNewCampaign()
    const token = await useTokensStore().create({ name: 'Goblin' })
    const map = await useMapsStore().create({
      name: 'Cave',
      placements: [{ id: 'pl', tokenId: token.id, x: 0, y: 0, hidden: false }],
    })
    await useWorkspaceStore().remove('tokens', token.id)
    expect(useMapsStore().get(map.id)?.placements).toEqual([])
    expect((await storage.maps.get(map.id))?.placements).toEqual([])
  })

  it('releases sub-locations of a deleted location', async () => {
    freshApp()
    await openNewCampaign()
    const locations = useLocationsStore()
    const city = await locations.create({ name: 'Highport' })
    const tavern = await locations.create({ name: 'The Gull', parentId: city.id })
    await useWorkspaceStore().remove('locations', city.id)
    expect(locations.get(tavern.id)?.parentId).toBeNull()
  })
})

describe('sessions store', () => {
  it('appends new sessions, derives numbers and reorders', async () => {
    freshApp()
    await openNewCampaign()
    const sessions = useSessionsStore()
    const zero = sessions.list[0]!
    await sessions.update(zero.id, { status: 'completed' })
    const one = await sessions.create({ title: 'Arrival' })
    const two = await sessions.create({ title: 'The Heist' })
    const three = await sessions.create({ title: 'Fallout' })
    expect(sessions.list.map(s => sessions.numbers.get(s.id))).toEqual([0, 1, 2, 3])

    await sessions.move(three.id, -1)
    expect(sessions.list.map(s => s.id)).toEqual([zero.id, one.id, three.id, two.id])
    await sessions.move(one.id, -1)
    await sessions.move(zero.id, 1)
    expect(sessions.list.map(s => s.id)).toEqual([zero.id, one.id, three.id, two.id])

    await useWorkspaceStore().remove('sessions', one.id)
    expect(sessions.numbers.get(three.id)).toBe(1)
  })
})

describe('Session Zero', () => {
  it('starts every new campaign and holds back further sessions until completed', async () => {
    freshApp()
    await openNewCampaign()
    const sessions = useSessionsStore()
    expect(sessions.list).toMatchObject([{ isZero: true, status: 'draft' }])
    await expect(sessions.create()).rejects.toThrow('Complete Session Zero')

    await sessions.update(sessions.list[0]!.id, { status: 'completed' })
    const one = await sessions.create()
    expect(sessions.numbers.get(one.id)).toBe(1)
  })

  it('no longer holds sessions back once deleted', async () => {
    freshApp()
    await openNewCampaign()
    const sessions = useSessionsStore()
    await useWorkspaceStore().remove('sessions', sessions.list[0]!.id)
    expect(sessions.canCreate).toBe(true)
  })
})

describe('links store', () => {
  it('ignores duplicate and self connections', async () => {
    freshApp()
    await openNewCampaign()
    const a = { type: 'player', id: 'a' } as const
    const b = { type: 'player', id: 'b' } as const
    const links = useLinksStore()
    expect(await links.connect(a, b, ' rivals ')).toMatchObject({ label: 'rivals' })
    expect(await links.connect(b, a)).toBeNull()
    expect(await links.connect(a, a)).toBeNull()
    expect(links.list).toHaveLength(1)
  })
})
