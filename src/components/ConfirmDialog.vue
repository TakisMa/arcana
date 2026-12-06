<script setup lang="ts">
/** Asks before a destructive action. The confirm button is the dialog's only colored action. */
defineProps<{ title: string; text: string; confirmText?: string }>()
const open = defineModel<boolean>({ required: true })
const emit = defineEmits<{ confirm: [] }>()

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
