<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { mdiCalendarText, mdiPlus } from '@mdi/js'
import MasterDetail from '@/components/MasterDetail.vue'
import { formatDate } from '@/composables/format'
import { useSessionsStore } from '@/stores/records'
import SessionEditor from './SessionEditor.vue'

const route = useRoute()
const router = useRouter()
const sessions = useSessionsStore()

const campaignId = computed(() => route.params.campaignId as string)
const selected = computed(() => sessions.get(route.params.recordId as string | undefined))

async function create() {
  const session = await sessions.create()
  await router.push({ name: 'sessions', params: { campaignId: campaignId.value, recordId: session.id } })
}
</script>

<template>
  <MasterDetail title="Sessions" :show-detail="!!selected">
    <template #actions>
      <v-btn color="primary" variant="tonal" size="small" :prepend-icon="mdiPlus" @click="create">New session</v-btn>
    </template>
    <template #list>
      <v-list v-if="sessions.list.length" nav density="comfortable" aria-label="Sessions">
        <v-list-item
          v-for="session in sessions.list"
          :key="session.id"
          :to="{ name: 'sessions', params: { campaignId, recordId: session.id } }"
          :title="session.title || 'Untitled session'"
          :subtitle="formatDate(session.playedOn) || undefined"
          color="primary"
        >
          <template #prepend>
            <v-avatar size="32" color="surface-variant" class="text-body-2 font-weight-bold">
              {{ sessions.numbers.get(session.id) }}
            </v-avatar>
          </template>
        </v-list-item>
      </v-list>
      <p v-else class="px-4 text-body-2 text-medium-emphasis">No sessions yet.</p>
    </template>
    <template #detail>
      <SessionEditor v-if="selected" :key="selected.id" :session="selected" />
    </template>
    <template #empty>
      <v-empty-state
        :icon="mdiCalendarText"
        :headline="sessions.list.length ? 'Select a session' : 'Plan your first session'"
        text="Each session keeps its title, description, plot, summary and general notes."
      >
        <template v-if="!sessions.list.length" #actions>
          <v-btn color="primary" :prepend-icon="mdiPlus" @click="create">New session</v-btn>
        </template>
      </v-empty-state>
    </template>
  </MasterDetail>
</template>
