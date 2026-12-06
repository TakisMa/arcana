import { computed, ref, type Ref } from 'vue'
import { defineStore } from 'pinia'
import { createCampaign } from '@/domain/factories'
import { withPatch } from '@/domain/records'
import { OWNED_KINDS, type Campaign, type Id } from '@/domain/types'
import { normalizeName } from '@/domain/validation'
import { storage } from '@/services/storage'
import { useWorkspaceStore } from './workspace'

type CampaignFields = Pick<Campaign, 'name' | 'description'>

export const useCampaignsStore = defineStore('campaigns', () => {
  const records = ref(new Map<Id, Campaign>()) as Ref<Map<Id, Campaign>>
  const loaded = ref(false)

  /** Most recently changed first. */
  const list = computed(() => [...records.value.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)))

  function get(id: Id | null | undefined): Campaign | undefined {
    return id ? records.value.get(id) : undefined
  }

  async function load(): Promise<void> {
    const rows = await storage().campaigns.list()
    records.value = new Map(rows.map(row => [row.id, row]))
    loaded.value = true
  }

  async function create(input: CampaignFields): Promise<Campaign> {
    const campaign = createCampaign({ ...input, name: normalizeName(input.name) })
    await storage().campaigns.put(campaign)
    records.value.set(campaign.id, campaign)
    return campaign
  }

  async function update(id: Id, patch: Partial<CampaignFields>): Promise<Campaign> {
    const campaign = records.value.get(id)
    if (!campaign) throw new Error(`No campaign ${id}.`)
    const next = withPatch<Campaign>(
      campaign,
      patch.name === undefined ? patch : { ...patch, name: normalizeName(patch.name) },
    )
    await storage().campaigns.put(next)
    records.value.set(id, next)
    return next
  }

  /** Deletes the campaign with everything it owns, in one transaction. */
  async function remove(id: Id): Promise<void> {
    const db = storage()
    await db.transaction(async () => {
      await db.campaigns.remove([id])
      await Promise.all([...OWNED_KINDS.map(kind => db[kind].removeByOwner(id)), db.assets.removeByOwner(id)])
    })
    records.value.delete(id)
    const workspace = useWorkspaceStore()
    if (workspace.ownerId === id) workspace.close()
  }

  return { records, loaded, list, get, load, create, update, remove }
})
