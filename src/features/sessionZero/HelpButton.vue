<script setup>
/** A "?" button that explains one field or part of the page. */
defineProps({
	topic: {type: String, required: true},
	text: {type: String, required: true},
})
</script>

<template>
	<v-menu location="bottom" max-width="320" :close-on-content-click="false">
		<template #activator="{props: activator}">
			<v-btn
				v-bind="activator"
				icon
				variant="outlined"
				color="primary"
				size="x-small"
				rounded="circle"
				:aria-label="`Help: ${topic}`"
				@click.stop
			>
				?
			</v-btn>
		</template>
		<v-card border>
			<v-card-text class="text-body-2">{{ text }}</v-card-text>
		</v-card>
	</v-menu>
</template>
