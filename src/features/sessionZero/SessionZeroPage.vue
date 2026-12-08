<script setup>
import {computed, ref} from 'vue'
import {useRouter} from 'vue-router'
import {useDisplay} from 'vuetify'
import {mdiArrowLeft, mdiArrowRight, mdiCheck, mdiDiamondOutline, mdiDockLeft, mdiFormatListNumbered} from '@mdi/js'
import SaveStatus from '@/components/SaveStatus.vue'
import {STATUS_OPTIONS} from '@/features/sessions/labels'
import {completedSections, SESSION_ZERO_GROUPS, SESSION_ZERO_SECTIONS} from '@/domain/sessionZero'
import {SESSION_ZERO_TITLE} from '@/domain/sessions'
import {useCampaignsStore} from '@/stores/campaigns'
import {useSessionsStore} from '@/stores/records'
import {useUiStore} from '@/stores/ui'
import WorldSection from './WorldSection.vue'

const props = defineProps({session: {type: Object, required: true}})
const campaigns = useCampaignsStore()
const sessions = useSessionsStore()
const ui = useUiStore()
const router = useRouter()
const {mdAndUp} = useDisplay()

const campaign = computed(() => campaigns.get(props.session.ownerId))
const sessionsRoute = computed(() => ({name: 'sessions', params: {campaignId: props.session.ownerId}}))

const saveStatus = ref('saved')

const current = SESSION_ZERO_SECTIONS[0]
const total = SESSION_ZERO_SECTIONS.length
const done = computed(() => completedSections(props.session.completedSections))
const isDone = key => done.value.includes(key)
const completed = computed(() => props.session.status === 'completed')

const twoDigits = new Intl.NumberFormat(undefined, {minimumIntegerDigits: 2, useGrouping: false})
const stepOf = key => SESSION_ZERO_SECTIONS.find(section => section.key === key).step

// The step list: always shown from md, opened with the Steps button on smaller screens. null follows the screen size.
const drawerChoice = ref(null)
const drawer = computed({
	get: () => drawerChoice.value ?? mdAndUp.value,
	set: value => (drawerChoice.value = value),
})
const collapsed = ref(false)
const rail = computed(() => collapsed.value && mdAndUp.value)

const finalizing = ref(false)

async function finalize() {
	finalizing.value = false
	await sessions.update(props.session.id, {status: 'completed'})
	ui.notify('Session Zero completed. You can now create Session 1.', 'success')
	await router.push(sessionsRoute.value)
}
</script>

<template>
	<v-navigation-drawer v-model="drawer" :permanent="mdAndUp" :rail="rail" width="260" rail-width="64">
		<div class="pa-3">
			<div v-if="mdAndUp" class="d-flex justify-end">
				<v-btn
					:icon="mdiDockLeft"
					variant="text"
					size="small"
					:aria-label="collapsed ? 'Expand section list' : 'Collapse section list'"
					:aria-expanded="!collapsed"
					@click="collapsed = !collapsed"
				/>
			</div>
			<template v-if="!rail">
				<p class="arcana-eyebrow text-truncate">{{ campaign.name }}</p>
				<p class="arcana-heading text-h5 text-primary">{{ SESSION_ZERO_TITLE }}</p>
				<p class="text-body-2">Campaign Foundation</p>
				<v-progress-linear
					:model-value="(done.length / total) * 100"
					color="primary"
					rounded
					class="my-2"
					aria-label="Session Zero progress"
				/>
				<p class="text-body-2">{{ done.length }} of {{ total }} sections completed</p>
			</template>
		</div>
		<v-divider />

		<v-list nav density="comfortable" aria-label="Session Zero sections">
			<template v-for="group in SESSION_ZERO_GROUPS" :key="group.title">
				<v-list-subheader v-if="!rail" class="arcana-eyebrow">{{ group.title }}</v-list-subheader>
				<v-list-item
					v-for="section in group.sections"
					:key="section.key"
					:active="section.key === current.key"
					:disabled="!section.available"
					:aria-current="section.key === current.key ? 'step' : undefined"
					:title="rail ? undefined : section.title"
					:aria-label="section.title"
					:subtitle="rail || section.available ? undefined : 'Not available yet'"
					color="primary"
					class="py-2"
				>
					<template #prepend>
						<span class="text-caption mr-3">{{ twoDigits.format(stepOf(section.key)) }}</span>
					</template>
					<template v-if="isDone(section.key) && !rail" #append>
						<v-icon :icon="mdiCheck" color="success" size="small" aria-label="Done" />
					</template>
				</v-list-item>
			</template>
		</v-list>

		<template #append>
			<v-divider />
			<div class="pa-2">
				<p v-if="!rail" class="arcana-eyebrow px-2 mb-1">Campaign finalization</p>
				<v-btn
					block
					variant="tonal"
					color="primary"
					:prepend-icon="rail ? undefined : mdiDiamondOutline"
					:icon="rail ? mdiDiamondOutline : false"
					aria-label="Review & Finalize"
					@click="finalizing = true"
				>
					<template v-if="!rail">Review &amp; Finalize</template>
				</v-btn>
			</div>
		</template>
	</v-navigation-drawer>

	<v-container class="py-6" style="max-width: 1440px">
		<div class="d-flex flex-wrap align-end justify-space-between ga-3">
			<div style="min-width: 0">
				<nav class="text-caption text-medium-emphasis text-break mb-3" aria-label="Breadcrumb">
					Campaign / {{ campaign.name }} / {{ SESSION_ZERO_TITLE }}
				</nav>
				<p class="arcana-eyebrow">Step {{ twoDigits.format(current.step) }} / {{ total }}</p>
				<h1 class="arcana-heading text-h4">{{ current.title }}</h1>
			</div>
			<div class="d-flex flex-wrap align-center ga-3">
				<v-btn v-if="!mdAndUp" variant="tonal" :prepend-icon="mdiFormatListNumbered" @click="drawer = true">
					Steps
				</v-btn>
				<v-select
					:model-value="session.status"
					:items="STATUS_OPTIONS"
					label="Status"
					density="compact"
					hide-details
					max-width="200"
					min-width="180"
					@update:model-value="sessions.update(session.id, {status: $event})"
				/>
				<v-btn
					variant="outlined"
					:prepend-icon="isDone(current.key) ? mdiCheck : undefined"
					:aria-pressed="isDone(current.key)"
					@click="sessions.toggleSectionDone(session.id, current.key)"
				>
					{{ isDone(current.key) ? 'Done' : 'Mark as done' }}
				</v-btn>
			</div>
		</div>
		<v-divider class="my-4" />

		<WorldSection :campaign="campaign" @status="saveStatus = $event" />
	</v-container>

	<v-footer app border class="px-4 py-2">
		<div class="d-flex flex-wrap align-center ga-2 w-100">
			<!-- Back, Skip Step and Next wait for the other sections. -->
			<v-btn variant="text" :prepend-icon="mdiArrowLeft" disabled>Back</v-btn>
			<v-btn variant="outlined" :to="sessionsRoute">Save &amp; Exit</v-btn>
			<v-spacer />
			<SaveStatus :status="saveStatus" />
			<v-btn variant="outlined" disabled>Skip Step</v-btn>
			<v-btn color="primary" variant="flat" :append-icon="mdiArrowRight" disabled>Next</v-btn>
		</div>
	</v-footer>

	<v-dialog v-model="finalizing" max-width="460">
		<v-card title="Review & Finalize">
			<v-card-text>
				<p class="mb-2">{{ done.length }} of {{ total }} sections completed.</p>
				<p>
					{{
						completed
							? 'Session Zero is already completed.'
							: 'Completing Session Zero lets you create Session 1. You can still edit it afterwards.'
					}}
				</p>
			</v-card-text>
			<v-card-actions>
				<v-spacer />
				<v-btn variant="text" @click="finalizing = false">Cancel</v-btn>
				<v-btn color="primary" variant="flat" :disabled="completed" @click="finalize">
					Complete Session Zero
				</v-btn>
			</v-card-actions>
		</v-card>
	</v-dialog>
</template>
