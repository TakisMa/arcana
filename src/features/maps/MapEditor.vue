<script setup lang="ts">
import { computed, ref, toRef } from 'vue'
import { useRouter } from 'vue-router'
import {
  mdiArrowLeft,
  mdiDelete,
  mdiEye,
  mdiEyeOff,
  mdiFitToScreen,
  mdiGrid,
  mdiImageEdit,
  mdiInformationOutline,
  mdiMagnifyMinusOutline,
  mdiMagnifyPlusOutline,
  mdiPlus,
  mdiClose,
  mdiChessPawn,
  mdiMapMarkerRemove,
  mdiPencil,
} from '@mdi/js'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import FilePicker from '@/components/FilePicker.vue'
import NameDialog from '@/components/NameDialog.vue'
import RichTextEditor from '@/components/RichTextEditor.vue'
import SaveStatus from '@/components/SaveStatus.vue'
import { readImageSize } from '@/composables/images'
import { useAutosave } from '@/composables/useAutosave'
import { clampToMap, freeSpot, snapToGrid, tokenExtent, type Point } from '@/domain/grid'
import type { BattleMap, EntityRef, GridSettings, Id, Token } from '@/domain/types'
import { requiredName } from '@/domain/validation'
import TokenAvatar from '@/features/tokens/TokenAvatar.vue'
import { useLocationsStore, useMapsStore, useNpcsStore, usePlayersStore, useTokensStore } from '@/stores/records'
import { useUiStore } from '@/stores/ui'
import { useWorkspaceStore } from '@/stores/workspace'
import MapCanvas from './MapCanvas.vue'

const props = defineProps<{ map: BattleMap }>()
const maps = useMapsStore()
const tokens = useTokensStore()
const players = usePlayersStore()
const npcs = useNpcsStore()
const locations = useLocationsStore()
const workspace = useWorkspaceStore()
const ui = useUiStore()
const router = useRouter()

const map = toRef(props, 'map')
const canvas = ref<InstanceType<typeof MapCanvas>>()
const { form, status } = useAutosave(map, ['name', 'notes'], (id, patch) => {
  const { name, ...rest } = patch
  const next = name !== undefined && requiredName(name) === true ? { ...rest, name: name.trim() } : rest
  return Object.keys(next).length ? maps.update(id, next) : Promise.resolve()
})

function report(error: unknown, fallback: string) {
  ui.notify(error instanceof Error ? error.message : fallback, 'error')
}

// ── Image ───────────────────────────────────────────────────────────────────────────────────────────────────────

async function setImage(file: File) {
  try {
    const size = await readImageSize(file)
    await maps.setImage(props.map.id, file, size)
  } catch (error) {
    report(error, 'The image could not be saved.')
  }
}

// ── Tokens ──────────────────────────────────────────────────────────────────────────────────────────────────────

const selectedId = ref<Id | null>(null)
const selected = computed(() => props.map.placements.find(p => p.id === selectedId.value) ?? null)
const selectedToken = computed(() => (selected.value ? tokens.get(selected.value.tokenId) : undefined))

/** Players and NPCs that have no token yet: picking one makes its token and places it. */
const withoutToken = computed(() => {
  const linked = new Set(tokens.list.map(token => token.linkedRef && `${token.linkedRef.type}:${token.linkedRef.id}`))
  return [
    ...players.list.map(record => ({ ref: { type: 'player', id: record.id } as EntityRef, name: record.name })),
    ...npcs.list.map(record => ({ ref: { type: 'npc', id: record.id } as EntityRef, name: record.name })),
  ].filter(entry => !linked.has(`${entry.ref.type}:${entry.ref.id}`))
})

/** Where a new token goes: the free spot nearest the middle of what's on screen, snapped and kept on the map. */
function dropPoint(token: Token): Point {
  const { grid, width, height } = props.map
  const extent = tokenExtent(token.size, grid)
  const center = canvas.value?.center() ?? { x: width / 2, y: height / 2 }
  const start = clampToMap(
    snapToGrid({ x: center.x - extent / 2, y: center.y - extent / 2 }, grid),
    extent,
    width,
    height,
  )
  const taken = props.map.placements.map(p => ({
    x: p.x,
    y: p.y,
    extent: tokenExtent(tokens.get(p.tokenId)?.size ?? 1, grid),
  }))
  return freeSpot(start, extent, taken, grid, width, height)
}

async function place(token: Token) {
  try {
    const placement = await maps.place(props.map.id, token.id, dropPoint(token))
    selectedId.value = placement.id
  } catch (error) {
    report(error, 'The token could not be placed.')
  }
}

async function placeNew(name: string, linkedRef: EntityRef | null = null) {
  try {
    await place(await tokens.create({ name, linkedRef }))
  } catch (error) {
    report(error, 'The token could not be created.')
  }
}

const naming = ref(false)

function move(placementId: Id, to: Point) {
  maps.movePlacement(props.map.id, placementId, to).catch(error => report(error, 'The move could not be saved.'))
}

function removePlacement(placementId: Id) {
  if (selectedId.value === placementId) selectedId.value = null
  maps.removePlacement(props.map.id, placementId).catch(error => report(error, 'The token could not be removed.'))
}

function toggleHidden() {
  if (!selected.value) return
  maps
    .setPlacementHidden(props.map.id, selected.value.id, !selected.value.hidden)
    .catch(error => report(error, 'The change could not be saved.'))
}

// ── Grid ────────────────────────────────────────────────────────────────────────────────────────────────────────

function setGrid(patch: Partial<GridSettings>) {
  maps.updateGrid(props.map.id, patch).catch(error => report(error, 'The grid could not be saved.'))
}

function gridNumber(key: 'size' | 'offsetX' | 'offsetY', value: number | null) {
  const number = Number(value)
  if (!Number.isFinite(number) || (key === 'size' && number < 5)) return
  setGrid({ [key]: number })
}

// ── Details ─────────────────────────────────────────────────────────────────────────────────────────────────────

const showDetails = ref(false)
const locationItems = computed(() => locations.list.map(location => ({ title: location.name, value: location.id })))

function setLocation(locationId: Id | null) {
  maps.update(props.map.id, { locationId: locationId ?? null }).catch(error => report(error, 'Not saved.'))
}

const confirmDelete = ref(false)
async function remove() {
  const ownerId = props.map.ownerId
  await workspace.remove('maps', props.map.id)
  await router.replace({ name: 'maps', params: { campaignId: ownerId } })
}
</script>

<template>
  <div class="arcana-map-editor">
    <div class="d-flex align-center flex-wrap ga-1 px-2 py-2">
      <v-btn
        class="d-md-none"
        :icon="mdiArrowLeft"
        variant="text"
        aria-label="Back to maps"
        :to="{ name: 'maps', params: { campaignId: map.ownerId } }"
      />
      <h2 class="arcana-heading text-h6 px-2 text-truncate flex-grow-1">{{ map.name || 'Unnamed map' }}</h2>
      <SaveStatus :status="status" />

      <template v-if="map.imageAssetId">
        <v-menu :close-on-content-click="true" max-height="420">
          <template #activator="{ props: menu }">
            <v-btn v-bind="menu" color="primary" variant="tonal" size="small" :prepend-icon="mdiPlus">
              Add token
            </v-btn>
          </template>
          <v-list density="compact" aria-label="Tokens to place" min-width="260">
            <v-list-subheader v-if="tokens.list.length">Tokens</v-list-subheader>
            <v-list-item v-for="token in tokens.list" :key="token.id" :title="token.name" @click="place(token)">
              <template #prepend><TokenAvatar :token="token" size="28" class="me-3" /></template>
            </v-list-item>
            <template v-if="withoutToken.length">
              <v-list-subheader>Make a token for</v-list-subheader>
              <v-list-item
                v-for="entry in withoutToken"
                :key="entry.ref.id"
                :title="entry.name"
                :subtitle="entry.ref.type === 'player' ? 'Player' : 'NPC'"
                :prepend-icon="mdiChessPawn"
                @click="placeNew(entry.name, entry.ref)"
              />
            </template>
            <v-divider class="my-1" />
            <v-list-item :prepend-icon="mdiPlus" title="New token…" @click="naming = true" />
          </v-list>
        </v-menu>

        <v-menu :close-on-content-click="false">
          <template #activator="{ props: menu }">
            <v-btn v-bind="menu" variant="text" size="small" :prepend-icon="mdiGrid">Grid</v-btn>
          </template>
          <v-card min-width="280" title="Grid">
            <v-card-text>
              <v-switch
                :model-value="map.grid.enabled"
                label="Show grid and snap tokens"
                color="primary"
                hide-details
                @update:model-value="setGrid({ enabled: !!$event })"
              />
              <v-number-input
                :model-value="map.grid.size"
                label="Square size (pixels)"
                :min="5"
                :step="1"
                control-variant="split"
                density="compact"
                class="mt-2"
                :disabled="!map.grid.enabled"
                @update:model-value="gridNumber('size', $event)"
              />
              <div class="d-flex ga-2">
                <v-number-input
                  :model-value="map.grid.offsetX"
                  label="Offset X"
                  :step="1"
                  control-variant="stacked"
                  density="compact"
                  :disabled="!map.grid.enabled"
                  @update:model-value="gridNumber('offsetX', $event)"
                />
                <v-number-input
                  :model-value="map.grid.offsetY"
                  label="Offset Y"
                  :step="1"
                  control-variant="stacked"
                  density="compact"
                  :disabled="!map.grid.enabled"
                  @update:model-value="gridNumber('offsetY', $event)"
                />
              </div>
              <p class="text-caption text-medium-emphasis">
                Match the square size and offset to the grid printed on your map image.
              </p>
            </v-card-text>
          </v-card>
        </v-menu>

        <v-btn
          :icon="mdiMagnifyMinusOutline"
          variant="text"
          size="small"
          aria-label="Zoom out"
          title="Zoom out"
          @click="canvas?.zoomBy(0.8)"
        />
        <v-btn
          :icon="mdiMagnifyPlusOutline"
          variant="text"
          size="small"
          aria-label="Zoom in"
          title="Zoom in"
          @click="canvas?.zoomBy(1.25)"
        />
        <v-btn
          :icon="mdiFitToScreen"
          variant="text"
          size="small"
          aria-label="Fit map to screen"
          title="Fit map to screen"
          @click="canvas?.fit()"
        />
      </template>
      <v-btn
        :icon="mdiInformationOutline"
        variant="text"
        size="small"
        :aria-pressed="showDetails"
        :color="showDetails ? 'primary' : undefined"
        aria-label="Map details"
        title="Map details"
        @click="showDetails = !showDetails"
      />
    </div>

    <div class="arcana-map-editor__body">
      <div v-if="map.imageAssetId" class="arcana-map-editor__canvas">
        <v-sheet
          v-if="selected"
          color="surface-variant"
          class="arcana-map-editor__selection d-flex align-center ga-1 ps-3 pe-1 py-1"
          rounded
          elevation="4"
          role="region"
          aria-label="Selected token"
        >
          <TokenAvatar v-if="selectedToken" :token="selectedToken" size="24" />
          <span class="text-body-2 flex-grow-1 text-truncate me-2">
            {{ selectedToken?.name || 'Unnamed token' }}
            <span v-if="selected.hidden" class="text-medium-emphasis">· hidden from players</span>
          </span>
          <v-btn
            :icon="selected.hidden ? mdiEye : mdiEyeOff"
            variant="text"
            size="small"
            :aria-label="selected.hidden ? 'Reveal to players' : 'Hide from players'"
            :title="selected.hidden ? 'Reveal to players' : 'Hide from players'"
            @click="toggleHidden"
          />
          <v-btn
            v-if="selectedToken"
            :icon="mdiPencil"
            variant="text"
            size="small"
            aria-label="Edit token"
            title="Edit token"
            :to="{ name: 'tokens', params: { campaignId: map.ownerId, recordId: selectedToken.id } }"
          />
          <v-btn
            :icon="mdiMapMarkerRemove"
            variant="text"
            size="small"
            color="error"
            aria-label="Remove from map"
            title="Remove from map"
            @click="removePlacement(selected.id)"
          />
          <v-btn
            :icon="mdiClose"
            variant="text"
            size="small"
            aria-label="Clear selection"
            title="Clear selection"
            @click="selectedId = null"
          />
        </v-sheet>

        <MapCanvas
          ref="canvas"
          class="arcana-map-editor__stage"
          :map="map"
          :tokens="tokens.records"
          :selected-id="selectedId"
          @select="selectedId = $event"
          @move="move"
          @remove="removePlacement"
        />
      </div>
      <v-empty-state
        v-else
        class="arcana-map-editor__canvas"
        :icon="mdiImageEdit"
        title="Add a map image"
        text="Use any PNG, JPEG, WebP, GIF, AVIF or SVG image. It stays in this browser."
      >
        <template #actions>
          <FilePicker label="Upload map image" variant="flat" @pick="setImage" />
        </template>
      </v-empty-state>

      <v-sheet
        v-if="showDetails"
        class="arcana-map-editor__details pa-4"
        border="s"
        aria-label="Map details"
        role="region"
      >
        <v-text-field v-model="form.name" label="Name" :rules="[requiredName]" />
        <v-autocomplete
          :model-value="map.locationId"
          :items="locationItems"
          label="Location"
          clearable
          @update:model-value="setLocation"
        />
        <div v-if="map.imageAssetId" class="d-flex align-center ga-2 mb-4">
          <FilePicker label="Replace image" :icon="mdiImageEdit" @pick="setImage" />
          <span class="text-caption text-medium-emphasis">{{ map.width }} × {{ map.height }} px</span>
        </div>
        <RichTextEditor v-model="form.notes" label="Notes" />
        <v-btn class="mt-4" color="error" variant="text" :prepend-icon="mdiDelete" @click="confirmDelete = true">
          Delete map
        </v-btn>
      </v-sheet>
    </div>

    <NameDialog
      v-model="naming"
      title="New token"
      label="Token name"
      submit-text="Create and place"
      @submit="placeNew"
    />
    <ConfirmDialog
      v-model="confirmDelete"
      title="Delete this map?"
      :text="`“${map.name}”, its image and its token placements will be deleted. The tokens stay in your library.`"
      confirm-text="Delete map"
      @confirm="remove"
    />
  </div>
</template>

<style scoped>
.arcana-map-editor {
  display: flex;
  flex-direction: column;
  height: calc(100dvh - var(--v-layout-top, 0px));
}
.arcana-map-editor__body {
  position: relative;
  display: flex;
  flex: 1;
  min-height: 0;
}
.arcana-map-editor__selection {
  position: absolute;
  top: 8px;
  left: 50%;
  z-index: 1;
  width: max-content;
  max-width: calc(100% - 16px);
  transform: translateX(-50%);
}
.arcana-map-editor__canvas {
  position: relative;
  flex: 1;
  min-width: 0;
}
.arcana-map-editor__stage {
  position: absolute;
  inset: 0;
}
.arcana-map-editor__details {
  width: 360px;
  max-width: 100%;
  overflow-y: auto;
}
@media (max-width: 599px) {
  .arcana-map-editor__details {
    position: absolute;
    inset: 0;
    width: auto;
    z-index: 2;
  }
}
</style>
