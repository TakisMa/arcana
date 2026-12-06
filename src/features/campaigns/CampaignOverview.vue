<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import RichTextEditor from '@/components/RichTextEditor.vue'
import SaveStatus from '@/components/SaveStatus.vue'
import { useAutosave } from '@/composables/useAutosave'
import { requiredName } from '@/domain/validation'
import { useCampaignsStore } from '@/stores/campaigns'
import { ownedStores } from '@/stores/workspace'
import { CAMPAIGN_SECTIONS } from './sections'

const route = useRoute()
const campaigns = useCampaignsStore()
const stores = ownedStores()
const campaignId = computed(() => route.params.campaignId as string)
const campaign = computed(() => campaigns.get(campaignId.value))

const sectionCards = computed(() =>
  CAMPAIGN_SECTIONS.filter(section => section.kind).map(section => ({
    ...section,
    count: stores[section.kind!].list.length,
  })),
)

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
  <v-container class="py-6" style="max-width: 1100px">
    <div class="d-flex align-center mb-4">
      <h1 class="arcana-heading text-h4 flex-grow-1">Overview</h1>
      <SaveStatus :status="status" />
    </div>

    <v-row class="mb-2">
      <v-col v-for="card in sectionCards" :key="card.key" cols="6" sm="4" lg="3">
        <v-card :to="{ name: card.key, params: { campaignId } }" border class="h-100">
          <v-card-item>
            <template #prepend>
              <v-icon :icon="card.icon" color="primary" />
            </template>
            <v-card-title class="text-body-1">{{ card.title }}</v-card-title>
            <template #append>
              <span class="text-h5 font-weight-bold" :aria-label="`${card.count} ${card.title.toLowerCase()}`">
                {{ card.count }}
              </span>
            </template>
          </v-card-item>
          <v-card-text class="text-caption text-medium-emphasis">{{ card.description }}</v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <v-text-field v-model="form.name" label="Campaign name" :rules="[requiredName]" class="mb-2" />
    <RichTextEditor
      v-model="form.description"
      label="Description"
      hint="The premise, tone, setting and anything you want at hand."
      :min-height="200"
    />
  </v-container>
</template>
