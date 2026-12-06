<script setup lang="ts">
import { computed } from 'vue'
import { mdiAlertCircle, mdiCloudCheck } from '@mdi/js'
import type { SaveStatus } from '@/composables/useAutosave'

const props = defineProps<{ status: SaveStatus }>()

const view = computed(() => {
  switch (props.status) {
    case 'error':
      return { text: 'Not saved', icon: mdiAlertCircle, color: 'error' }
    case 'saving':
    case 'pending':
      return { text: 'Saving…', icon: mdiCloudCheck, color: 'medium-emphasis' }
    default:
      return { text: 'Saved', icon: mdiCloudCheck, color: 'medium-emphasis' }
  }
})
</script>

<template>
  <span
    class="d-inline-flex align-center ga-1 text-caption"
    :class="`text-${view.color}`"
    role="status"
    aria-live="polite"
  >
    <v-icon :icon="view.icon" size="small" />
    {{ view.text }}
  </span>
</template>
