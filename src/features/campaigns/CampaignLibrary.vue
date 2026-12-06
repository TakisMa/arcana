<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { mdiBookOpenPageVariant, mdiDelete, mdiDotsVertical, mdiDownload, mdiPencil, mdiPlus, mdiUpload } from '@mdi/js'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import FilePicker from '@/components/FilePicker.vue'
import NameDialog from '@/components/NameDialog.vue'
import { downloadBlob } from '@/composables/download'
import { formatDate } from '@/composables/format'
import type { Campaign } from '@/domain/types'
import { excerpt } from '@/domain/text'
import { useCampaignsStore } from '@/stores/campaigns'
import { useUiStore } from '@/stores/ui'

const campaigns = useCampaignsStore()
const ui = useUiStore()
const router = useRouter()

const creating = ref(false)
const newDescription = ref('')
const renaming = ref<Campaign | null>(null)
const renameOpen = ref(false)
const deleting = ref<Campaign | null>(null)
const deleteOpen = ref(false)

function startCreate() {
  newDescription.value = ''
  creating.value = true
}

async function create(name: string) {
  const campaign = await campaigns.create({ name, description: newDescription.value.trim() })
  await router.push({ name: 'overview', params: { campaignId: campaign.id } })
}

function startRename(campaign: Campaign) {
  renaming.value = campaign
  renameOpen.value = true
}

async function rename(name: string) {
  if (renaming.value) await campaigns.update(renaming.value.id, { name })
}

function startDelete(campaign: Campaign) {
  deleting.value = campaign
  deleteOpen.value = true
}

async function exportBackup(campaign?: Campaign) {
  try {
    const { blob, name } = await campaigns.exportBackup(campaign ? [campaign.id] : undefined)
    downloadBlob(blob, name)
  } catch (error) {
    ui.notify(error instanceof Error ? error.message : 'The backup could not be made.', 'error')
  }
}

const importing = ref(false)
async function importBackup(file: File) {
  importing.value = true
  try {
    const { campaignIds, copies } = await campaigns.importBackup(file)
    const count = campaignIds.length
    const what = count === 1 ? `“${campaigns.get(campaignIds[0])?.name}”` : `${count} campaigns`
    const copied = copies ? ` ${copies === 1 ? 'One was' : `${copies} were`} already here, so a copy was added.` : ''
    ui.notify(count ? `Imported ${what}.${copied}` : 'This backup has no campaigns.', count ? 'success' : 'info')
  } catch (error) {
    ui.notify(error instanceof Error ? error.message : 'The backup could not be imported.', 'error')
  } finally {
    importing.value = false
  }
}

async function remove() {
  const campaign = deleting.value
  if (!campaign) return
  await campaigns.remove(campaign.id)
  ui.notify(`Deleted “${campaign.name}”.`, 'success')
}
</script>

<template>
  <v-main>
    <v-container class="py-8" style="max-width: 1200px">
      <div class="d-flex flex-wrap align-center ga-4 mb-6">
        <div class="flex-grow-1">
          <h1 class="arcana-heading text-h4">Campaigns</h1>
          <p class="text-medium-emphasis mt-1">
            Everything for your table, saved in this browser. Export a backup to keep a copy or move to another device.
          </p>
        </div>
        <div v-if="campaigns.list.length" class="d-flex flex-wrap align-center ga-2">
          <FilePicker
            label="Import backup"
            accept="application/json,.json"
            :icon="mdiUpload"
            variant="text"
            size="default"
            :disabled="importing"
            @pick="importBackup"
          />
          <v-btn variant="text" color="primary" :prepend-icon="mdiDownload" @click="exportBackup()">Export all</v-btn>
          <v-btn color="primary" :prepend-icon="mdiPlus" @click="startCreate">New campaign</v-btn>
        </div>
      </div>

      <v-row v-if="!campaigns.loaded">
        <v-col v-for="n in 3" :key="n" cols="12" sm="6" lg="4">
          <v-skeleton-loader type="article" />
        </v-col>
      </v-row>

      <v-empty-state
        v-else-if="!campaigns.list.length"
        :icon="mdiBookOpenPageVariant"
        title="Start your first campaign"
        text="A campaign holds your sessions, players, NPCs, organizations, locations, maps and tokens."
      >
        <template #actions>
          <v-btn color="primary" :prepend-icon="mdiPlus" @click="startCreate">New campaign</v-btn>
          <FilePicker
            label="Import backup"
            accept="application/json,.json"
            :icon="mdiUpload"
            variant="text"
            size="default"
            @pick="importBackup"
          />
        </template>
      </v-empty-state>

      <v-row v-else>
        <v-col v-for="campaign in campaigns.list" :key="campaign.id" cols="12" sm="6" lg="4">
          <v-card class="h-100 d-flex flex-column" border>
            <v-card-item>
              <v-card-title class="arcana-heading">
                <router-link
                  :to="{ name: 'overview', params: { campaignId: campaign.id } }"
                  class="text-high-emphasis text-decoration-none"
                >
                  {{ campaign.name }}
                </router-link>
              </v-card-title>
              <v-card-subtitle>Updated {{ formatDate(campaign.updatedAt) }}</v-card-subtitle>
              <template #append>
                <v-menu>
                  <template #activator="{ props }">
                    <v-btn
                      v-bind="props"
                      :icon="mdiDotsVertical"
                      variant="text"
                      size="small"
                      :aria-label="`More actions for ${campaign.name}`"
                    />
                  </template>
                  <v-list density="compact">
                    <v-list-item :prepend-icon="mdiPencil" title="Rename" @click="startRename(campaign)" />
                    <v-list-item :prepend-icon="mdiDownload" title="Export backup" @click="exportBackup(campaign)" />
                    <v-list-item
                      :prepend-icon="mdiDelete"
                      title="Delete"
                      base-color="error"
                      @click="startDelete(campaign)"
                    />
                  </v-list>
                </v-menu>
              </template>
            </v-card-item>
            <v-card-text class="flex-grow-1 text-medium-emphasis">
              {{ excerpt(campaign.description) || 'No description yet.' }}
            </v-card-text>
            <v-card-actions>
              <v-btn :to="{ name: 'overview', params: { campaignId: campaign.id } }" color="primary" variant="tonal">
                Open
              </v-btn>
            </v-card-actions>
          </v-card>
        </v-col>
      </v-row>
    </v-container>

    <NameDialog v-model="creating" title="New campaign" label="Campaign name" @submit="create">
      <v-textarea
        v-model="newDescription"
        label="Description (optional)"
        rows="3"
        auto-grow
        hint="The premise, tone or setting. You can change it any time."
        persistent-hint
      />
    </NameDialog>
    <NameDialog
      v-model="renameOpen"
      title="Rename campaign"
      submit-text="Rename"
      :initial="renaming?.name"
      @submit="rename"
    />
    <ConfirmDialog
      v-model="deleteOpen"
      title="Delete campaign?"
      :text="`“${deleting?.name}” and all of its sessions, players, NPCs, organizations, locations, maps and tokens will be deleted from this device. This can’t be undone.`"
      confirm-text="Delete campaign"
      @confirm="remove"
    />
  </v-main>
</template>
