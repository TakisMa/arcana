<script setup>
import {ref, toRef, watch} from 'vue'
import {optimizeCover} from '@/composables/images'
import {useAssetUrl} from '@/composables/useAssetUrl'
import {useAutosave} from '@/composables/useAutosave'
import {CAMPAIGN_TEXT_FIELDS, COVER_TYPES, coverProblem} from '@/domain/campaigns'
import {requiredName} from '@/domain/validation'
import {useCampaignsStore} from '@/stores/campaigns'
import {useUiStore} from '@/stores/ui'
import FieldLabel from './FieldLabel.vue'
import HelpButton from './HelpButton.vue'
import {ERAS, GENRES, REGIONS, SETTINGS, TONES} from './suggestions'
import WorldMaps from './WorldMaps.vue'
import WritingStudio from './WritingStudio.vue'

/** Step 1 of Session Zero: Campaign, World & Tone. Reports how saving is going with `status`. */
const props = defineProps({campaign: {type: Object, required: true}})
const emit = defineEmits(['status'])
const campaigns = useCampaignsStore()
const ui = useUiStore()

const {form, status} = useAutosave(
	toRef(props, 'campaign'),
	['name', 'description', ...CAMPAIGN_TEXT_FIELDS],
	(id, patch) => {
		// A blank name is never saved; the field shows why.
		const {name, ...rest} = patch
		const next = name !== undefined && requiredName(name) === true ? patch : rest
		return Object.keys(next).length ? campaigns.update(id, next) : Promise.resolve()
	},
)
watch(status, value => emit('status', value), {immediate: true})

const coverUrl = useAssetUrl(() => props.campaign.coverAssetId)
const coverFile = ref(null)

const WORLD_FIELDS = [
	{key: 'setting', label: 'Setting / World', items: SETTINGS, help: 'The published or homebrew world you play in.'},
	{key: 'era', label: 'Era / Time Period', items: ERAS, help: 'When in the world’s history the story begins.'},
	{key: 'startingRegion', label: 'Starting Region', items: REGIONS, help: 'Where the party starts.'},
]
const TONE_FIELDS = [
	{key: 'genre', label: 'Genre', items: GENRES, help: 'The kind of story you want to tell.'},
	{key: 'tone', label: 'Tone', items: TONES, help: 'How the game should feel at the table.'},
]
const STYLE_FIELDS = [
	{key: 'themes', label: 'Themes', hint: 'Ideas the story returns to, such as loyalty or the price of power.'},
	{key: 'inspirations', label: 'Inspirations', hint: 'Books, films and games that capture what you want.'},
	{key: 'playStyle', label: 'Play style', hint: 'The balance of combat, exploration and social interaction.'},
]

async function pickCover(selected) {
	const file = [selected].flat()[0]
	if (!file) return
	try {
		const problem = coverProblem(file)
		await campaigns.setCover(props.campaign.id, problem ? file : await optimizeCover(file))
	} catch (error) {
		ui.notify(error.message, 'error')
	} finally {
		coverFile.value = null
	}
}
</script>

<template>
	<div class="d-flex flex-column ga-3">
		<!-- Identity and tone are short forms: side by side from lg; the world, with its manuscript, takes the full width. -->
		<div class="arcana-split ga-3">
			<v-card border flat tag="section" class="pa-4" aria-labelledby="identity-heading">
				<h2 id="identity-heading" class="arcana-heading text-h5 mb-2">Campaign Identity</h2>

				<FieldLabel label="Campaign title" for-id="campaign-title" required help="The name of your campaign." />
				<v-text-field id="campaign-title" v-model="form.name" :rules="[requiredName]" aria-required="true" />

				<FieldLabel
					label="Campaign description"
					for-id="campaign-description"
					help="A short overview of the adventure, shown in your campaign library."
				/>
				<v-textarea
					id="campaign-description"
					v-model="form.description"
					placeholder="A short overview of the adventure"
					rows="3"
					auto-grow
				/>

				<FieldLabel label="Campaign cover" help="An image that represents the campaign." />
				<v-file-input
					v-model="coverFile"
					label="Choose cover"
					:accept="COVER_TYPES.join(',')"
					hint="PNG, JPEG, WebP, or GIF. Oversized static covers are optimized locally."
					persistent-hint
					class="mb-3"
					@update:model-value="pickCover"
				/>
				<div v-if="coverUrl" class="d-flex flex-wrap align-end ga-3 mb-4">
					<v-img :src="coverUrl" alt="Campaign cover" max-width="240" height="135" cover class="rounded-lg" />
					<v-btn variant="text" color="error" size="small" @click="campaigns.setCover(campaign.id, null)">
						Remove cover
					</v-btn>
				</div>

				<div class="d-flex align-start ga-2">
					<v-expansion-panels flat>
						<v-expansion-panel bg-color="surface-variant">
							<v-expansion-panel-title>Additional Details</v-expansion-panel-title>
							<v-expansion-panel-text>
								<v-text-field v-model="form.tagline" label="Tagline" hint="One line that sells it." />
								<v-textarea v-model="form.privateNotes" label="Private notes" rows="3" auto-grow />
							</v-expansion-panel-text>
						</v-expansion-panel>
					</v-expansion-panels>
					<HelpButton topic="Additional Details" text="A tagline and notes only you see." />
				</div>
			</v-card>

			<v-card border flat tag="section" class="pa-4" aria-labelledby="tone-heading">
				<h2 id="tone-heading" class="arcana-heading text-h5 mb-2">Theme &amp; Tone</h2>
				<div v-for="field in TONE_FIELDS" :key="field.key">
					<FieldLabel :label="field.label" :for-id="`campaign-${field.key}`" :help="field.help" />
					<v-combobox
						:id="`campaign-${field.key}`"
						:model-value="form[field.key] || null"
						:items="field.items"
						placeholder="Select or type your own…"
						persistent-placeholder
						@update:model-value="form[field.key] = $event ?? ''"
					/>
				</div>
				<div class="d-flex align-start ga-2">
					<v-expansion-panels flat>
						<v-expansion-panel bg-color="surface-variant">
							<v-expansion-panel-title>Themes, inspirations &amp; play style</v-expansion-panel-title>
							<v-expansion-panel-text>
								<v-textarea
									v-for="field in STYLE_FIELDS"
									:key="field.key"
									v-model="form[field.key]"
									:label="field.label"
									:hint="field.hint"
									persistent-hint
									rows="2"
									auto-grow
									class="mb-3"
								/>
							</v-expansion-panel-text>
						</v-expansion-panel>
					</v-expansion-panels>
					<HelpButton
						topic="Themes, inspirations and play style"
						text="What the story and the table are about."
					/>
				</div>
			</v-card>
		</div>

		<v-card border flat tag="section" class="pa-4" aria-labelledby="world-heading">
			<h2 id="world-heading" class="arcana-heading text-h5 mb-2">World &amp; Setting</h2>
			<div class="arcana-form-grid">
				<div v-for="field in WORLD_FIELDS" :key="field.key" style="--arcana-span: 6; --arcana-span-lg: 3">
					<FieldLabel :label="field.label" :for-id="`campaign-${field.key}`" :help="field.help" />
					<v-combobox
						:id="`campaign-${field.key}`"
						:model-value="form[field.key] || null"
						:items="field.items"
						placeholder="Select or type your own…"
						persistent-placeholder
						@update:model-value="form[field.key] = $event ?? ''"
					/>
				</div>
				<div style="--arcana-span: 6; --arcana-span-lg: 3">
					<FieldLabel
						label="Starting Year"
						for-id="campaign-year"
						help="The year in your world’s own calendar."
					/>
					<v-text-field id="campaign-year" v-model="form.startingYear" placeholder="e.g. 1492 DR" />
				</div>
			</div>
			<WritingStudio
				v-model:manuscript="form.worldManuscript"
				v-model:notes="form.importedNotes"
				:file-name="`${campaign.name} - world`"
				class="mb-4"
			/>
			<WorldMaps :campaign="campaign" />
		</v-card>
	</div>
</template>
