<script setup lang="ts">
import { onBeforeUnmount, watch } from 'vue'
import { EditorContent, useEditor } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import Highlight from '@tiptap/extension-highlight'
import { Markdown } from '@tiptap/markdown'
import {
  mdiFormatBold,
  mdiFormatHeader2,
  mdiFormatHeader3,
  mdiFormatItalic,
  mdiFormatListBulleted,
  mdiFormatListNumbered,
  mdiFormatQuoteClose,
  mdiFormatStrikethrough,
  mdiMarker,
  mdiRedo,
  mdiUndo,
} from '@mdi/js'

/** A rich-text field whose value is Markdown. */
const props = defineProps<{ label: string; hint?: string; minHeight?: number }>()
const model = defineModel<string>({ default: '' })

let lastEmitted = model.value

const editor = useEditor({
  content: model.value,
  contentType: 'markdown',
  extensions: [StarterKit.configure({ link: { openOnClick: false } }), Highlight, Markdown],
  editorProps: {
    attributes: {
      'aria-label': props.label,
      'aria-multiline': 'true',
      role: 'textbox',
      class: 'arcana-prose',
    },
  },
  onUpdate: ({ editor: instance }) => {
    lastEmitted = instance.isEmpty ? '' : instance.getMarkdown()
    model.value = lastEmitted
  },
})

// Outside changes (another record, a restore) replace the content without emitting an update.
watch(model, value => {
  if (!editor.value || value === lastEmitted) return
  lastEmitted = value
  editor.value.commands.setContent(value, { contentType: 'markdown', emitUpdate: false })
})

onBeforeUnmount(() => editor.value?.destroy())

type Action = { icon: string; label: string; run: () => void; active?: () => boolean; enabled?: () => boolean }
const chain = () => editor.value!.chain().focus()
const actions: (Action | 'divider')[] = [
  { icon: mdiFormatBold, label: 'Bold', run: () => chain().toggleBold().run(), active: () => isActive('bold') },
  { icon: mdiFormatItalic, label: 'Italic', run: () => chain().toggleItalic().run(), active: () => isActive('italic') },
  {
    icon: mdiFormatStrikethrough,
    label: 'Strikethrough',
    run: () => chain().toggleStrike().run(),
    active: () => isActive('strike'),
  },
  {
    icon: mdiMarker,
    label: 'Highlight',
    run: () => chain().toggleHighlight().run(),
    active: () => isActive('highlight'),
  },
  'divider',
  {
    icon: mdiFormatHeader2,
    label: 'Heading',
    run: () => chain().toggleHeading({ level: 2 }).run(),
    active: () => isActive('heading', { level: 2 }),
  },
  {
    icon: mdiFormatHeader3,
    label: 'Subheading',
    run: () => chain().toggleHeading({ level: 3 }).run(),
    active: () => isActive('heading', { level: 3 }),
  },
  {
    icon: mdiFormatListBulleted,
    label: 'Bulleted list',
    run: () => chain().toggleBulletList().run(),
    active: () => isActive('bulletList'),
  },
  {
    icon: mdiFormatListNumbered,
    label: 'Numbered list',
    run: () => chain().toggleOrderedList().run(),
    active: () => isActive('orderedList'),
  },
  {
    icon: mdiFormatQuoteClose,
    label: 'Quote',
    run: () => chain().toggleBlockquote().run(),
    active: () => isActive('blockquote'),
  },
  'divider',
  { icon: mdiUndo, label: 'Undo', run: () => chain().undo().run(), enabled: () => !!editor.value?.can().undo() },
  { icon: mdiRedo, label: 'Redo', run: () => chain().redo().run(), enabled: () => !!editor.value?.can().redo() },
]

function isActive(name: string, attributes?: Record<string, unknown>) {
  return !!editor.value?.isActive(name, attributes)
}

defineExpose({ editor })
</script>

<template>
  <div class="arcana-rte">
    <div class="text-body-2 text-medium-emphasis mb-1">{{ label }}</div>
    <v-sheet border rounded="lg" class="arcana-rte__frame">
      <v-toolbar
        density="compact"
        color="transparent"
        class="arcana-rte__toolbar px-1"
        :aria-label="`${label} formatting`"
      >
        <!-- mousedown.prevent keeps focus and selection in the text, so formatting applies where the DM is typing. -->
        <template v-for="(action, index) in actions" :key="index">
          <v-divider v-if="action === 'divider'" vertical class="mx-1 my-2" />
          <v-btn
            v-else
            :icon="action.icon"
            size="small"
            variant="text"
            density="comfortable"
            :active="action.active?.() ?? false"
            :disabled="!editor || (action.enabled ? !action.enabled() : false)"
            :aria-label="action.label"
            :aria-pressed="action.active ? action.active() : undefined"
            :title="action.label"
            color="primary"
            @mousedown.prevent
            @click="action.run"
          />
        </template>
      </v-toolbar>
      <v-divider />
      <EditorContent :editor="editor" class="arcana-rte__content" :style="{ minHeight: `${minHeight ?? 120}px` }" />
    </v-sheet>
    <div v-if="hint" class="text-caption text-medium-emphasis mt-1 px-4">{{ hint }}</div>
  </div>
</template>

<style scoped>
.arcana-rte__frame:focus-within {
  border-color: rgb(var(--v-theme-primary)) !important;
}
.arcana-rte__toolbar {
  flex-wrap: wrap;
}
.arcana-rte__content {
  padding: 12px 16px;
  cursor: text;
}
.arcana-rte__content :deep(.arcana-prose) {
  outline: none;
  min-height: inherit;
  line-height: 1.6;
}
.arcana-rte__content :deep(.arcana-prose > * + *) {
  margin-top: 0.6em;
}
.arcana-rte__content :deep(h2) {
  font-size: 1.35rem;
  font-weight: 600;
}
.arcana-rte__content :deep(h3) {
  font-size: 1.1rem;
  font-weight: 600;
}
.arcana-rte__content :deep(ul),
.arcana-rte__content :deep(ol) {
  padding-left: 1.5em;
}
.arcana-rte__content :deep(blockquote) {
  border-left: 3px solid rgb(var(--v-theme-secondary));
  padding-left: 1em;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.arcana-rte__content :deep(mark) {
  background: rgba(var(--v-theme-secondary), 0.35);
  color: inherit;
  border-radius: 2px;
  padding: 0 2px;
}
.arcana-rte__content :deep(code) {
  background: rgba(var(--v-theme-on-surface), 0.08);
  border-radius: 4px;
  padding: 0 4px;
}
</style>
