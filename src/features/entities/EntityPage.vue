<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { mdiMagnify, mdiPlus } from '@mdi/js'
import MasterDetail from '@/components/MasterDetail.vue'
import NameDialog from '@/components/NameDialog.vue'
import { matchesQuery } from '@/domain/search'
import type { Location, Npc, NpcRole, Player } from '@/domain/types'
import { useLocationsStore } from '@/stores/records'
import { ownedStores } from '@/stores/workspace'
import EntityEditor from './EntityEditor.vue'
import { ENTITY_CONFIGS, ROLE_FILTERS, type EntityKind, type EntityRecord, type EntityStore } from './entityConfigs'
import { ENTITY_LABELS, NPC_ROLE_LABELS } from './labels'

/** The list-and-record page shared by players, NPCs, organizations and locations. */
const props = defineProps<{ entityKind: EntityKind }>()
const config = ENTITY_CONFIGS[props.entityKind]
const labels = ENTITY_LABELS[config.type]
const store = ownedStores()[config.kind] as unknown as EntityStore
const locations = useLocationsStore()
const route = useRoute()
const router = useRouter()

const campaignId = computed(() => route.params.campaignId as string)
const selected = computed(() => store.get(route.params.recordId as string | undefined))

const search = ref('')
const role = ref<NpcRole | 'all'>('all')
const records = computed(() =>
  store.list.filter(
    record =>
      matchesQuery(record.name, search.value) &&
      (config.kind !== 'npcs' || role.value === 'all' || (record as Npc).role === role.value),
  ),
)

function subtitle(record: EntityRecord): string {
  switch (config.kind) {
    case 'players': {
      const player = record as Player
      return [player.playerName && `Played by ${player.playerName}`, player.summary].filter(Boolean).join(' · ')
    }
    case 'npcs':
      return (record as Npc).summary || NPC_ROLE_LABELS[(record as Npc).role].title
    case 'locations': {
      const location = record as Location
      return [location.kind, locations.get(location.parentId)?.name].filter(Boolean).join(' · ')
    }
    default:
      return (record as { summary: string }).summary
  }
}

function avatar(record: EntityRecord) {
  if (config.kind !== 'npcs') return { icon: labels.icon, color: 'primary' }
  const view = NPC_ROLE_LABELS[(record as Npc).role]
  return { icon: view.icon, color: view.color }
}

const creating = ref(false)
async function create(name: string) {
  // A new NPC takes the role being filtered on, so "Allies" → "New NPC" makes an ally.
  const preset = config.kind === 'npcs' && role.value !== 'all' ? { role: role.value } : {}
  const record = await store.create({ name, ...preset })
  search.value = ''
  await router.push({ name: config.kind, params: { campaignId: campaignId.value, recordId: record.id } })
}
</script>

<template>
  <MasterDetail :title="labels.plural" :show-detail="!!selected">
    <template #actions>
      <v-btn color="primary" variant="tonal" size="small" :prepend-icon="mdiPlus" @click="creating = true">
        New {{ labels.singular }}
      </v-btn>
    </template>
    <template #filters>
      <div class="px-4 pb-2">
        <v-text-field
          v-if="store.list.length"
          v-model="search"
          :prepend-inner-icon="mdiMagnify"
          :label="`Search ${labels.plural}`"
          density="compact"
          hide-details
          clearable
        />
        <v-chip-group
          v-if="config.kind === 'npcs'"
          v-model="role"
          mandatory
          selected-class="text-primary"
          role="radiogroup"
          aria-label="Filter by role"
        >
          <v-chip
            v-for="filter in ROLE_FILTERS"
            :key="filter"
            :value="filter"
            size="small"
            filter
            role="radio"
            :aria-checked="role === filter"
          >
            {{ filter === 'all' ? 'All' : NPC_ROLE_LABELS[filter].plural }}
          </v-chip>
        </v-chip-group>
      </div>
    </template>
    <template #list>
      <v-list v-if="records.length" nav density="comfortable" :aria-label="labels.plural">
        <v-list-item
          v-for="record in records"
          :key="record.id"
          :to="{ name: config.kind, params: { campaignId, recordId: record.id } }"
          :title="record.name || 'Unnamed'"
          :subtitle="subtitle(record) || undefined"
          color="primary"
        >
          <template #prepend>
            <v-avatar size="32" :color="avatar(record).color" variant="tonal">
              <v-icon :icon="avatar(record).icon" size="18" />
            </v-avatar>
          </template>
        </v-list-item>
      </v-list>
      <p v-else-if="store.list.length" class="px-4 text-body-2 text-medium-emphasis">No matches.</p>
      <p v-else class="px-4 text-body-2 text-medium-emphasis">No {{ labels.plural }} yet.</p>
    </template>
    <template #detail>
      <EntityEditor v-if="selected" :key="selected.id" :config="config" :record="selected" />
    </template>
    <template #empty>
      <v-empty-state
        :icon="labels.icon"
        :title="store.list.length ? `Select ${labels.article} ${labels.singular}` : config.emptyHeadline"
        :text="config.emptyText"
      >
        <template v-if="!store.list.length" #actions>
          <v-btn color="primary" :prepend-icon="mdiPlus" @click="creating = true">New {{ labels.singular }}</v-btn>
        </template>
      </v-empty-state>
    </template>
  </MasterDetail>
  <NameDialog v-model="creating" :title="`New ${labels.singular}`" :label="config.nameLabel" @submit="create" />
</template>
