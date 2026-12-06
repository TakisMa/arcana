<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { EntityType, Id } from '@/domain/types'
import type { EntitySummary } from '@/composables/useEntities'
import { ENTITY_LABELS, LINK_LABEL_SUGGESTIONS } from './labels'

/** Adds a connection (pick who, describe how), or edits an existing connection's description. */
const props = defineProps<{
  type: EntityType
  options: EntitySummary[]
  /** When set, the dialog edits this connection; the other end can't change. */
  editing?: { targetId: Id; targetName: string; label: string } | null
}>()
const open = defineModel<boolean>({ required: true })
const emit = defineEmits<{ save: [value: { targetId: Id; label: string }] }>()

const targetId = ref<Id | null>(null)
const label = ref('')
const labels = computed(() => ENTITY_LABELS[props.type])
const items = computed(() =>
  props.editing
    ? [{ title: props.editing.targetName, value: props.editing.targetId }]
    : props.options.map(option => ({ title: option.name || 'Unnamed', value: option.id })),
)

watch(open, isOpen => {
  if (!isOpen) return
  targetId.value = props.editing?.targetId ?? null
  label.value = props.editing?.label ?? ''
})

function save() {
  if (!targetId.value) return
  emit('save', { targetId: targetId.value, label: (label.value ?? '').trim() })
  open.value = false
}
</script>

<template>
  <v-dialog v-model="open" max-width="480">
    <v-form @submit.prevent="save">
      <v-card :title="editing ? 'Edit connection' : `Add ${labels.singular} connection`">
        <v-card-text class="d-flex flex-column ga-2">
          <v-autocomplete
            v-model="targetId"
            :items="items"
            :label="labels.singular"
            :disabled="!!editing"
            :no-data-text="`No ${labels.plural.toLowerCase()} left to connect. Create one first.`"
            :autofocus="!editing"
          />
          <v-combobox
            v-model="label"
            :items="LINK_LABEL_SUGGESTIONS"
            label="Relationship (optional)"
            hint="For example: rival, sister, owes a debt to."
            persistent-hint
            :autofocus="!!editing"
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="open = false">Cancel</v-btn>
          <v-btn type="submit" color="primary" variant="flat" :disabled="!targetId">
            {{ editing ? 'Save' : 'Add' }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-form>
  </v-dialog>
</template>
