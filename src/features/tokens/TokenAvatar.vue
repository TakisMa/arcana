<script setup>
import {computed, toRef} from 'vue'
import {useAssetUrl} from '@/composables/useAssetUrl'
import {isLightColor, tokenInitial} from '@/domain/tokens'

/** A round token: its image, or its color with the first letter of its name. */
const props = defineProps({token: {type: Object, required: true}, size: {type: [Number, String], default: 32}})
const url = useAssetUrl(toRef(() => props.token.imageAssetId))
const light = computed(() => isLightColor(props.token.color))
</script>

<template>
	<v-avatar
		:size="size"
		class="arcana-token"
		:class="light ? 'arcana-token--light' : 'arcana-token--dark'"
		:style="{backgroundColor: token.color, borderColor: token.color}"
	>
		<v-img v-if="url" :src="url" :alt="token.name" cover />
		<span v-else aria-hidden="true">{{ tokenInitial(token.name) }}</span>
	</v-avatar>
</template>

<style scoped>
.arcana-token {
	border: 2px solid;
	font-weight: 700;
}
.arcana-token--light {
	color: rgb(var(--v-theme-background));
}
.arcana-token--dark {
	color: rgb(var(--v-theme-on-background));
}
</style>
