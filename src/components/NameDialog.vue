<script setup>
import {ref, watch} from 'vue'
import {normalizeName, requiredName} from '@/domain/validation'

/**
 * Asks for a name, the only required input for any new record. Extra optional fields go in the default slot.
 * Emits the trimmed name.
 */
const props = defineProps({
	title: {type: String, required: true},
	label: {type: String, default: undefined},
	submitText: {type: String, default: undefined},
	initial: {type: String, default: undefined},
})
const open = defineModel({type: Boolean, required: true})
const emit = defineEmits(['submit'])

const name = ref('')
const valid = ref(false)

watch(open, isOpen => {
	if (isOpen) name.value = props.initial ?? ''
})

function submit() {
	if (requiredName(name.value) !== true) return
	emit('submit', normalizeName(name.value))
	open.value = false
}
</script>

<template>
	<v-dialog v-model="open" max-width="480">
		<v-form v-model="valid" @submit.prevent="submit">
			<v-card :title="title">
				<v-card-text>
					<v-text-field v-model="name" :label="label ?? 'Name'" :rules="[requiredName]" autofocus />
					<slot />
				</v-card-text>
				<v-card-actions>
					<v-spacer />
					<v-btn variant="text" @click="open = false">Cancel</v-btn>
					<v-btn type="submit" color="primary" variant="flat" :disabled="!valid">{{
						submitText ?? 'Create'
					}}</v-btn>
				</v-card-actions>
			</v-card>
		</v-form>
	</v-dialog>
</template>
