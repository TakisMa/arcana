<script setup lang="ts">
import { ref } from 'vue'

defineOptions({ inheritAttrs: false })

/** A button that opens the file chooser for one file (an image unless `accept` says otherwise). */
withDefaults(
  defineProps<{ label: string; icon?: string; variant?: 'tonal' | 'flat' | 'text'; accept?: string; size?: string }>(),
  { icon: undefined, variant: 'tonal', accept: 'image/*', size: 'small' },
)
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
  <v-btn v-bind="$attrs" :variant="variant" color="primary" :size="size" :prepend-icon="icon" @click="input?.click()">
    {{ label }}
  </v-btn>
  <input ref="input" type="file" :accept="accept" hidden :aria-label="label" @change="picked" />
</template>
