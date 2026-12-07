<script setup>
import {ref} from 'vue'
import FilePicker from '@/components/FilePicker.vue'
import {appendDocument} from '@/domain/text'
import HelpButton from './HelpButton.vue'
import ManuscriptEditor from './ManuscriptEditor.vue'

/** The world manuscript: written here, or brought in from a document the DM reviews before it is applied. */
defineProps({fileName: {type: String, default: 'world manuscript'}})
const manuscript = defineModel('manuscript', {type: String, default: ''})
const notes = defineModel('notes', {type: String, default: ''})

const MAX_DOCUMENT_BYTES = 2 * 1024 * 1024
const ROUTES = [
	{key: 'write', title: 'Write in ARCANA', text: 'Continue directly in your workspace.'},
	{key: 'import', title: 'Import a document', text: 'Review the text before applying it.'},
]

const mode = ref('write')
/** The picked document awaiting review: `{name, text}`. */
const draft = ref(null)
const problem = ref('')

async function pick(file) {
	problem.value = ''
	draft.value = null
	if (!/\.(md|markdown|txt)$/i.test(file.name)) problem.value = 'Choose a Markdown (.md) or text (.txt) file.'
	else if (file.size > MAX_DOCUMENT_BYTES) problem.value = 'This document is larger than 2 MB.'
	else draft.value = {name: file.name, text: await file.text()}
}

/** Adds the reviewed text after what is already there; nothing is replaced. */
function apply(target) {
	const model = target === 'notes' ? notes : manuscript
	model.value = appendDocument(model.value, draft.value.text)
	draft.value = null
	mode.value = 'write'
}
</script>

<template>
	<v-sheet border rounded="lg" class="pa-4">
		<p class="arcana-eyebrow">Writing studio · DM only</p>
		<div class="d-flex align-center ga-2 mb-2">
			<h3 class="arcana-heading text-h6">World manuscript</h3>
			<HelpButton
				topic="World manuscript"
				text="History, factions, geography, secrets: anything about your world. Only you see it."
			/>
		</div>
		<p class="text-body-2 text-medium-emphasis mb-3">
			Write here or import a document. Both routes use the same preparation data. You can switch without losing
			text.
		</p>

		<div class="arcana-cards mb-4" style="--arcana-card-min: 300px">
			<v-card
				v-for="route in ROUTES"
				:key="route.key"
				border
				flat
				role="button"
				:variant="mode === route.key ? 'tonal' : 'flat'"
				:color="mode === route.key ? 'primary' : 'surface-variant'"
				:aria-pressed="mode === route.key"
				@click="mode = route.key"
			>
				<div class="pa-3">
					<div class="font-weight-bold">{{ route.title }}</div>
					<div class="text-caption">{{ route.text }}</div>
				</div>
			</v-card>
		</div>

		<!-- v-show keeps the editor and its undo history while the import route is open. -->
		<ManuscriptEditor
			v-show="mode === 'write'"
			v-model="manuscript"
			label="World manuscript"
			:file-name="fileName"
		/>

		<div v-if="mode === 'import'">
			<FilePicker label="Choose a document" accept=".md,.markdown,.txt,text/markdown,text/plain" @pick="pick" />
			<p class="text-caption text-medium-emphasis mt-2">Markdown or plain text, up to 2 MB.</p>
			<v-alert v-if="problem" type="error" variant="tonal" density="compact" class="mt-3">{{ problem }}</v-alert>
			<v-sheet v-if="draft" border rounded="lg" class="pa-3 mt-3">
				<p class="text-body-2 font-weight-bold mb-2">Review “{{ draft.name }}”</p>
				<pre class="preview text-body-2 mb-3" tabindex="0">{{ draft.text }}</pre>
				<div class="d-flex flex-wrap ga-2">
					<v-btn color="primary" variant="flat" @click="apply('manuscript')">Add to manuscript</v-btn>
					<v-btn color="primary" variant="tonal" @click="apply('notes')">Add to imported notes</v-btn>
					<v-btn variant="text" @click="draft = null">Discard</v-btn>
				</div>
			</v-sheet>
		</div>

		<v-expansion-panels class="mt-3" flat>
			<v-expansion-panel bg-color="transparent">
				<v-expansion-panel-title class="px-0">Imported notes · optional</v-expansion-panel-title>
				<v-expansion-panel-text>
					<v-textarea
						v-model="notes"
						label="Imported notes"
						hint="Reference text to keep beside the manuscript."
						persistent-hint
						rows="4"
						auto-grow
					/>
				</v-expansion-panel-text>
			</v-expansion-panel>
		</v-expansion-panels>
	</v-sheet>
</template>

<style scoped>
.preview {
	max-height: 280px;
	overflow: auto;
	white-space: pre-wrap;
	overflow-wrap: anywhere;
	font-family: inherit;
}
</style>
