<script setup>
import {ref} from 'vue'

defineOptions({inheritAttrs: false})

/** A button that opens the file chooser for one file (an image unless `accept` says otherwise). */
defineProps({
	label: {type: String, required: true},
	icon: {type: String, default: undefined},
	/** 'tonal', 'flat' or 'text'. */
	variant: {type: String, default: 'tonal'},
	accept: {type: String, default: 'image/*'},
	size: {type: String, default: 'small'},
})
const emit = defineEmits(['pick'])
const input = ref()

function picked(event) {
	const target = event.target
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
