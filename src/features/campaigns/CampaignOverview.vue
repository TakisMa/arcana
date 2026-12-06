<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import SaveStatus from '@/components/SaveStatus.vue'
import { useAutosave } from '@/composables/useAutosave'
import { requiredName } from '@/domain/validation'
import { useCampaignsStore } from '@/stores/campaigns'

const route = useRoute()
const campaigns = useCampaignsStore()
const campaign = computed(() => campaigns.get(route.params.campaignId as string))

const { form, status } = useAutosave(campaign, ['name', 'description'], (id, patch) => {
  // A blank name is never saved; the field shows why.
  if (patch.name !== undefined && requiredName(patch.name) !== true) {
    const { name: _name, ...rest } = patch
    return Object.keys(rest).length ? campaigns.update(id, rest) : Promise.resolve()
  }
  return campaigns.update(id, patch)
})
</script>

<template>
  <v-container class="py-6" style="max-width: 960px">
    <div class="d-flex align-center mb-4">
      <h1 class="arcana-heading text-h4 flex-grow-1">Overview</h1>
      <SaveStatus :status="status" />
    </div>
    <v-text-field v-model="form.name" label="Campaign name" :rules="[requiredName]" class="mb-2" />
    <v-textarea
      v-model="form.description"
      label="Description"
      rows="6"
      auto-grow
      hint="The premise, tone, setting and anything you want at hand."
      persistent-hint
    />
  </v-container>
</template>
