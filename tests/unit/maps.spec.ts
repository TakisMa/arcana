import { describe, expect, it } from 'vitest'
import { CREATURE_SIZES, isLightColor, mapsUsingToken, sizeTitle, tokenInitial } from '@/domain/tokens'
import { createOwned } from '@/domain/factories'
import { freeSpot } from '@/domain/grid'
import { useCampaignsStore } from '@/stores/campaigns'
import { imageProblem } from '@/stores/images'
import { useMapsStore, useTokensStore } from '@/stores/records'
import { useWorkspaceStore } from '@/stores/workspace'
import { freshApp, reload } from './helpers'

const png = (text = 'map') => new Blob([text], { type: 'image/png' })

async function openCampaign() {
  const campaign = await useCampaignsStore().create({ name: 'Ashen Vale', description: '' })
  await useWorkspaceStore().open(campaign.id)
  return campaign
}

describe('token rules', () => {
  it('names D&D creature sizes', () => {
    expect(CREATURE_SIZES.map(size => size.squares)).toEqual([0.5, 1, 2, 3, 4])
    expect(sizeTitle(2)).toBe('Large')
    expect(sizeTitle(6)).toBe('6 squares')
  })

  it('picks readable text for a token color', () => {
    expect(isLightColor('#ffffff')).toBe(true)
    expect(isLightColor('#f5d76e')).toBe(true)
    expect(isLightColor('#121016')).toBe(false)
    expect(isLightColor('#b48cf0')).toBe(true)
    expect(isLightColor('#5b2a86')).toBe(false)
    expect(isLightColor('not a color')).toBe(false)
  })

  it('takes the whole first character of any script', () => {
    expect(tokenInitial('  Ωmega')).toBe('Ω')
    expect(tokenInitial('𝔊oblin')).toBe('𝔊')
    expect(tokenInitial('')).toBe('?')
  })

  it('finds the maps a token is placed on', () => {
    const map = createOwned('maps', 'c', {
      placements: [
        { id: 'p1', tokenId: 't', x: 0, y: 0, hidden: false },
        { id: 'p2', tokenId: 't', x: 70, y: 0, hidden: false },
      ],
    })
    const empty = createOwned('maps', 'c')
    expect(mapsUsingToken('t', [map, empty])).toEqual([{ map, count: 2 }])
  })

  it('accepts images only', () => {
    expect(imageProblem(png())).toBeNull()
    expect(imageProblem(new Blob(['x'], { type: 'text/plain' }))).toMatch(/image file/)
  })
})

describe('tokens store', () => {
  it('sets, replaces and removes a token image, deleting the replaced asset', async () => {
    const { storage } = freshApp()
    await openCampaign()
    const tokens = useTokensStore()
    const token = await tokens.create({ name: 'Goblin' })

    await tokens.setImage(token.id, png('first'))
    const first = tokens.get(token.id)!.imageAssetId!
    expect(await storage.assets.get(first)).toBeDefined()

    await tokens.setImage(token.id, png('second'))
    const second = tokens.get(token.id)!.imageAssetId!
    expect(second).not.toBe(first)
    expect(await storage.assets.get(first)).toBeUndefined()

    await tokens.setImage(token.id, null)
    expect(tokens.get(token.id)!.imageAssetId).toBeNull()
    expect(await storage.assets.get(second)).toBeUndefined()
  })

  it('refuses a file that is not an image and keeps the old one', async () => {
    freshApp()
    await openCampaign()
    const tokens = useTokensStore()
    const token = await tokens.create({ name: 'Goblin' })
    await tokens.setImage(token.id, png())
    const kept = tokens.get(token.id)!.imageAssetId
    await expect(tokens.setImage(token.id, new Blob(['x'], { type: 'text/plain' }))).rejects.toThrow(/image file/)
    expect(tokens.get(token.id)!.imageAssetId).toBe(kept)
  })
})

describe('maps store', () => {
  it('stores the image with its size', async () => {
    const { storage } = freshApp()
    await openCampaign()
    const maps = useMapsStore()
    const map = await maps.create({ name: 'Crypt' })
    await maps.setImage(map.id, png(), { width: 1400, height: 700 })
    const saved = maps.get(map.id)!
    expect(saved).toMatchObject({ width: 1400, height: 700 })
    expect((await storage.assets.get(saved.imageAssetId!))?.ownerId).toBe(map.ownerId)
  })

  it('places, moves, hides and removes tokens, and keeps them across reloads', async () => {
    freshApp()
    const campaign = await openCampaign()
    const maps = useMapsStore()
    const token = await useTokensStore().create({ name: 'Goblin' })
    const map = await maps.create({ name: 'Crypt' })

    const a = await maps.place(map.id, token.id, { x: 70, y: 70 })
    const b = await maps.place(map.id, token.id, { x: 140, y: 70 })
    await maps.movePlacement(map.id, a.id, { x: 210, y: 280 })
    await maps.setPlacementHidden(map.id, b.id, true)
    await maps.updateGrid(map.id, { size: 50 })

    reload()
    await useWorkspaceStore().open(campaign.id)
    const loaded = useMapsStore().get(map.id)!
    expect(loaded.grid).toEqual({ enabled: true, size: 50, offsetX: 0, offsetY: 0 })
    expect(loaded.placements).toEqual([
      { id: a.id, tokenId: token.id, x: 210, y: 280, hidden: false },
      { id: b.id, tokenId: token.id, x: 140, y: 70, hidden: true },
    ])

    await useMapsStore().removePlacement(map.id, a.id)
    expect(
      useMapsStore()
        .get(map.id)!
        .placements.map(p => p.id),
    ).toEqual([b.id])
  })

  it('takes a deleted token off every map', async () => {
    freshApp()
    await openCampaign()
    const maps = useMapsStore()
    const tokens = useTokensStore()
    const goblin = await tokens.create({ name: 'Goblin' })
    const ogre = await tokens.create({ name: 'Ogre' })
    const map = await maps.create({ name: 'Crypt' })
    await maps.place(map.id, goblin.id, { x: 0, y: 0 })
    await maps.place(map.id, ogre.id, { x: 70, y: 0 })

    await useWorkspaceStore().remove('tokens', goblin.id)
    expect(maps.get(map.id)!.placements.map(p => p.tokenId)).toEqual([ogre.id])
  })
})

describe('free spots for new tokens', () => {
  const grid = { enabled: true, size: 70, offsetX: 0, offsetY: 0 }

  it('keeps the start when it is free', () => {
    expect(freeSpot({ x: 140, y: 140 }, 70, [], grid, 700, 700)).toEqual({ x: 140, y: 140 })
  })

  it('moves to the nearest free square around taken ones', () => {
    const taken = [{ x: 140, y: 140, extent: 70 }]
    expect(freeSpot({ x: 140, y: 140 }, 70, taken, grid, 700, 700)).toEqual({ x: 70, y: 70 })
  })

  it('accounts for large tokens and the map edge', () => {
    const taken = [{ x: 0, y: 0, extent: 140 }]
    // The squares up and left of the start are off the map; the 2×2 token blocks (70, 0) and (0, 70).
    expect(freeSpot({ x: 0, y: 0 }, 70, taken, grid, 700, 700)).toEqual({ x: 140, y: 0 })
  })

  it('falls back to the start when the map is full', () => {
    const taken = [{ x: 0, y: 0, extent: 140 }]
    expect(freeSpot({ x: 0, y: 0 }, 70, taken, grid, 140, 140)).toEqual({ x: 0, y: 0 })
  })
})
