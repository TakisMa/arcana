<script setup>
/** Asks before a destructive action. The confirm button is the dialog's only colored action. */
defineProps({
	title: {type: String, required: true},
	text: {type: String, required: true},
	confirmText: {type: String, default: undefined},
})
const open = defineModel({type: Boolean, required: true})
const emit = defineEmits(['confirm'])

function confirm() {
	open.value = false
	emit('confirm')
}
</script>

<template>
	<v-dialog v-model="open" max-width="460">
		<v-card :title="title">
			<v-card-text>{{ text }}</v-card-text>
			<v-card-actions>
				<v-spacer />
				<v-btn variant="text" @click="open = false">Cancel</v-btn>
				<v-btn color="error" variant="flat" @click="confirm">{{ confirmText ?? 'Delete' }}</v-btn>
			</v-card-actions>
		</v-card>
	</v-dialog>
</template>
