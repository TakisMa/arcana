<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { mdiDiceD20 } from '@mdi/js'
import { useCampaignsStore } from '@/stores/campaigns'
import { useUiStore } from '@/stores/ui'

const campaigns = useCampaignsStore()
const ui = useUiStore()
const route = useRoute()

const campaign = computed(() => campaigns.get(route.params.campaignId as string | undefined))

onMounted(() => {
  if (!campaigns.loaded) void campaigns.load()
})
</script>

<template>
  <v-app>
    <v-app-bar flat border="b" density="comfortable">
      <template #prepend>
        <v-app-bar-nav-icon v-if="campaign" class="d-md-none" aria-label="Toggle sections" @click="ui.toggleDrawer()" />
      </template>
      <v-app-bar-title>
        <div class="d-flex align-center">
          <router-link to="/" class="arcana-brand" aria-label="Arcana, all campaigns">
            <v-icon :icon="mdiDiceD20" color="primary" class="mr-2" />
            <span class="arcana-heading">Arcana</span>
          </router-link>
          <template v-if="campaign">
            <span class="text-medium-emphasis mx-2" aria-hidden="true">/</span>
            <span class="text-body-1">{{ campaign.name }}</span>
          </template>
        </div>
      </v-app-bar-title>
    </v-app-bar>

    <router-view />

    <v-snackbar v-model="ui.notice.show" :color="ui.notice.color" timeout="4000" location="bottom right">
      {{ ui.notice.text }}
    </v-snackbar>
  </v-app>
</template>

<style scoped>
.arcana-brand {
  color: inherit;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
}
</style>
