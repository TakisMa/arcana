<script setup>
import {computed, onMounted} from 'vue'
import {useRoute} from 'vue-router'
import {useDisplay} from 'vuetify'
import {mdiDiceD20} from '@mdi/js'
import CampaignNav from '@/features/campaigns/CampaignNav.vue'
import {useCampaignsStore} from '@/stores/campaigns'
import {useUiStore} from '@/stores/ui'

const campaigns = useCampaignsStore()
const ui = useUiStore()
const route = useRoute()
const {mdAndUp} = useDisplay()

const campaign = computed(() => campaigns.get(route.params.campaignId))

onMounted(() => {
	if (!campaigns.loaded) void campaigns.load()
})
</script>

<template>
	<v-app>
		<v-app-bar flat border="b" density="comfortable">
			<v-app-bar-title class="mr-4" style="flex: 0 0 auto">
				<div class="d-flex align-center">
					<router-link to="/" class="arcana-brand" aria-label="Arcana, all campaigns">
						<v-icon :icon="mdiDiceD20" color="primary" class="mr-2" />
						<span class="arcana-heading">Arcana</span>
					</router-link>
					<template v-if="campaign">
						<span class="text-medium-emphasis mx-2" aria-hidden="true">/</span>
						<span class="arcana-campaign-name text-body-1 text-truncate">{{ campaign.name }}</span>
					</template>
				</div>
			</v-app-bar-title>
			<!-- The campaign's sections: beside the title from md, on a row of their own below it on small screens. -->
			<CampaignNav
				v-if="campaign && mdAndUp"
				:campaign-id="campaign.id"
				class="flex-grow-1"
				style="min-width: 0"
			/>
			<template v-if="campaign && !mdAndUp" #extension>
				<CampaignNav :campaign-id="campaign.id" class="w-100" />
			</template>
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

.arcana-campaign-name {
	max-width: 240px;
}
</style>
