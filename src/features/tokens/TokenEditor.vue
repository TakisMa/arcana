<script setup lang="ts">
import { computed, ref, toRef } from 'vue'
import { useRouter } from 'vue-router'
import { useTheme } from 'vuetify'
import { mdiArrowLeft, mdiDelete, mdiImagePlus, mdiImageRemove, mdiMap } from '@mdi/js'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import SaveStatus from '@/components/SaveStatus.vue'
import { useAutosave } from '@/composables/useAutosave'
import { useEntities } from '@/composables/useEntities'
import { CREATURE_SIZES, mapsUsingToken } from '@/domain/tokens'
import type { EntityRef, EntityType, Token } from '@/domain/types'
import { requiredName } from '@/domain/validation'
import { ENTITY_LABELS } from '@/features/entities/labels'
import { useMapsStore, useTokensStore } from '@/stores/records'
import { useUiStore } from '@/stores/ui'
import { useWorkspaceStore } from '@/stores/workspace'
import ImagePicker from '@/components/ImagePicker.vue'
import TokenAvatar from './TokenAvatar.vue'

const props = defineProps<{ token: Token }>()
const tokens = useTokensStore()
const maps = useMapsStore()
const workspace = useWorkspaceStore()
const ui = useUiStore()
const entities = useEntities()
const router = useRouter()
const theme = useTheme()

const token = toRef(props, 'token')
const { form, status } = useAutosave(token, ['name', 'size', 'color'], (id, patch) => {
  const { name, ...rest } = patch
  const next = name !== undefined && requiredName(name) === true ? { ...rest, name: name.trim() } : rest
  return Object.keys(next).length ? tokens.update(id, next) : Promise.resolve()
})

const sizeItems = CREATURE_SIZES.map(size => ({ title: size.title, value: size.squares }))

/** Swatches come from the theme, so tokens match the rest of the app; any other color can still be picked. */
const swatches = computed(() => {
  const colors = theme.current.value.colors
  return [
    [colors.primary, colors.secondary],
    [colors.antagonist, colors.ally],
    [colors.info, colors.neutral],
  ].filter((pair): pair is string[] => pair.every(Boolean))
})

const linkTypes: EntityType[] = ['player', 'npc']
const linkItems = computed(() =>
  linkTypes.flatMap(type =>
    entities.list(type).map(entity => ({
      title: entity.name || 'Unnamed',
      subtitle: ENTITY_LABELS[type].singular,
      value: `${type}:${entity.id}`,
    })),
  ),
)
const linked = computed({
  get: () => (props.token.linkedRef ? `${props.token.linkedRef.type}:${props.token.linkedRef.id}` : null),
  set: value => {
    const [type, id] = value ? value.split(':') : []
    const linkedRef: EntityRef | null = type && id ? { type: type as EntityType, id } : null
    void tokens.update(props.token.id, { linkedRef })
  },
})

const usedOn = computed(() => mapsUsingToken(props.token.id, maps.list))
const placements = computed(() => usedOn.value.reduce((sum, entry) => sum + entry.count, 0))

async function setImage(file: File | null) {
  try {
    await tokens.setImage(props.token.id, file)
  } catch (error) {
    ui.notify(error instanceof Error ? error.message : 'The image could not be saved.', 'error')
  }
}

const confirmDelete = ref(false)
async function remove() {
  const ownerId = props.token.ownerId
  await workspace.remove('tokens', props.token.id)
  await router.replace({ name: 'tokens', params: { campaignId: ownerId } })
}
</script>

<template>
  <v-container class="py-6" style="max-width: 960px">
    <div class="d-flex align-center flex-wrap ga-2 mb-4">
      <v-btn
        class="d-md-none"
        :icon="mdiArrowLeft"
        variant="text"
        aria-label="Back to tokens"
        :to="{ name: 'tokens', params: { campaignId: token.ownerId } }"
      />
      <h2 class="arcana-heading text-h5 flex-grow-1">{{ token.name || 'Unnamed token' }}</h2>
      <SaveStatus :status="status" />
      <v-btn
        :icon="mdiDelete"
        variant="text"
        size="small"
        color="error"
        aria-label="Delete token"
        title="Delete token"
        @click="confirmDelete = true"
      />
    </div>

    <v-row>
      <v-col cols="12" md="7">
        <v-text-field v-model="form.name" label="Name" :rules="[requiredName]" />
        <v-select v-model="form.size" :items="sizeItems" label="Size" hint="Squares on a 5-foot grid" persistent-hint />
        <v-autocomplete
          v-model="linked"
          :items="linkItems"
          label="Stands for"
          hint="The player or NPC this token represents"
          persistent-hint
          clearable
          class="mt-4"
        >
          <template #item="{ props: itemProps, item }">
            <v-list-item v-bind="itemProps" :subtitle="item.raw.subtitle" />
          </template>
        </v-autocomplete>
        <div v-if="token.linkedRef" class="mt-2">
          <v-btn variant="text" size="small" :to="entities.routeOf(token.linkedRef, token.ownerId)">
            Open {{ entities.nameOf(token.linkedRef) }}
          </v-btn>
        </div>

        <h3 class="text-subtitle-1 mt-6 mb-2">On maps</h3>
        <v-list v-if="usedOn.length" density="compact" aria-label="Maps with this token">
          <v-list-item
            v-for="entry in usedOn"
            :key="entry.map.id"
            :prepend-icon="mdiMap"
            :to="{ name: 'maps', params: { campaignId: token.ownerId, recordId: entry.map.id } }"
            :title="entry.map.name || 'Unnamed map'"
            :subtitle="entry.count > 1 ? `Placed ${entry.count} times` : undefined"
          />
        </v-list>
        <p v-else class="text-body-2 text-medium-emphasis">Not placed on any map yet.</p>
      </v-col>

      <v-col cols="12" md="5">
        <div class="d-flex align-center ga-4 mb-4">
          <TokenAvatar :token="{ ...token, name: form.name, color: form.color }" size="96" />
          <div class="d-flex flex-column ga-2">
            <ImagePicker
              :label="token.imageAssetId ? 'Replace image' : 'Add image'"
              :icon="mdiImagePlus"
              @pick="setImage"
            />
            <v-btn
              v-if="token.imageAssetId"
              variant="text"
              size="small"
              :prepend-icon="mdiImageRemove"
              @click="setImage(null)"
            >
              Remove image
            </v-btn>
          </div>
        </div>
        <v-color-picker
          v-model="form.color"
          mode="hex"
          :modes="['hex']"
          show-swatches
          :swatches="swatches"
          elevation="0"
          width="100%"
          aria-label="Token color"
        />
      </v-col>
    </v-row>

    <ConfirmDialog
      v-model="confirmDelete"
      title="Delete this token?"
      :text="
        placements
          ? `“${token.name}” and its ${placements} ${placements === 1 ? 'placement' : 'placements'} on maps will be deleted.`
          : `“${token.name}” will be deleted.`
      "
      confirm-text="Delete token"
      @confirm="remove"
    />
  </v-container>
</template>
