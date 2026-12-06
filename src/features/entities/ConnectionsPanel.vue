<script setup lang="ts">
import { computed, ref } from 'vue'
import { mdiDelete, mdiLinkVariant, mdiPencil, mdiPlus } from '@mdi/js'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import { useEntities } from '@/composables/useEntities'
import { connectionsOfType, isConnected, otherEnd } from '@/domain/links'
import type { EntityRef, EntityType, Link } from '@/domain/types'
import { useLinksStore } from '@/stores/records'
import { useWorkspaceStore } from '@/stores/workspace'
import { ENTITY_LABELS } from './labels'
import LinkDialog from './LinkDialog.vue'

/** The connections of one entity, grouped by the kind of entity on the other end. */
const props = defineProps<{ self: EntityRef; selfName: string; types: EntityType[]; campaignId: string }>()

const links = useLinksStore()
const workspace = useWorkspaceStore()
const entities = useEntities()

const tabs = computed(() =>
  props.types.map(type => ({
    type,
    title: `${ENTITY_LABELS[type].singular} connections`,
    links: connectionsOfType(links.list, props.self, type),
  })),
)

const dialogOpen = ref(false)
const dialogType = ref<EntityType>(props.types[0]!)
const editing = ref<Link | null>(null)
const options = computed(() =>
  entities
    .list(dialogType.value)
    .filter(
      entity =>
        !(dialogType.value === props.self.type && entity.id === props.self.id) &&
        !isConnected(links.list, props.self, { type: dialogType.value, id: entity.id }),
    ),
)
const editingView = computed(() => {
  if (!editing.value) return null
  const other = otherEnd(editing.value, props.self)
  return { targetId: other.id, targetName: entities.nameOf(other), label: editing.value.label }
})

function startAdd(type: EntityType) {
  editing.value = null
  dialogType.value = type
  dialogOpen.value = true
}

function startEdit(link: Link) {
  editing.value = link
  dialogType.value = otherEnd(link, props.self).type
  dialogOpen.value = true
}

async function save({ targetId, label }: { targetId: string; label: string }) {
  if (editing.value) await links.update(editing.value.id, { label })
  else await links.connect(props.self, { type: dialogType.value, id: targetId }, label)
}

const removing = ref<Link | null>(null)
const confirmOpen = ref(false)
function startRemove(link: Link) {
  removing.value = link
  confirmOpen.value = true
}
async function remove() {
  if (removing.value) await workspace.remove('links', removing.value.id)
}
</script>

<template>
  <v-card border>
    <v-card-item :prepend-icon="mdiLinkVariant" title="Connections" />
    <section v-for="t in tabs" :key="t.type" :aria-label="t.title">
      <v-divider />
      <div class="d-flex align-center pl-4 pr-2 pt-2">
        <h3 class="text-subtitle-2 flex-grow-1">
          {{ t.title }}
          <span v-if="t.links.length" class="text-medium-emphasis">({{ t.links.length }})</span>
        </h3>
        <v-btn
          variant="text"
          color="primary"
          size="small"
          :prepend-icon="mdiPlus"
          :aria-label="`Add ${ENTITY_LABELS[t.type].singular} connection`"
          @click="startAdd(t.type)"
        >
          Add
        </v-btn>
      </div>
      <v-list v-if="t.links.length" density="compact" :aria-label="t.title" class="pt-0">
        <v-list-item v-for="link in t.links" :key="link.id" :prepend-icon="ENTITY_LABELS[t.type].icon">
          <template #title>
            <router-link :to="entities.routeOf(otherEnd(link, self), campaignId)" class="text-high-emphasis">
              {{ entities.nameOf(otherEnd(link, self)) }}
            </router-link>
          </template>
          <template #subtitle>{{ link.label || 'No relationship described' }}</template>
          <template #append>
            <v-btn
              :icon="mdiPencil"
              variant="text"
              size="small"
              :aria-label="`Edit connection with ${entities.nameOf(otherEnd(link, self))}`"
              @click="startEdit(link)"
            />
            <v-btn
              :icon="mdiDelete"
              variant="text"
              size="small"
              :aria-label="`Remove connection with ${entities.nameOf(otherEnd(link, self))}`"
              @click="startRemove(link)"
            />
          </template>
        </v-list-item>
      </v-list>
      <p v-else class="text-caption text-medium-emphasis px-4 pb-3">None yet.</p>
    </section>

    <LinkDialog v-model="dialogOpen" :type="dialogType" :options="options" :editing="editingView" @save="save" />
    <ConfirmDialog
      v-model="confirmOpen"
      title="Remove connection?"
      :text="removing ? `${selfName} will no longer be connected to ${entities.nameOf(otherEnd(removing, self))}.` : ''"
      confirm-text="Remove"
      @confirm="remove"
    />
  </v-card>
</template>
