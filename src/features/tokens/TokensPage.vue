<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { mdiChessPawn, mdiMagnify, mdiPlus } from '@mdi/js'
import MasterDetail from '@/components/MasterDetail.vue'
import NameDialog from '@/components/NameDialog.vue'
import { useEntities } from '@/composables/useEntities'
import { matchesQuery } from '@/domain/search'
import { sizeTitle } from '@/domain/tokens'
import type { Token } from '@/domain/types'
import { useTokensStore } from '@/stores/records'
import TokenAvatar from './TokenAvatar.vue'
import TokenEditor from './TokenEditor.vue'

const route = useRoute()
const router = useRouter()
const tokens = useTokensStore()
const entities = useEntities()

const campaignId = computed(() => route.params.campaignId as string)
const selected = computed(() => tokens.get(route.params.recordId as string | undefined))
const search = ref('')
const visible = computed(() => tokens.list.filter(token => matchesQuery(token.name, search.value)))

function subtitle(token: Token): string {
  const linked = token.linkedRef && entities.nameOf(token.linkedRef)
  return [sizeTitle(token.size), linked !== token.name && linked].filter(Boolean).join(' · ')
}

const creating = ref(false)
async function create(name: string) {
  const token = await tokens.create({ name })
  search.value = ''
  await router.push({ name: 'tokens', params: { campaignId: campaignId.value, recordId: token.id } })
}
</script>

<template>
  <MasterDetail title="Tokens" :show-detail="!!selected">
    <template #actions>
      <v-btn color="primary" variant="tonal" size="small" :prepend-icon="mdiPlus" @click="creating = true">
        New token
      </v-btn>
    </template>
    <template #filters>
      <div v-if="tokens.list.length" class="px-4 pb-2">
        <v-text-field
          v-model="search"
          :prepend-inner-icon="mdiMagnify"
          label="Search tokens"
          density="compact"
          hide-details
          clearable
        />
      </div>
    </template>
    <template #list>
      <v-list v-if="visible.length" nav density="comfortable" aria-label="Tokens">
        <v-list-item
          v-for="token in visible"
          :key="token.id"
          :to="{ name: 'tokens', params: { campaignId, recordId: token.id } }"
          :title="token.name || 'Unnamed'"
          :subtitle="subtitle(token)"
          color="primary"
        >
          <template #prepend>
            <TokenAvatar :token="token" class="me-4" />
          </template>
        </v-list-item>
      </v-list>
      <p v-else-if="tokens.list.length" class="px-4 text-body-2 text-medium-emphasis">No matches.</p>
      <p v-else class="px-4 text-body-2 text-medium-emphasis">No tokens yet.</p>
    </template>
    <template #detail>
      <TokenEditor v-if="selected" :key="selected.id" :token="selected" />
    </template>
    <template #empty>
      <v-empty-state
        :icon="mdiChessPawn"
        :title="tokens.list.length ? 'Select a token' : 'Make your first token'"
        text="Tokens stand for players, NPCs and monsters on your battle maps. Place one token as often as you need."
      >
        <template v-if="!tokens.list.length" #actions>
          <v-btn color="primary" :prepend-icon="mdiPlus" @click="creating = true">New token</v-btn>
        </template>
      </v-empty-state>
    </template>
  </MasterDetail>
  <NameDialog v-model="creating" title="New token" label="Token name" @submit="create" />
</template>
