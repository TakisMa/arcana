<script setup lang="ts">
import { computed, ref, toRef } from 'vue'
import { useRouter } from 'vue-router'
import { mdiArrowLeft, mdiChevronDown, mdiChevronUp, mdiDelete } from '@mdi/js'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import RichTextEditor from '@/components/RichTextEditor.vue'
import SaveStatus from '@/components/SaveStatus.vue'
import { useAutosave } from '@/composables/useAutosave'
import { sessionTitle } from '@/domain/sessions'
import type { Session } from '@/domain/types'
import { useSessionsStore } from '@/stores/records'
import { useWorkspaceStore } from '@/stores/workspace'
import { STATUS_LABELS, STATUS_OPTIONS } from './labels'

const props = defineProps<{ session: Session }>()
const sessions = useSessionsStore()
const workspace = useWorkspaceStore()
const router = useRouter()

const session = toRef(props, 'session')
const number = computed(() => sessions.numbers.get(props.session.id))
// Session Zero stays first, so only the others can be reordered.
const movable = computed(() => sessions.list.filter(s => !s.isZero))
const position = computed(() => movable.value.findIndex(s => s.id === props.session.id))

const { form, status, flush } = useAutosave(
  session,
  ['title', 'status', 'playedOn', 'description', 'plot', 'summary', 'generalNotes'],
  (id, patch) =>
    sessions.update(id, { ...patch, ...('playedOn' in patch ? { playedOn: patch.playedOn || null } : {}) }),
)

const confirmDelete = ref(false)

async function move(direction: -1 | 1) {
  await flush()
  await sessions.move(props.session.id, direction)
}

async function remove() {
  const ownerId = props.session.ownerId
  await workspace.remove('sessions', props.session.id)
  await router.replace({ name: 'sessions', params: { campaignId: ownerId } })
}
</script>

<template>
  <v-container class="py-6" style="max-width: 960px">
    <div class="d-flex align-center flex-wrap ga-2 mb-4">
      <v-btn
        :icon="mdiArrowLeft"
        variant="text"
        aria-label="Back to sessions"
        :to="{ name: 'sessions', params: { campaignId: session.ownerId } }"
      />
      <h2 class="arcana-heading text-h5 flex-grow-1">Session {{ number }}</h2>
      <SaveStatus :status="status" />
      <v-chip size="small" variant="outlined">{{ STATUS_LABELS[form.status] }}</v-chip>
      <v-btn
        v-if="!session.isZero"
        :icon="mdiChevronUp"
        variant="text"
        size="small"
        :disabled="position <= 0"
        aria-label="Move earlier"
        title="Move earlier"
        @click="move(-1)"
      />
      <v-btn
        v-if="!session.isZero"
        :icon="mdiChevronDown"
        variant="text"
        size="small"
        :disabled="position >= movable.length - 1"
        aria-label="Move later"
        title="Move later"
        @click="move(1)"
      />
      <v-btn
        :icon="mdiDelete"
        variant="text"
        size="small"
        color="error"
        aria-label="Delete session"
        title="Delete session"
        @click="confirmDelete = true"
      />
    </div>

    <div class="arcana-form-grid">
      <v-text-field
        v-model="form.title"
        label="Title"
        :placeholder="sessionTitle({ ...session, title: '' })"
        :autofocus="!session.title && !session.isZero"
        style="--arcana-span: 6"
      />
      <v-text-field
        :model-value="form.playedOn ?? ''"
        label="Played on"
        type="date"
        style="--arcana-span: 3"
        @update:model-value="form.playedOn = $event || null"
      />
      <v-select v-model="form.status" label="Status" :items="STATUS_OPTIONS" style="--arcana-span: 3" />
    </div>

    <div class="d-flex flex-column ga-6">
      <RichTextEditor v-model="form.description" label="Description" hint="What this session is about, at a glance." />
      <RichTextEditor
        v-model="form.plot"
        label="Plot"
        hint="Scenes, encounters, twists and secrets you plan to reveal."
        :min-height="180"
      />
      <RichTextEditor v-model="form.summary" label="Summary" hint="What actually happened at the table." />
      <RichTextEditor
        v-model="form.generalNotes"
        label="General notes"
        hint="Anything else: reminders, rulings, loot."
      />
    </div>

    <ConfirmDialog
      v-model="confirmDelete"
      title="Delete session?"
      :text="`Session ${number}${session.title ? `, “${session.title}”,` : ''} will be deleted.${session.isZero ? '' : ' Later sessions are renumbered.'} This can’t be undone.`"
      confirm-text="Delete session"
      @confirm="remove"
    />
  </v-container>
</template>
