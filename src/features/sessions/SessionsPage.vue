<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { mdiArrowLeft, mdiArrowRight, mdiDiceD20, mdiDownload, mdiMagnify, mdiPlus } from '@mdi/js'
import { downloadBlob } from '@/composables/download'
import { formatDate } from '@/composables/format'
import { filterSessions, sessionTitle, sessionToResume } from '@/domain/sessions'
import type { Session, SessionStatus } from '@/domain/types'
import { useCampaignsStore } from '@/stores/campaigns'
import { useSessionsStore } from '@/stores/records'
import { useUiStore } from '@/stores/ui'
import { STATUS_LABELS, STATUS_OPTIONS } from './labels'
import SessionEditor from './SessionEditor.vue'

const route = useRoute()
const router = useRouter()
const campaigns = useCampaignsStore()
const sessions = useSessionsStore()
const ui = useUiStore()

const campaignId = computed(() => route.params.campaignId as string)
const campaign = computed(() => campaigns.get(campaignId.value))
const selected = computed(() => sessions.get(route.params.recordId as string | undefined))

const query = ref('')
const status = ref<SessionStatus | null>(null)
const statusItems = [{ value: null, title: 'All statuses' }, ...STATUS_OPTIONS]
const shown = computed(() => filterSessions(sessions.list, query.value ?? '', status.value))
const resume = computed(() => sessionToResume(sessions.list))

const twoDigits = new Intl.NumberFormat(undefined, { minimumIntegerDigits: 2, useGrouping: false })
const numberOf = (session: Session) => sessions.numbers.get(session.id) ?? 0

const sessionRoute = (session: Session) => ({
  name: 'sessions',
  params: { campaignId: campaignId.value, recordId: session.id },
})

function actionLabel(session: Session) {
  if (session.status === 'completed') return 'Review session'
  return session.isZero ? 'Continue setup' : 'Continue preparation'
}

async function create() {
  await router.push(sessionRoute(await sessions.create()))
}

async function exportBackup() {
  try {
    const { blob, name } = await campaigns.exportBackup([campaignId.value])
    downloadBlob(blob, name)
  } catch (error) {
    ui.notify(error instanceof Error ? error.message : 'The backup could not be made.', 'error')
  }
}
</script>

<template>
  <SessionEditor v-if="selected" :key="selected.id" :session="selected" />

  <v-container v-else class="py-6" style="max-width: 1100px">
    <nav class="d-flex align-center ga-2 mb-6" aria-label="Breadcrumb">
      <v-btn variant="outlined" size="small" :prepend-icon="mdiArrowLeft" to="/">Campaigns</v-btn>
      <span class="text-medium-emphasis" aria-hidden="true">/</span>
      <span class="text-body-2 text-truncate">{{ campaign?.name }}</span>
    </nav>

    <v-card border flat class="mb-8">
      <div class="d-flex align-center ga-4 pa-6">
        <div class="flex-grow-1" style="min-width: 0">
          <p class="eyebrow">Campaign</p>
          <p class="arcana-heading text-h4 text-break">{{ campaign?.name }}</p>
        </div>
        <v-icon :icon="mdiDiceD20" color="primary" size="64" />
      </div>
    </v-card>

    <div class="d-flex flex-wrap align-center ga-3 mb-4">
      <div class="flex-grow-1">
        <h1 class="arcana-heading text-h5">Select your session</h1>
        <p class="text-body-2 text-medium-emphasis">Continue your story, revisit a chapter, or prepare the next one.</p>
      </div>
      <v-btn color="primary" :prepend-icon="mdiPlus" :disabled="!sessions.canCreate" @click="create">New session</v-btn>
      <v-btn variant="outlined" :prepend-icon="mdiDownload" @click="exportBackup">Export backup</v-btn>
    </div>

    <v-alert v-if="!sessions.canCreate" type="warning" variant="tonal" density="comfortable" class="mb-4">
      Complete Session Zero before creating Session 1.
    </v-alert>

    <v-card v-if="resume" variant="tonal" class="resume mb-4">
      <div class="d-flex flex-wrap align-center ga-3 pa-5">
        <div class="flex-grow-1" style="min-width: 0">
          <p class="eyebrow">Resume preparation</p>
          <h2 class="arcana-heading text-h6 text-break">{{ sessionTitle(resume) }}</h2>
          <p class="text-body-2 text-medium-emphasis">
            Session {{ numberOf(resume) }} · {{ STATUS_LABELS[resume.status] }}
          </p>
        </div>
        <v-btn color="primary" variant="flat" :append-icon="mdiArrowRight" :to="sessionRoute(resume)">
          Continue preparation
        </v-btn>
      </div>
    </v-card>

    <template v-if="sessions.list.length">
      <div class="arcana-form-grid">
        <v-text-field
          v-model="query"
          label="Find session by title or number"
          :prepend-inner-icon="mdiMagnify"
          clearable
          hide-details
          class="mb-3"
          style="--arcana-span: 8"
        />
        <v-select
          v-model="status"
          label="Status"
          :items="statusItems"
          hide-details
          class="mb-3"
          style="--arcana-span: 4"
        />
      </div>
      <p class="text-caption text-medium-emphasis text-right mb-2" aria-live="polite">
        {{ shown.length }} / {{ sessions.list.length }} sessions
      </p>

      <v-list class="bg-transparent pa-0 d-flex flex-column ga-3" aria-label="Sessions">
        <v-list-item
          v-for="session in shown"
          :key="session.id"
          :to="sessionRoute(session)"
          :active="false"
          border
          rounded="lg"
          class="bg-surface py-4"
        >
          <template #prepend>
            <v-avatar size="52" rounded="lg" color="surface-variant" class="arcana-heading text-h6 mr-4">
              {{ twoDigits.format(numberOf(session)) }}
            </v-avatar>
          </template>
          <p v-if="session.isZero" class="eyebrow">Campaign foundation</p>
          <v-list-item-title class="arcana-heading text-wrap">{{ sessionTitle(session) }}</v-list-item-title>
          <div class="d-flex flex-wrap align-center ga-2 mt-1">
            <v-chip size="small" variant="outlined">{{ STATUS_LABELS[session.status] }}</v-chip>
            <span v-if="session.playedOn" class="text-caption text-medium-emphasis">
              {{ formatDate(session.playedOn) }}
            </span>
          </div>
          <template #append>
            <span class="d-none d-sm-inline text-body-2 text-medium-emphasis mr-2">{{ actionLabel(session) }}</span>
            <v-icon :icon="mdiArrowRight" />
          </template>
        </v-list-item>
      </v-list>
      <p v-if="!shown.length" class="text-body-2 text-medium-emphasis">No sessions match.</p>
    </template>
    <p v-else class="text-body-2 text-medium-emphasis">No sessions yet.</p>
  </v-container>
</template>

<style scoped>
.eyebrow {
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: rgb(var(--v-theme-primary));
}

.resume {
  border-left: 3px solid rgb(var(--v-theme-primary));
}
</style>
