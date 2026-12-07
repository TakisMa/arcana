<script setup>
import {computed} from 'vue'
import {mdiAlertCircle, mdiCloudCheck} from '@mdi/js'

const props = defineProps({status: {type: String, required: true}})

const view = computed(() => {
	switch (props.status) {
		case 'error':
			return {text: 'Not saved', icon: mdiAlertCircle, color: 'error'}
		case 'saving':
		case 'pending':
			return {text: 'Saving…', icon: mdiCloudCheck, color: 'medium-emphasis'}
		default:
			return {text: 'Saved', icon: mdiCloudCheck, color: 'medium-emphasis'}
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
