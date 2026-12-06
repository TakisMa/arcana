<script setup lang="ts">
import { ref } from 'vue'

/** A button that opens the file chooser for one image. */
withDefaults(defineProps<{ label: string; icon?: string; variant?: 'tonal' | 'flat' | 'text' }>(), {
  icon: undefined,
  variant: 'tonal',
})
const emit = defineEmits<{ pick: [file: File] }>()
const input = ref<HTMLInputElement>()

function picked(event: Event) {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  target.value = ''
  if (file) emit('pick', file)
}
</script>

<template>
  <v-btn :variant="variant" color="primary" size="small" :prepend-icon="icon" @click="input?.click()">
    {{ label }}
  </v-btn>
  <input ref="input" type="file" accept="image/*" hidden :aria-label="label" @change="picked" />
</template>
