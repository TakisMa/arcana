<script setup>
import {computed, ref, watch} from 'vue'
import {useRoute} from 'vue-router'
import {mdiBookOpenPageVariant} from '@mdi/js'
import {useCampaignsStore} from '@/stores/campaigns'
import {useWorkspaceStore} from '@/stores/workspace'

// The campaign's sections are links in the app bar (App.vue), so the workspace has no drawer of its own.
const route = useRoute()
const campaigns = useCampaignsStore()
const workspace = useWorkspaceStore()

const campaignId = computed(() => route.params.campaignId)
const missing = ref(false)

watch(
	campaignId,
	async id => {
		missing.value = false
		if (!campaigns.loaded) await campaigns.load()
		if (!campaigns.get(id)) {
			missing.value = true
			workspace.close()
			return
		}
		await workspace.open(id)
	},
	{immediate: true},
)

const ready = computed(() => !missing.value && workspace.ownerId === campaignId.value)
</script>

<template>
	<v-main>
		<v-empty-state
			v-if="missing"
			:icon="mdiBookOpenPageVariant"
			headline="Campaign not found"
			text="It may have been deleted. Your other campaigns are in the library."
		>
			<template #actions>
				<v-btn color="primary" to="/">Back to campaigns</v-btn>
			</template>
		</v-empty-state>
		<v-progress-linear v-else-if="!ready" indeterminate color="primary" />
		<!-- Keyed by section: sections that share a page component (players, NPCs…) must not reuse its instance. -->
		<router-view v-else v-slot="{Component, route: current}">
			<component :is="Component" :key="`${campaignId}:${String(current.name)}`" />
		</router-view>
	</v-main>
</template>
