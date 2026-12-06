<script setup lang="ts">
import { computed, ref, toRef } from 'vue'
import { useRouter } from 'vue-router'
import { mdiArrowLeft, mdiChevronRight, mdiDelete } from '@mdi/js'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import RichTextEditor from '@/components/RichTextEditor.vue'
import SaveStatus from '@/components/SaveStatus.vue'
import { useAutosave } from '@/composables/useAutosave'
import { touches } from '@/domain/links'
import { ancestry, possibleParents } from '@/domain/locations'
import { NPC_ROLES, type Location } from '@/domain/types'
import { requiredName } from '@/domain/validation'
import { useLinksStore, useLocationsStore } from '@/stores/records'
import { ownedStores, useWorkspaceStore } from '@/stores/workspace'
import ConnectionsPanel from './ConnectionsPanel.vue'
import type { EntityConfig, EntityRecord, EntityStore } from './entityConfigs'
import { ENTITY_LABELS, NPC_ROLE_LABELS } from './labels'

const props = defineProps<{ config: EntityConfig; record: EntityRecord }>()
const store = ownedStores()[props.config.kind] as unknown as EntityStore
const workspace = useWorkspaceStore()
const locations = useLocationsStore()
const links = useLinksStore()
const router = useRouter()

const record = toRef(props, 'record')
const labels = computed(() => ENTITY_LABELS[props.config.type])
const self = computed(() => ({ type: props.config.type, id: props.record.id }))

const fieldKeys = ['name', ...props.config.fields.map(field => field.key)] as (keyof EntityRecord)[]
const { form: rawForm, status } = useAutosave(record, fieldKeys, (id, patch) => {
  // A blank name is never saved; the field shows why.
  const { name, ...rest } = patch as Record<string, unknown>
  const valid = name === undefined || requiredName(name as string) === true
  const next = valid && name !== undefined ? { ...rest, name: (name as string).trim() } : rest
  return Object.keys(next).length ? store.update(id, next) : Promise.resolve()
})
const form = rawForm as Record<string, string | null>

const shortFields = computed(() => props.config.fields.filter(field => field.type !== 'markdown'))
const textFields = computed(() => props.config.fields.filter(field => field.type === 'markdown'))

const roleItems = NPC_ROLES.map(role => ({ title: NPC_ROLE_LABELS[role].title, value: role }))
const parentItems = computed(() =>
  possibleParents(locations.list, props.record.id).map(location => ({ title: location.name, value: location.id })),
)
const path = computed(() => (props.config.kind === 'locations' ? ancestry(locations.list, props.record.id) : []))
const placesWithin = computed<Location[]>(() =>
  props.config.kind === 'locations' ? locations.list.filter(location => location.parentId === props.record.id) : [],
)

const connectionCount = computed(() => links.list.filter(link => touches(link, self.value)).length)
const confirmDelete = ref(false)

async function remove() {
  const ownerId = props.record.ownerId
  await workspace.remove(props.config.kind, props.record.id)
  await router.replace({ name: props.config.kind, params: { campaignId: ownerId } })
}

function locationRoute(id: string) {
  return { name: 'locations', params: { campaignId: props.record.ownerId, recordId: id } }
}
</script>

<template>
  <v-container class="py-6" style="max-width: 1280px">
    <v-breadcrumbs v-if="path.length" class="pa-0 mb-1" density="compact">
      <template v-for="(place, index) in path" :key="place.id">
        <v-breadcrumbs-item :to="locationRoute(place.id)">{{ place.name }}</v-breadcrumbs-item>
        <v-breadcrumbs-divider v-if="index < path.length - 1"><v-icon :icon="mdiChevronRight" /></v-breadcrumbs-divider>
      </template>
    </v-breadcrumbs>
    <div class="d-flex align-center ga-2 mb-4">
      <v-btn
        class="d-md-none"
        :icon="mdiArrowLeft"
        variant="text"
        :aria-label="`Back to ${labels.plural}`"
        :to="{ name: config.kind, params: { campaignId: record.ownerId } }"
      />
      <h2 class="arcana-heading text-h5 flex-grow-1 text-truncate">{{ form.name || 'Unnamed' }}</h2>
      <SaveStatus :status="status" />
      <v-btn
        :icon="mdiDelete"
        variant="text"
        size="small"
        color="error"
        :aria-label="`Delete ${labels.singular}`"
        :title="`Delete ${labels.singular}`"
        @click="confirmDelete = true"
      />
    </div>

    <v-row>
      <v-col cols="12" lg="7">
        <v-text-field v-model="form.name" :label="config.nameLabel" :rules="[requiredName]" />
        <v-row dense>
          <v-col
            v-for="field in shortFields"
            :key="field.key"
            cols="12"
            :sm="'cols' in field ? (field.cols ?? 12) : 12"
          >
            <v-select v-if="field.type === 'role'" v-model="form[field.key]" :items="roleItems" :label="field.label">
              <template #selection="{ item }">
                <span class="d-inline-flex align-center ga-2">
                  <v-icon
                    :icon="NPC_ROLE_LABELS[item.value as keyof typeof NPC_ROLE_LABELS].icon"
                    :color="NPC_ROLE_LABELS[item.value as keyof typeof NPC_ROLE_LABELS].color"
                    size="small"
                  />
                  {{ item.title }}
                </span>
              </template>
            </v-select>
            <v-autocomplete
              v-else-if="field.type === 'parentLocation'"
              v-model="form[field.key]"
              :items="parentItems"
              :label="field.label"
              clearable
              no-data-text="No other locations yet."
            />
            <v-text-field
              v-else
              v-model="form[field.key]"
              :label="field.label"
              :placeholder="'placeholder' in field ? field.placeholder : undefined"
              :hint="'hint' in field ? field.hint : undefined"
            />
          </v-col>
        </v-row>
        <div v-if="placesWithin.length" class="mb-4">
          <div class="text-body-2 text-medium-emphasis mb-1">Places within</div>
          <v-chip
            v-for="place in placesWithin"
            :key="place.id"
            :to="locationRoute(place.id)"
            class="mr-2 mb-2"
            size="small"
          >
            {{ place.name }}
          </v-chip>
        </div>
        <div class="d-flex flex-column ga-6">
          <RichTextEditor
            v-for="field in textFields"
            :key="field.key"
            :model-value="(form[field.key] as string) ?? ''"
            :label="field.label"
            :hint="'hint' in field ? field.hint : undefined"
            @update:model-value="form[field.key] = $event"
          />
        </div>
      </v-col>
      <v-col cols="12" lg="5">
        <ConnectionsPanel
          :self="self"
          :self-name="form.name || 'Unnamed'"
          :types="config.connections"
          :campaign-id="record.ownerId"
        />
      </v-col>
    </v-row>

    <ConfirmDialog
      v-model="confirmDelete"
      :title="`Delete ${labels.singular}?`"
      :text="`“${record.name}” will be deleted${connectionCount ? `, along with ${connectionCount} connection${connectionCount === 1 ? '' : 's'}` : ''}. This can’t be undone.`"
      :confirm-text="`Delete ${labels.singular}`"
      @confirm="remove"
    />
  </v-container>
</template>
