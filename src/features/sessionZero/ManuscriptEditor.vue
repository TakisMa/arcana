<script setup>
import {computed, nextTick, onBeforeUnmount, ref, watch} from 'vue'
import {EditorContent, useEditor} from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import Highlight from '@tiptap/extension-highlight'
import {TaskItem, TaskList} from '@tiptap/extension-list'
import {TableKit} from '@tiptap/extension-table'
import TextAlign from '@tiptap/extension-text-align'
import {Markdown} from '@tiptap/markdown'
import {
	mdiChevronDown,
	mdiFormatAlignCenter,
	mdiFormatAlignJustify,
	mdiFormatAlignLeft,
	mdiFormatAlignRight,
	mdiFormatBold,
	mdiFormatItalic,
	mdiFormatListBulleted,
	mdiFormatListChecks,
	mdiFormatListNumbered,
	mdiFormatQuoteClose,
	mdiFormatStrikethrough,
	mdiFormatUnderline,
	mdiLink,
	mdiLinkOff,
	mdiMagnify,
	mdiMinus,
	mdiRedo,
	mdiTable,
	mdiTuneVariant,
	mdiUndo,
} from '@mdi/js'
import {downloadBlob} from '@/composables/download'
import {countWords, findMatches} from '@/domain/text'
import {alignedNodes} from './markdownAlign'

/** The long-form writing editor: a Markdown value with a full toolbar, read mode, full screen and export. */
const props = defineProps({
	label: {type: String, required: true},
	fileName: {type: String, default: 'manuscript'},
})
const model = defineModel({type: String, default: ''})

let lastEmitted = model.value
const text = ref('')
const reading = ref(false)
const fullscreen = ref(false)
const spellcheck = ref(true)
const largeText = ref(false)

const editor = useEditor({
	content: model.value,
	contentType: 'markdown',
	extensions: [
		StarterKit.configure({link: {openOnClick: false}, paragraph: false, heading: false}),
		...alignedNodes(() => editor.value.schema),
		Highlight,
		TaskList,
		TaskItem.configure({nested: true}),
		TableKit,
		TextAlign.configure({types: ['heading', 'paragraph']}),
		Markdown,
	],
	editorProps: {
		attributes: {'aria-label': props.label, 'aria-multiline': 'true', role: 'textbox'},
	},
	onCreate: ({editor: instance}) => (text.value = instance.getText()),
	onUpdate: ({editor: instance}) => {
		text.value = instance.getText()
		lastEmitted = instance.isEmpty ? '' : instance.getMarkdown()
		model.value = lastEmitted
	},
})

const words = computed(() => countWords(text.value))
const wordCount = new Intl.NumberFormat()

// Outside changes (an imported document) replace the content without emitting an update.
watch(model, value => {
	if (!editor.value || value === lastEmitted) return
	lastEmitted = value
	editor.value.commands.setContent(value, {contentType: 'markdown', emitUpdate: false})
	text.value = editor.value.getText()
})

watch(reading, value => editor.value?.setEditable(!value, false))

onBeforeUnmount(() => editor.value?.destroy())

const chain = () => editor.value.chain().focus()
const isActive = (name, attributes) => !!editor.value?.isActive(name, attributes)

const STYLES = [
	{title: 'Paragraph', level: 0},
	{title: 'Heading 1', level: 1},
	{title: 'Heading 2', level: 2},
	{title: 'Heading 3', level: 3},
]
const currentStyle = computed(() => STYLES.find(style => style.level && isActive('heading', {level: style.level})))

function setStyle(level) {
	if (level) chain().setHeading({level}).run()
	else chain().setParagraph().run()
}

const toggle = (icon, label, command, name) => ({
	icon,
	label,
	run: () => chain()[command]().run(),
	active: () => isActive(name),
})
const align = (icon, label, value) => ({
	icon,
	label,
	run: () => chain().setTextAlign(value).run(),
	active: () => isActive({textAlign: value}),
})

const groups = [
	[
		toggle(mdiFormatBold, 'Bold', 'toggleBold', 'bold'),
		toggle(mdiFormatItalic, 'Italic', 'toggleItalic', 'italic'),
		toggle(mdiFormatUnderline, 'Underline', 'toggleUnderline', 'underline'),
		toggle(mdiFormatStrikethrough, 'Strikethrough', 'toggleStrike', 'strike'),
	],
	[
		align(mdiFormatAlignLeft, 'Align left', 'left'),
		align(mdiFormatAlignCenter, 'Align center', 'center'),
		align(mdiFormatAlignRight, 'Align right', 'right'),
		align(mdiFormatAlignJustify, 'Justify', 'justify'),
	],
	[
		toggle(mdiFormatListBulleted, 'Bulleted list', 'toggleBulletList', 'bulletList'),
		toggle(mdiFormatListNumbered, 'Numbered list', 'toggleOrderedList', 'orderedList'),
		toggle(mdiFormatListChecks, 'Checklist', 'toggleTaskList', 'taskList'),
		toggle(mdiFormatQuoteClose, 'Quote', 'toggleBlockquote', 'blockquote'),
		{icon: mdiMinus, label: 'Divider line', run: () => chain().setHorizontalRule().run()},
	],
	[
		{icon: mdiUndo, label: 'Undo', run: () => chain().undo().run(), enabled: () => !!editor.value?.can().undo()},
		{icon: mdiRedo, label: 'Redo', run: () => chain().redo().run(), enabled: () => !!editor.value?.can().redo()},
	],
]

const linkOpen = ref(false)
const linkUrl = ref('')

function openLink() {
	linkUrl.value = editor.value.getAttributes('link').href ?? ''
	linkOpen.value = true
}

function applyLink() {
	const href = linkUrl.value.trim()
	linkOpen.value = false
	if (!href) return
	if (editor.value.state.selection.empty && !isActive('link')) {
		chain()
			.insertContent({type: 'text', text: href, marks: [{type: 'link', attrs: {href}}]})
			.run()
	} else {
		chain().extendMarkRange('link').setLink({href}).run()
	}
}

const tableActions = computed(() =>
	isActive('table')
		? [
				{title: 'Add row below', run: () => chain().addRowAfter().run()},
				{title: 'Add column right', run: () => chain().addColumnAfter().run()},
				{title: 'Delete row', run: () => chain().deleteRow().run()},
				{title: 'Delete column', run: () => chain().deleteColumn().run()},
				{title: 'Delete table', run: () => chain().deleteTable().run()},
			]
		: [{title: 'Insert table', run: () => chain().insertTable({rows: 3, cols: 3, withHeaderRow: true}).run()}],
)

const searching = ref(false)
const query = ref('')
const matchIndex = ref(0)
const searchInput = ref()

/** Document positions of every match; a match never spans two blocks. */
function matches() {
	const found = []
	editor.value.state.doc.descendants((node, position) => {
		if (!node.isTextblock) return true
		for (const {from, to} of findMatches(node.textBetween(0, node.content.size, undefined, ' '), query.value)) {
			found.push({from: position + 1 + from, to: position + 1 + to})
		}
		return false
	})
	return found
}

const matchCount = computed(() => (text.value !== undefined && query.value && editor.value ? matches().length : 0))

function findNext(step = 1) {
	const found = matches()
	if (!found.length) return
	matchIndex.value = (matchIndex.value + step + found.length) % found.length
	editor.value.chain().setTextSelection(found[matchIndex.value]).scrollIntoView().run()
}

watch(query, () => (matchIndex.value = -1))

async function toggleSearch() {
	searching.value = !searching.value
	if (!searching.value) return
	await nextTick()
	searchInput.value?.focus()
}

const EXPORTS = [
	{title: 'Markdown (.md)', extension: 'md', type: 'text/markdown', content: () => editor.value.getMarkdown()},
	{title: 'Web page (.html)', extension: 'html', type: 'text/html', content: () => htmlDocument()},
	{title: 'Plain text (.txt)', extension: 'txt', type: 'text/plain', content: () => editor.value.getText()},
]

function htmlDocument() {
	return `<!doctype html>\n<meta charset="utf-8">\n${editor.value.getHTML()}\n`
}

function exportAs(format) {
	const blob = new Blob([format.content()], {type: `${format.type};charset=utf-8`})
	const name = props.fileName.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'manuscript'
	downloadBlob(blob, `${name}.${format.extension}`)
}

watch([editor, spellcheck], () => editor.value?.view.dom.setAttribute('spellcheck', String(spellcheck.value)), {
	flush: 'post',
})

defineExpose({editor})
</script>

<template>
	<div>
		<!-- Full screen moves the editor out of the page, so the app bar and side panel can't cover it. -->
		<Teleport to=".v-application" :disabled="!fullscreen">
			<v-sheet
				border
				rounded="lg"
				class="manuscript pa-3"
				:class="{'manuscript--fullscreen': fullscreen}"
				@keydown.esc="fullscreen = false"
			>
				<div class="d-flex flex-wrap justify-end ga-1 mb-2">
					<v-btn
						variant="text"
						size="small"
						:active="reading"
						:aria-pressed="reading"
						@click="reading = !reading"
					>
						{{ reading ? 'Edit mode' : 'Read mode' }}
					</v-btn>
					<v-btn variant="text" size="small" :aria-pressed="fullscreen" @click="fullscreen = !fullscreen">
						{{ fullscreen ? 'Exit fullscreen' : 'Fullscreen' }}
					</v-btn>
					<v-menu>
						<template #activator="{props: activator}">
							<v-btn v-bind="activator" variant="tonal" size="small" :append-icon="mdiChevronDown"
								>Export</v-btn
							>
						</template>
						<v-list density="compact">
							<v-list-item
								v-for="format in EXPORTS"
								:key="format.extension"
								:title="format.title"
								@click="exportAs(format)"
							/>
						</v-list>
					</v-menu>
				</div>

				<v-sheet
					v-if="!reading"
					border
					rounded="lg"
					class="d-flex flex-wrap align-center ga-1 pa-2 mb-2"
					role="toolbar"
					:aria-label="`${label} formatting`"
				>
					<v-menu>
						<template #activator="{props: activator}">
							<v-btn v-bind="activator" variant="text" size="small" :append-icon="mdiChevronDown">
								{{ currentStyle?.title ?? 'Paragraph' }}
							</v-btn>
						</template>
						<v-list density="compact">
							<v-list-item
								v-for="style in STYLES"
								:key="style.level"
								:title="style.title"
								@click="setStyle(style.level)"
							/>
						</v-list>
					</v-menu>

					<template v-for="(group, groupIndex) in groups" :key="groupIndex">
						<v-divider vertical class="mx-1" />
						<!-- mousedown.prevent keeps focus and selection in the text. -->
						<v-btn
							v-for="action in group"
							:key="action.label"
							:icon="action.icon"
							size="small"
							variant="text"
							density="comfortable"
							color="primary"
							:active="action.active?.() ?? false"
							:disabled="!editor || (action.enabled ? !action.enabled() : false)"
							:aria-label="action.label"
							:aria-pressed="action.active ? action.active() : undefined"
							:title="action.label"
							@mousedown.prevent
							@click="action.run"
						/>
					</template>

					<v-divider vertical class="mx-1" />
					<v-btn
						:icon="mdiLink"
						size="small"
						variant="text"
						density="comfortable"
						color="primary"
						aria-label="Add link"
						title="Add link"
						@click="openLink"
					/>
					<v-btn
						:icon="mdiLinkOff"
						size="small"
						variant="text"
						density="comfortable"
						color="primary"
						aria-label="Remove link"
						title="Remove link"
						:disabled="!isActive('link')"
						@click="chain().extendMarkRange('link').unsetLink().run()"
					/>
					<v-menu>
						<template #activator="{props: activator}">
							<v-btn
								v-bind="activator"
								:icon="mdiTable"
								size="small"
								variant="text"
								density="comfortable"
								color="primary"
								aria-label="Table"
								title="Table"
							/>
						</template>
						<v-list density="compact">
							<v-list-item
								v-for="action in tableActions"
								:key="action.title"
								:title="action.title"
								@click="action.run"
							/>
						</v-list>
					</v-menu>
					<v-btn
						:icon="mdiMagnify"
						size="small"
						variant="text"
						density="comfortable"
						color="primary"
						aria-label="Find in text"
						title="Find in text"
						:aria-pressed="searching"
						@click="toggleSearch"
					/>
					<v-menu :close-on-content-click="false">
						<template #activator="{props: activator}">
							<v-btn
								v-bind="activator"
								:icon="mdiTuneVariant"
								size="small"
								variant="text"
								density="comfortable"
								color="primary"
								aria-label="Editor options"
								title="Editor options"
							/>
						</template>
						<v-card border class="px-4 py-1">
							<v-switch
								v-model="spellcheck"
								label="Spell check"
								color="primary"
								density="compact"
								hide-details
							/>
							<v-switch
								v-model="largeText"
								label="Larger text"
								color="primary"
								density="compact"
								hide-details
							/>
						</v-card>
					</v-menu>
				</v-sheet>

				<div v-if="searching" class="d-flex align-center ga-2 mb-2">
					<v-text-field
						ref="searchInput"
						v-model="query"
						label="Find in text"
						density="compact"
						hide-details
						@keydown.enter.prevent="findNext($event.shiftKey ? -1 : 1)"
					/>
					<span class="text-caption text-medium-emphasis" role="status">{{ matchCount }} found</span>
					<v-btn variant="text" size="small" :disabled="!matchCount" @click="findNext()">Next match</v-btn>
				</div>

				<EditorContent
					:editor="editor"
					class="manuscript__content"
					:class="{'manuscript__content--large': largeText, 'manuscript__content--reading': reading}"
				/>
				<div class="text-caption text-medium-emphasis mt-1">
					{{ wordCount.format(words) }} {{ words === 1 ? 'word' : 'words' }}
				</div>

				<v-dialog v-model="linkOpen" max-width="460">
					<v-card title="Add link">
						<v-card-text>
							<v-text-field v-model="linkUrl" label="Web address" autofocus @keydown.enter="applyLink" />
						</v-card-text>
						<v-card-actions>
							<v-spacer />
							<v-btn variant="text" @click="linkOpen = false">Cancel</v-btn>
							<v-btn color="primary" variant="flat" :disabled="!linkUrl.trim()" @click="applyLink"
								>Add link</v-btn
							>
						</v-card-actions>
					</v-card>
				</v-dialog>
			</v-sheet>
		</Teleport>
	</div>
</template>

<style scoped>
.manuscript--fullscreen {
	position: fixed;
	inset: 0;
	z-index: 1100;
	display: flex;
	flex-direction: column;
	border-radius: 0 !important;
}
.manuscript--fullscreen .manuscript__content {
	flex: 1;
	min-height: 0;
}
.manuscript__content {
	min-height: 192px;
	overflow: auto;
	cursor: text;
	border: thin solid rgba(var(--v-border-color), 0.38);
	border-radius: 8px;
	display: flex;
	flex-direction: column;
}
.manuscript__content:focus-within {
	border-color: rgb(var(--v-theme-primary));
}
.manuscript__content--reading {
	border-color: transparent;
	cursor: auto;
}
.manuscript__content--large {
	font-size: 1.2rem;
}
.manuscript__content :deep(.ProseMirror) {
	flex: 1;
	outline: none;
	padding: 12px 16px;
	line-height: 1.6;
	white-space: pre-wrap;
	overflow-wrap: break-word;
}
.manuscript__content :deep(.ProseMirror > * + *) {
	margin-top: 0.6em;
}
.manuscript__content :deep(h1) {
	font-size: 1.6em;
}
.manuscript__content :deep(h2) {
	font-size: 1.35em;
}
.manuscript__content :deep(h3) {
	font-size: 1.1em;
}
.manuscript__content :deep(ul),
.manuscript__content :deep(ol) {
	padding-left: 1.5em;
}
.manuscript__content :deep(ul[data-type='taskList']) {
	list-style: none;
	padding-left: 0;
}
.manuscript__content :deep(ul[data-type='taskList'] li) {
	display: flex;
	gap: 8px;
}
.manuscript__content :deep(ul[data-type='taskList'] li > div) {
	flex: 1;
}
.manuscript__content :deep(blockquote) {
	border-left: 3px solid rgb(var(--v-theme-secondary));
	padding-left: 1em;
}
.manuscript__content :deep(a) {
	color: rgb(var(--v-theme-primary));
}
.manuscript__content :deep(table) {
	width: 100%;
	border-collapse: collapse;
	table-layout: fixed;
}
.manuscript__content :deep(th),
.manuscript__content :deep(td) {
	border: thin solid rgba(var(--v-border-color), 0.38);
	padding: 4px 8px;
	text-align: left;
	vertical-align: top;
}
.manuscript__content :deep(.selectedCell) {
	background: rgba(var(--v-theme-primary), 0.16);
}
</style>
