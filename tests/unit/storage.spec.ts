import { describe, expect, it } from 'vitest'
import { reactive } from 'vue'
import { createCampaign, createOwned } from '@/domain/factories'
import { plain } from '@/services/plain'
import { freshApp } from './helpers'

describe('plain', () => {
  it('removes Vue proxies at every depth and keeps blobs', () => {
    const blob = new Blob(['x'])
    const value = reactive({ a: { b: [{ c: 1 }] }, blob })
    const copy = plain(value)
    expect(copy).toEqual({ a: { b: [{ c: 1 }] }, blob })
    expect(copy.blob).toBe(blob)
    expect(() => structuredClone(copy)).not.toThrow()
  })
})

describe('Dexie storage', () => {
  it('saves records, including ones that came from reactive state', async () => {
    const { storage } = freshApp()
    const map = reactive(
      createOwned('maps', 'c1', { name: 'Docks', placements: [{ id: 'p', tokenId: 't', x: 1, y: 2, hidden: false }] }),
    )
    await storage.maps.put(map)
    expect(await storage.maps.get(map.id)).toEqual(plain(map))
  })

  it('lists and removes by owner', async () => {
    const { storage } = freshApp()
    await storage.npcs.putMany([
      createOwned('npcs', 'c1', { name: 'A' }),
      createOwned('npcs', 'c1', { name: 'B' }),
      createOwned('npcs', 'c2', { name: 'C' }),
    ])
    expect((await storage.npcs.listByOwner('c1')).map(n => n.name).sort()).toEqual(['A', 'B'])
    await storage.npcs.removeByOwner('c1')
    expect((await storage.npcs.list()).map(n => n.name)).toEqual(['C'])
  })

  it('rolls back every write of a failed transaction', async () => {
    const { storage } = freshApp()
    const campaign = createCampaign({ name: 'Kept' })
    await storage.campaigns.put(campaign)
    await expect(
      storage.transaction(async () => {
        await storage.campaigns.remove([campaign.id])
        await storage.npcs.put(createOwned('npcs', campaign.id, { name: 'Lost' }))
        throw new Error('boom')
      }),
    ).rejects.toThrow('boom')
    expect(await storage.campaigns.get(campaign.id)).toBeDefined()
    expect(await storage.npcs.list()).toEqual([])
  })

  it('stores binary assets', async () => {
    const { storage } = freshApp()
    const asset = {
      id: 'a1',
      ownerId: 'c1',
      createdAt: '',
      updatedAt: '',
      name: 'map.png',
      mime: 'image/png',
      blob: new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' }),
    }
    await storage.assets.put(asset)
    const stored = await storage.assets.get('a1')
    expect(stored?.name).toBe('map.png')
    expect(stored?.blob.size).toBe(3)
  })

  it('clears everything', async () => {
    const { storage } = freshApp()
    await storage.campaigns.put(createCampaign({ name: 'X' }))
    await storage.clear()
    expect(await storage.campaigns.list()).toEqual([])
  })
})
