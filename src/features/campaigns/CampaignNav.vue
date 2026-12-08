<script setup>
import {useRoute} from 'vue-router'
import {useDisplay} from 'vuetify'
import {CAMPAIGN_SECTIONS} from './sections'

/** The campaign's sections as links in the app bar. Scrolls sideways when they don't fit; icons only on phones. */
defineProps({campaignId: {type: String, required: true}})
const route = useRoute()
const {smAndUp} = useDisplay()
</script>

<template>
	<nav aria-label="Campaign sections">
		<v-slide-group show-arrows>
			<v-btn
				v-for="section in CAMPAIGN_SECTIONS"
				:key="section.key"
				:to="{name: section.key, params: {campaignId}}"
				:active="route.name === section.key"
				:aria-current="route.name === section.key ? 'page' : undefined"
				:color="route.name === section.key ? 'primary' : undefined"
				:prepend-icon="smAndUp ? section.icon : undefined"
				:icon="smAndUp ? false : section.icon"
				:aria-label="smAndUp ? undefined : section.title"
				variant="text"
				class="mx-1"
			>
				<template v-if="smAndUp">{{ section.title }}</template>
				<!-- Slot content replaces the icon prop, so the icon is drawn here beside its tooltip. -->
				<template v-else>
					<v-icon :icon="section.icon" />
					<v-tooltip activator="parent" location="bottom">{{ section.title }}</v-tooltip>
				</template>
			</v-btn>
		</v-slide-group>
	</nav>
</template>
