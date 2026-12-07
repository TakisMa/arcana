<script setup>
import {ref, watch} from 'vue'
import {mdiDelete, mdiDownload, mdiMap} from '@mdi/js'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import {downloadBlob} from '@/composables/download'
import {WORLD_MAP_TYPES} from '@/domain/campaigns'
import {storage} from '@/services/storage'
import {useCampaignsStore} from '@/stores/campaigns'
import {useUiStore} from '@/stores/ui'
import HelpButton from './HelpButton.vue'

/** World map files (images or PDF) kept with the campaign for reference. */
const props = defineProps({campaign: {type: Object, required: true}})
const campaigns = useCampaignsStore()
const ui = useUiStore()

const picked = ref([])
const files = ref([])
const removing = ref(null)
const confirmRemove = ref(false)

watch(
	() => props.campaign.worldMapAssetIds,
	async ids => {
		const assets = await Promise.all(ids.map(id => storage().assets.get(id)))
		files.value = assets.filter(Boolean)
	},
	{immediate: true},
)

async function add(selected) {
	const list = [selected].flat().filter(Boolean)
	if (!list.length) return
	try {
		await campaigns.addWorldMaps(props.campaign.id, list)
	} catch (error) {
		ui.notify(error.message, 'error')
	} finally {
		picked.value = []
	}
}

function startRemove(asset) {
	removing.value = asset
	confirmRemove.value = true
}
</script>

<template>
	<v-sheet border rounded="lg" class="pa-4">
		<div class="d-flex align-start ga-2">
			<v-file-input
				v-model="picked"
				label="Add world maps"
				:accept="WORLD_MAP_TYPES.join(',')"
				:prepend-icon="mdiMap"
				hint="PNG, JPEG, WebP, PDF"
				persistent-hint
				multiple
				@update:model-value="add"
			/>
			<HelpButton topic="World maps" text="Maps of your world for reference. Battle maps are under Maps." />
		</div>
		<v-list v-if="files.length" class="bg-transparent" density="compact" aria-label="World maps">
			<v-list-item v-for="asset in files" :key="asset.id" :title="asset.name">
				<template #append>
					<v-btn
						:icon="mdiDownload"
						variant="text"
						size="small"
						:aria-label="`Download ${asset.name}`"
						@click="downloadBlob(asset.blob, asset.name)"
					/>
					<v-btn
						:icon="mdiDelete"
						variant="text"
						size="small"
						color="error"
						:aria-label="`Remove ${asset.name}`"
						@click="startRemove(asset)"
					/>
				</template>
			</v-list-item>
		</v-list>
		<ConfirmDialog
			v-model="confirmRemove"
			title="Remove world map?"
			:text="`“${removing?.name}” will be removed from this campaign. This can’t be undone.`"
			confirm-text="Remove map"
			@confirm="campaigns.removeWorldMap(campaign.id, removing.id)"
		/>
	</v-sheet>
</template>
