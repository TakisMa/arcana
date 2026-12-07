import { describe, expect, it } from 'vitest'
import { BACKUP_FORMAT_VERSION, backupFileName, readBackup, withNewIds } from '@/domain/backup'
import { createCampaign } from '@/domain/factories'
import { useCampaignsStore } from '@/stores/campaigns'
import {
  useLinksStore,
  useLocationsStore,
  useMapsStore,
  useNpcsStore,
  usePlayersStore,
  useTokensStore,
} from '@/stores/records'
import { useWorkspaceStore } from '@/stores/workspace'
import { freshApp, reload } from './helpers'

/** A campaign touching every kind of record and reference, with Unicode content. */
async function buildCampaign() {
  const campaign = await useCampaignsStore().create({ name: 'Κρύπτη του Δράκου 🐉', description: 'Ünïcödé **notes**' })
  await useWorkspaceStore().open(campaign.id)
  const player = await usePlayersStore().create({ name: 'Ari' })
  const npc = await useNpcsStore().create({ name: 'Vex', role: 'antagonist' })
  const city = await useLocationsStore().create({ name: 'Calder' })
  const keep = await useLocationsStore().create({ name: 'Keep', parentId: city.id })
  await useLinksStore().connect({ type: 'player', id: player.id }, { type: 'npc', id: npc.id }, 'Rival')
  const token = await useTokensStore().create({ name: 'Vex', linkedRef: { type: 'npc', id: npc.id } })
  await useTokensStore().setImage(token.id, new Blob([new Uint8Array([1, 2, 3, 250])], { type: 'image/png' }))
  const map = await useMapsStore().create({ name: 'Keep map', locationId: keep.id })
  await useMapsStore().setImage(map.id, new Blob(['map'], { type: 'image/png' }), { width: 700, height: 700 })
  await useMapsStore().place(map.id, token.id, { x: 70, y: 140 })
  return { campaign, player, npc, city, keep, token, map }
}

const asFile = (blob: Blob) => new Blob([blob], { type: 'application/json' })

describe('backup', () => {
  it('restores a campaign exactly, images included, after the original is deleted', async () => {
    const { storage } = freshApp()
    const built = await buildCampaign()
    const campaigns = useCampaignsStore()
    const { blob } = await campaigns.exportBackup([built.campaign.id])
    const file = JSON.parse(await blob.text())
    expect(file.formatVersion).toBe(BACKUP_FORMAT_VERSION)

    const before = await (await import('@/services/backup')).exportCampaigns(storage, [built.campaign.id])
    await campaigns.remove(built.campaign.id)
    expect(await storage.tokens.list()).toEqual([])

    const result = await campaigns.importBackup(asFile(blob))
    expect(result).toEqual({ campaignIds: [built.campaign.id], copies: 0 })
    const after = await (await import('@/services/backup')).exportCampaigns(storage, [built.campaign.id])
    expect({ ...after, exportedAt: '' }).toEqual({ ...before, exportedAt: '' })

    const token = await storage.tokens.get(built.token.id)
    const image = await storage.assets.get(token!.imageAssetId!)
    expect([...new Uint8Array(await image!.blob.arrayBuffer())]).toEqual([1, 2, 3, 250])
    expect(image!.blob.type).toBe('image/png')
  })

  it('imports a campaign that is already here as a separate copy with every reference remapped', async () => {
    const { storage } = freshApp()
    const built = await buildCampaign()
    const campaigns = useCampaignsStore()
    const { blob } = await campaigns.exportBackup()
    const { campaignIds, copies } = await campaigns.importBackup(asFile(blob))
    expect(copies).toBe(1)
    const copyId = campaignIds[0]!
    expect(copyId).not.toBe(built.campaign.id)
    expect(campaigns.list).toHaveLength(2)
    expect(campaigns.get(copyId)!.name).toBe('Κρύπτη του Δράκου 🐉')

    reload()
    await useWorkspaceStore().open(copyId)
    const [npc] = useNpcsStore().list
    const [player] = usePlayersStore().list
    const keep = useLocationsStore().list.find(l => l.name === 'Keep')!
    const city = useLocationsStore().list.find(l => l.name === 'Calder')!
    const [token] = useTokensStore().list
    const [map] = useMapsStore().list
    const [link] = useLinksStore().list
    expect(npc!.id).not.toBe(built.npc.id)
    expect(keep.parentId).toBe(city.id)
    expect(link!.from).toEqual({ type: 'player', id: player!.id })
    expect(link!.to).toEqual({ type: 'npc', id: npc!.id })
    expect(token!.linkedRef).toEqual({ type: 'npc', id: npc!.id })
    expect(map!.locationId).toBe(keep.id)
    expect(map!.placements[0]!.tokenId).toBe(token!.id)
    expect((await storage.assets.get(token!.imageAssetId!))?.ownerId).toBe(copyId)
    expect(token!.imageAssetId).not.toBe(built.token.imageAssetId)

    // The original is untouched.
    expect((await storage.tokens.get(built.token.id))?.ownerId).toBe(built.campaign.id)
  })

  it('refuses files that are not backups or are too new, and changes nothing', async () => {
    const { storage } = freshApp()
    const campaigns = useCampaignsStore()
    const json = (value: unknown) => new Blob([JSON.stringify(value)])
    await expect(campaigns.importBackup(new Blob(['not json']))).rejects.toThrow('not an Arcana backup')
    await expect(campaigns.importBackup(json({ hello: 1 }))).rejects.toThrow('not an Arcana backup')
    await expect(
      campaigns.importBackup(
        json({ format: 'arcana-backup', formatVersion: BACKUP_FORMAT_VERSION + 1, campaigns: [] }),
      ),
    ).rejects.toThrow('newer version')
    const damagedImage = {
      format: 'arcana-backup',
      formatVersion: 1,
      campaigns: [{ campaign: { id: 'c1', name: 'Broken' }, assets: [{ id: 'a', mime: 'image/png', data: '%%%' }] }],
    }
    await expect(campaigns.importBackup(json(damagedImage))).rejects.toThrow('damaged')
    expect(await storage.campaigns.list()).toEqual([])
  })

  it('fills in fields that older or hand-edited files leave out', () => {
    const backup = readBackup({
      format: 'arcana-backup',
      formatVersion: 1,
      campaigns: [{ campaign: { id: 'c1', name: 'Old' }, records: { npcs: [{ id: 'n1', name: 'Vex' }] } }],
    })
    const [bundle] = backup.campaigns
    expect(bundle!.campaign).toMatchObject({ id: 'c1', name: 'Old', description: '', coverAssetId: null })
    expect(bundle!.records.npcs[0]).toMatchObject({ id: 'n1', ownerId: 'c1', name: 'Vex', role: 'neutral', notes: '' })
    expect(bundle!.records.sessions).toEqual([])
  })

  it('gives version 1 sessions a status from their play date', () => {
    const backup = readBackup({
      format: 'arcana-backup',
      formatVersion: 1,
      campaigns: [
        {
          campaign: { id: 'c1', name: 'Old' },
          records: { sessions: [{ id: 's1', playedOn: '2026-03-14' }, { id: 's2' }] },
        },
      ],
    })
    expect(backup.campaigns[0]!.records.sessions).toMatchObject([
      { id: 's1', status: 'completed', isZero: false },
      { id: 's2', status: 'draft', isZero: false },
    ])
  })

  it('drops references to records the file does not contain when copying', () => {
    const backup = readBackup({
      format: 'arcana-backup',
      formatVersion: 1,
      campaigns: [
        {
          campaign: { id: 'c1', name: 'Partial' },
          records: {
            maps: [{ id: 'm1', name: 'M', locationId: 'gone', placements: [{ id: 'p', tokenId: 'gone', x: 0, y: 0 }] }],
          },
        },
      ],
    })
    const copy = withNewIds(backup.campaigns[0]!)
    expect(copy.records.maps[0]).toMatchObject({ locationId: null, placements: [] })
  })

  it('names backup files by date and campaign', () => {
    const date = new Date(2026, 2, 4)
    const one = createCampaign({ name: 'Crypt: Part 1/2' })
    expect(backupFileName([one], date)).toBe('arcana-Crypt Part 1 2-2026-03-04.json')
    expect(backupFileName([one, one], date)).toBe('arcana-campaigns-2026-03-04.json')
  })
})
