<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  mdiArrowRight,
  mdiBookOpenPageVariant,
  mdiDelete,
  mdiDotsVertical,
  mdiDownload,
  mdiFolderOpenOutline,
  mdiPencil,
  mdiPlus,
  mdiTrayArrowDown,
} from '@mdi/js'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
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

const latest = computed(() =>
  campaigns.list.reduce<Campaign | null>((a, c) => (!a || c.updatedAt > a.updatedAt ? c : a), null),
)
const libraryList = ref<HTMLElement>()
const importInput = ref<HTMLInputElement>()

function openLibrary() {
  libraryList.value?.scrollIntoView({ behavior: 'smooth' })
}

function pickBackup(event: Event) {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  target.value = ''
  if (file) void importBackup(file)
}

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
    <v-container class="library py-10">
      <header class="library-hero pb-8">
        <p class="eyebrow">The Dungeon Master’s Atelier</p>
        <h1 class="arcana-heading library-title">Your adventure awaits.</h1>
        <p class="text-medium-emphasis mt-3 library-lead">
          Build a world, prepare the next chapter, and keep every thread within reach.
        </p>
      </header>
      <v-divider class="mb-6" />

      <v-skeleton-loader v-if="!campaigns.loaded" type="article" />

      <template v-else>
        <v-card v-if="latest" class="latest mb-8" variant="tonal" color="primary" rounded="lg">
          <v-card-item class="py-5">
            <p class="eyebrow">Last updated campaign</p>
            <v-card-title class="arcana-heading text-h5 px-0">{{ latest.name }}</v-card-title>
            <v-card-subtitle class="px-0">
              {{ excerpt(latest.description) || `Updated ${formatDate(latest.updatedAt)}` }}
            </v-card-subtitle>
            <template #append>
              <v-btn
                :to="{ name: 'overview', params: { campaignId: latest.id } }"
                color="primary"
                variant="flat"
                :append-icon="mdiArrowRight"
              >
                Continue campaign
              </v-btn>
            </template>
          </v-card-item>
        </v-card>

        <div class="d-flex align-baseline mb-3">
          <h2 class="arcana-heading text-h5 flex-grow-1">Your workspace</h2>
          <span class="text-caption text-medium-emphasis">{{ campaigns.list.length }} local campaign(s)</span>
        </div>
        <v-row class="mb-4">
          <v-col cols="12" md="4">
            <v-card class="action h-100" role="button" border :disabled="!campaigns.list.length" @click="openLibrary">
              <v-card-item>
                <v-icon :icon="mdiFolderOpenOutline" color="primary" size="small" class="mb-2" />
                <v-card-title class="arcana-heading text-h6">Open Campaign</v-card-title>
                <v-card-subtitle class="text-wrap">Browse your local campaign library.</v-card-subtitle>
              </v-card-item>
            </v-card>
          </v-col>
          <v-col cols="12" md="4">
            <v-card class="action h-100" role="button" border @click="startCreate">
              <v-card-item>
                <v-icon :icon="mdiPlus" color="primary" size="small" class="mb-2" />
                <v-card-title class="arcana-heading text-h6">New Campaign</v-card-title>
                <v-card-subtitle class="text-wrap">Establish a new world and its foundation.</v-card-subtitle>
              </v-card-item>
            </v-card>
          </v-col>
          <v-col cols="12" md="4">
            <v-card class="action h-100" role="button" border :disabled="importing" @click="importInput?.click()">
              <v-card-item>
                <v-icon :icon="mdiTrayArrowDown" color="primary" size="small" class="mb-2" />
                <v-card-title class="arcana-heading text-h6">Import Campaign</v-card-title>
                <v-card-subtitle class="text-wrap">Restore campaigns from a backup file.</v-card-subtitle>
              </v-card-item>
            </v-card>
            <input
              ref="importInput"
              type="file"
              accept="application/json,.json"
              hidden
              aria-label="Backup file"
              @change="pickBackup"
            />
          </v-col>
        </v-row>

        <v-empty-state
          v-if="!campaigns.list.length"
          :icon="mdiBookOpenPageVariant"
          title="Start your first campaign"
          text="A campaign holds your sessions, players, NPCs, organizations, locations, maps and tokens."
        />

        <section v-else ref="libraryList" class="pt-6">
          <div class="d-flex align-center mb-3">
            <h2 class="arcana-heading text-h5 flex-grow-1">Campaign library</h2>
            <v-btn variant="text" color="primary" :prepend-icon="mdiDownload" @click="exportBackup()">
              Export all
            </v-btn>
          </div>
          <v-row>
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
                        <v-list-item
                          :prepend-icon="mdiDownload"
                          title="Export backup"
                          @click="exportBackup(campaign)"
                        />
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
                  <v-btn
                    :to="{ name: 'overview', params: { campaignId: campaign.id } }"
                    color="primary"
                    variant="tonal"
                  >
                    Open
                  </v-btn>
                </v-card-actions>
              </v-card>
            </v-col>
          </v-row>
        </section>

        <p class="text-caption text-medium-emphasis mt-8">Offline workspace · DM only · Physical dice</p>
      </template>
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

<style scoped>
.library {
  max-width: 900px;
}
.eyebrow {
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: rgb(var(--v-theme-primary));
}
.library-title {
  font-size: clamp(2.25rem, 6vw, 3.5rem);
  line-height: 1.1;
  max-width: 14ch;
}
.library-lead {
  max-width: 44ch;
}
.latest {
  border-left: 3px solid rgb(var(--v-theme-primary));
}
.action {
  cursor: pointer;
}
.action:hover {
  border-color: rgb(var(--v-theme-primary));
}
</style>
