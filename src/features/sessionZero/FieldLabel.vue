<script setup>
import HelpButton from './HelpButton.vue'

/** The line above a field: its label, whether it is optional, and what it is for. */
defineProps({
	label: {type: String, required: true},
	help: {type: String, required: true},
	forId: {type: String, default: undefined},
	required: {type: Boolean, default: false},
})
</script>

<template>
	<div class="d-flex align-center flex-wrap ga-2 mb-1">
		<component :is="forId ? 'label' : 'span'" :for="forId" class="text-body-2 font-weight-bold">
			{{ label }}<span v-if="required" class="text-primary" aria-hidden="true"> *</span>
		</component>
		<span v-if="!required" class="text-caption text-medium-emphasis">Optional</span>
		<HelpButton :topic="label" :text="help" />
	</div>
</template>
