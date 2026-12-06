<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, toRef, watch } from 'vue'
import { mdiEyeOff } from '@mdi/js'
import { useAssetUrl } from '@/composables/useAssetUrl'
import { clampToMap, snapToGrid, tokenExtent, type Point } from '@/domain/grid'
import type { BattleMap, Id, Placement, Token } from '@/domain/types'
import TokenAvatar from '@/features/tokens/TokenAvatar.vue'

/**
 * A battle map: the image, its grid and the placed tokens. Drag the background to pan, use the wheel or the zoom
 * buttons to zoom, drag a token to move it. Tokens are buttons: Tab to one, then use the arrow keys to move it one
 * square, Delete to take it off the map. A move is saved once, when the token is dropped.
 */
const props = defineProps<{
  map: BattleMap
  tokens: ReadonlyMap<Id, Token>
  selectedId: Id | null
}>()
const emit = defineEmits<{
  select: [placementId: Id | null]
  move: [placementId: Id, to: Point]
  remove: [placementId: Id]
}>()

const MIN_ZOOM = 0.05
const MAX_ZOOM = 8

const imageUrl = useAssetUrl(toRef(() => props.map.imageAssetId))
const viewport = ref<HTMLElement>()
const view = reactive({ x: 0, y: 0, zoom: 1 })

/** The placement being dragged, at its unsnapped position. */
const drag = ref<{ id: Id; pointerId: number; start: Point; origin: Point; at: Point; moved: boolean } | null>(null)
const pan = ref<{ pointerId: number; start: Point; origin: Point } | null>(null)

const gridStep = computed(() => (props.map.grid.enabled && props.map.grid.size > 0 ? props.map.grid.size : 0))

function extentOf(placement: Placement): number {
  return tokenExtent(props.tokens.get(placement.tokenId)?.size ?? 1, props.map.grid)
}

function positionOf(placement: Placement): Point {
  return drag.value?.id === placement.id ? drag.value.at : placement
}

function settle(placement: Placement, point: Point): Point {
  const extent = extentOf(placement)
  return clampToMap(snapToGrid(point, props.map.grid), extent, props.map.width, props.map.height)
}

// ── View ────────────────────────────────────────────────────────────────────────────────────────────────────────

function clampZoom(zoom: number) {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom))
}

/** Zooms by `factor`, keeping the map point under `anchor` (viewport pixels) in place. */
function zoomBy(factor: number, anchor?: Point) {
  adjusted = true
  const box = viewport.value?.getBoundingClientRect()
  const at = anchor ?? { x: (box?.width ?? 0) / 2, y: (box?.height ?? 0) / 2 }
  const zoom = clampZoom(view.zoom * factor)
  const ratio = zoom / view.zoom
  view.x = at.x - (at.x - view.x) * ratio
  view.y = at.y - (at.y - view.y) * ratio
  view.zoom = zoom
}

/** Shows the whole map, centered, and keeps it fitted until the view is moved again. */
function fitView() {
  adjusted = false
  fit()
}

function fit() {
  const box = viewport.value?.getBoundingClientRect()
  if (!box || !props.map.width || !props.map.height || !box.width || !box.height) return
  view.zoom = clampZoom(Math.min(box.width / props.map.width, box.height / props.map.height) * 0.95)
  view.x = (box.width - props.map.width * view.zoom) / 2
  view.y = (box.height - props.map.height * view.zoom) / 2
}

/** The map point at the center of the viewport, where new tokens are placed. */
function center(): Point {
  const box = viewport.value?.getBoundingClientRect()
  if (!box) return { x: 0, y: 0 }
  return { x: (box.width / 2 - view.x) / view.zoom, y: (box.height / 2 - view.y) / view.zoom }
}

function onWheel(event: WheelEvent) {
  event.preventDefault()
  const box = viewport.value!.getBoundingClientRect()
  zoomBy(Math.exp(-event.deltaY * 0.0015), { x: event.clientX - box.left, y: event.clientY - box.top })
}

/** Until the DM pans or zooms, the map keeps fitting the viewport as it resizes (window, details panel). */
let adjusted = false
let resizeObserver: ResizeObserver | undefined
onMounted(() => {
  resizeObserver = new ResizeObserver(() => {
    if (!adjusted) fit()
  })
  if (viewport.value) resizeObserver.observe(viewport.value)
})
onBeforeUnmount(() => resizeObserver?.disconnect())
watch(
  () => [props.map.imageAssetId, props.map.width, props.map.height],
  () => {
    adjusted = false
    fit()
  },
)

// ── Pointer ─────────────────────────────────────────────────────────────────────────────────────────────────────

function onStagePointerDown(event: PointerEvent) {
  if (event.button !== 0 || drag.value) return
  emit('select', null)
  pan.value = { pointerId: event.pointerId, start: { x: event.clientX, y: event.clientY }, origin: { ...view } }
  viewport.value?.setPointerCapture(event.pointerId)
}

function onTokenPointerDown(event: PointerEvent, placement: Placement) {
  if (event.button !== 0) return
  event.stopPropagation()
  emit('select', placement.id)
  drag.value = {
    id: placement.id,
    pointerId: event.pointerId,
    start: { x: event.clientX, y: event.clientY },
    origin: { x: placement.x, y: placement.y },
    at: { x: placement.x, y: placement.y },
    moved: false,
  }
  viewport.value?.setPointerCapture(event.pointerId)
}

function onPointerMove(event: PointerEvent) {
  if (drag.value && event.pointerId === drag.value.pointerId) {
    const dx = (event.clientX - drag.value.start.x) / view.zoom
    const dy = (event.clientY - drag.value.start.y) / view.zoom
    drag.value.at = { x: drag.value.origin.x + dx, y: drag.value.origin.y + dy }
    drag.value.moved ||= Math.abs(dx) + Math.abs(dy) > 2 / view.zoom
  } else if (pan.value && event.pointerId === pan.value.pointerId) {
    adjusted = true
    view.x = pan.value.origin.x + event.clientX - pan.value.start.x
    view.y = pan.value.origin.y + event.clientY - pan.value.start.y
  }
}

function onPointerUp(event: PointerEvent) {
  const current = drag.value
  if (current && event.pointerId === current.pointerId) {
    drag.value = null
    const placement = props.map.placements.find(p => p.id === current.id)
    if (placement && current.moved) {
      const to = settle(placement, current.at)
      if (to.x !== placement.x || to.y !== placement.y) emit('move', placement.id, to)
    }
  }
  if (pan.value && event.pointerId === pan.value.pointerId) pan.value = null
}

// ── Keyboard ────────────────────────────────────────────────────────────────────────────────────────────────────

const ARROWS: Record<string, Point> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
}

function onTokenKeydown(event: KeyboardEvent, placement: Placement) {
  const arrow = ARROWS[event.key]
  if (arrow) {
    event.preventDefault()
    const step = gridStep.value || 10
    const to = settle(placement, { x: placement.x + arrow.x * step, y: placement.y + arrow.y * step })
    if (to.x !== placement.x || to.y !== placement.y) emit('move', placement.id, to)
  } else if (event.key === 'Delete' || event.key === 'Backspace') {
    event.preventDefault()
    emit('remove', placement.id)
  } else if (event.key === 'Escape') {
    emit('select', null)
  }
}

function onViewportKeydown(event: KeyboardEvent) {
  if (event.target !== viewport.value) return
  if (event.key === '+' || event.key === '=') zoomBy(1.25)
  else if (event.key === '-') zoomBy(0.8)
  else if (event.key === '0') fitView()
}

function label(placement: Placement): string {
  const token = props.tokens.get(placement.tokenId)
  return `${token?.name || 'Unnamed token'}${placement.hidden ? ', hidden from players' : ''}`
}

defineExpose({ zoomBy, fit: fitView, center })
</script>

<template>
  <div
    ref="viewport"
    class="arcana-map"
    :class="{ 'arcana-map--panning': pan }"
    tabindex="0"
    role="application"
    :aria-label="`Battle map ${map.name}. Drag to pan, scroll or press plus and minus to zoom, 0 to fit.`"
    @pointerdown="onStagePointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
    @wheel="onWheel"
    @keydown="onViewportKeydown"
  >
    <div
      class="arcana-map__stage"
      :style="{
        width: `${map.width}px`,
        height: `${map.height}px`,
        transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`,
      }"
    >
      <img v-if="imageUrl" :src="imageUrl" :alt="map.name" class="arcana-map__image" draggable="false" />
      <svg
        v-if="gridStep"
        class="arcana-map__grid"
        :width="map.width"
        :height="map.height"
        aria-hidden="true"
        data-testid="map-grid"
      >
        <defs>
          <pattern
            :id="`grid-${map.id}`"
            :width="gridStep"
            :height="gridStep"
            :x="map.grid.offsetX"
            :y="map.grid.offsetY"
            patternUnits="userSpaceOnUse"
          >
            <path :d="`M ${gridStep} 0 L 0 0 0 ${gridStep}`" fill="none" :stroke-width="Math.max(1, 1 / view.zoom)" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" :fill="`url(#grid-${map.id})`" />
      </svg>
      <button
        v-for="placement in map.placements"
        :key="placement.id"
        type="button"
        class="arcana-map__token"
        :class="{
          'arcana-map__token--selected': placement.id === selectedId,
          'arcana-map__token--hidden': placement.hidden,
          'arcana-map__token--dragging': drag?.id === placement.id,
        }"
        :style="{
          left: `${positionOf(placement).x}px`,
          top: `${positionOf(placement).y}px`,
          width: `${extentOf(placement)}px`,
          height: `${extentOf(placement)}px`,
        }"
        :aria-label="label(placement)"
        :aria-pressed="placement.id === selectedId"
        :data-placement-id="placement.id"
        @pointerdown="onTokenPointerDown($event, placement)"
        @keydown="onTokenKeydown($event, placement)"
        @focus="emit('select', placement.id)"
      >
        <TokenAvatar
          v-if="tokens.get(placement.tokenId)"
          :token="tokens.get(placement.tokenId)!"
          :size="extentOf(placement)"
          class="arcana-map__avatar"
          :style="{ fontSize: `${extentOf(placement) * 0.45}px` }"
        />
        <v-icon v-if="placement.hidden" :icon="mdiEyeOff" class="arcana-map__hidden-icon" size="small" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.arcana-map {
  position: relative;
  overflow: hidden;
  touch-action: none;
  user-select: none;
  cursor: grab;
  background: rgb(var(--v-theme-background));
}
.arcana-map:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: -2px;
}
.arcana-map--panning {
  cursor: grabbing;
}
.arcana-map__stage {
  position: absolute;
  left: 0;
  top: 0;
  transform-origin: 0 0;
}
.arcana-map__image {
  display: block;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.arcana-map__grid {
  position: absolute;
  inset: 0;
  pointer-events: none;
  stroke: rgba(var(--v-theme-on-background), 0.35);
}
.arcana-map__token {
  position: absolute;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: none;
  cursor: grab;
  touch-action: none;
}
.arcana-map__token:focus-visible,
.arcana-map__token--selected {
  outline: 3px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
}
.arcana-map__token--dragging {
  cursor: grabbing;
  z-index: 1;
}
.arcana-map__token--hidden .arcana-map__avatar {
  opacity: 0.45;
}
.arcana-map__avatar {
  pointer-events: none;
}
.arcana-map__hidden-icon {
  position: absolute;
  right: -4px;
  top: -4px;
  border-radius: 50%;
  background: rgb(var(--v-theme-surface));
  color: rgb(var(--v-theme-on-surface));
}
</style>
