<script setup>
import {computed, ref, watch} from 'vue'
import {useRoute} from 'vue-router'
import {useDisplay} from 'vuetify'
import {mdiBookOpenPageVariant} from '@mdi/js'
import {useCampaignsStore} from '@/stores/campaigns'
import {useSessionsStore} from '@/stores/records'
import {useUiStore} from '@/stores/ui'
import {useWorkspaceStore} from '@/stores/workspace'
import {CAMPAIGN_SECTIONS} from './sections'

const route = useRoute()
const campaigns = useCampaignsStore()
const workspace = useWorkspaceStore()
const ui = useUiStore()
const {mdAndUp} = useDisplay()

const campaignId = computed(() => route.params.campaignId)
const campaign = computed(() => campaigns.get(campaignId.value))
const missing = ref(false)

// Session Zero brings its own section navigation in place of the campaign's.
const sessions = useSessionsStore()
const inSessionZero = computed(() => route.name === 'sessions' && !!sessions.get(route.params.recordId)?.isZero)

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

const drawer = computed({
	get: () => ui.drawer ?? mdAndUp.value,
	set: value => (ui.drawer = value),
})
const ready = computed(() => !missing.value && workspace.ownerId === campaignId.value)
</script>

<template>
	<v-navigation-drawer v-if="campaign && !inSessionZero" v-model="drawer" :permanent="mdAndUp" width="240">
		<v-list nav density="comfortable" aria-label="Campaign sections">
			<v-list-item
				v-for="section in CAMPAIGN_SECTIONS"
				:key="section.key"
				:to="{name: section.key, params: {campaignId}}"
				:prepend-icon="section.icon"
				:title="section.title"
				:exact="section.key === 'overview'"
				color="primary"
			/>
		</v-list>
	</v-navigation-drawer>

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
