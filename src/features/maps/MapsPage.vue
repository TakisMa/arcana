<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { mdiMagnify, mdiMap, mdiPlus } from '@mdi/js'
import MasterDetail from '@/components/MasterDetail.vue'
import NameDialog from '@/components/NameDialog.vue'
import { matchesQuery } from '@/domain/search'
import type { BattleMap } from '@/domain/types'
import { useLocationsStore, useMapsStore } from '@/stores/records'
import MapEditor from './MapEditor.vue'

const route = useRoute()
const router = useRouter()
const maps = useMapsStore()
const locations = useLocationsStore()

const campaignId = computed(() => route.params.campaignId as string)
const selected = computed(() => maps.get(route.params.recordId as string | undefined))
const search = ref('')
const visible = computed(() => maps.list.filter(map => matchesQuery(map.name, search.value)))

function subtitle(map: BattleMap): string {
  const count = map.placements.length
  return [
    locations.get(map.locationId)?.name,
    map.imageAssetId ? (count ? `${count} ${count === 1 ? 'token' : 'tokens'}` : 'No tokens') : 'No image yet',
  ]
    .filter(Boolean)
    .join(' · ')
}

const creating = ref(false)
async function create(name: string) {
  const map = await maps.create({ name })
  search.value = ''
  await router.push({ name: 'maps', params: { campaignId: campaignId.value, recordId: map.id } })
}
</script>

<template>
  <MasterDetail title="Maps" :show-detail="!!selected">
    <template #actions>
      <v-btn color="primary" variant="tonal" size="small" :prepend-icon="mdiPlus" @click="creating = true">
        New map
      </v-btn>
    </template>
    <template #filters>
      <div v-if="maps.list.length" class="px-4 pb-2">
        <v-text-field
          v-model="search"
          :prepend-inner-icon="mdiMagnify"
          label="Search maps"
          density="compact"
          hide-details
          clearable
        />
      </div>
    </template>
    <template #list>
      <v-list v-if="visible.length" nav density="comfortable" aria-label="Maps">
        <v-list-item
          v-for="map in visible"
          :key="map.id"
          :to="{ name: 'maps', params: { campaignId, recordId: map.id } }"
          :title="map.name || 'Unnamed map'"
          :subtitle="subtitle(map)"
          color="primary"
        >
          <template #prepend>
            <v-avatar size="32" color="primary" variant="tonal">
              <v-icon :icon="mdiMap" size="18" />
            </v-avatar>
          </template>
        </v-list-item>
      </v-list>
      <p v-else-if="maps.list.length" class="px-4 text-body-2 text-medium-emphasis">No matches.</p>
      <p v-else class="px-4 text-body-2 text-medium-emphasis">No maps yet.</p>
    </template>
    <template #detail>
      <MapEditor v-if="selected" :key="selected.id" :map="selected" />
    </template>
    <template #empty>
      <v-empty-state
        :icon="mdiMap"
        :title="maps.list.length ? 'Select a map' : 'Add your first battle map'"
        text="Upload a map image, line up the grid and move tokens around during the encounter."
      >
        <template v-if="!maps.list.length" #actions>
          <v-btn color="primary" :prepend-icon="mdiPlus" @click="creating = true">New map</v-btn>
        </template>
      </v-empty-state>
    </template>
  </MasterDetail>
  <NameDialog v-model="creating" title="New map" label="Map name" @submit="create" />
</template>
