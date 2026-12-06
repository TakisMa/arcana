<script setup lang="ts">
import { useDisplay } from 'vuetify'

/**
 * A list beside the selected record on wide screens; on narrow screens, the list or the record, one at a time.
 */
defineProps<{ title: string; showDetail: boolean }>()
const { mdAndUp } = useDisplay()
</script>

<template>
  <div class="arcana-md" :class="{ 'arcana-md--split': mdAndUp }">
    <section v-if="mdAndUp || !showDetail" class="arcana-md__list" :aria-label="title">
      <div class="d-flex align-center px-4 pt-4 pb-2 ga-2">
        <h1 class="arcana-heading text-h5 flex-grow-1">{{ title }}</h1>
        <slot name="actions" />
      </div>
      <slot name="filters" />
      <slot name="list" />
    </section>
    <section v-if="mdAndUp || showDetail" class="arcana-md__detail">
      <slot v-if="showDetail" name="detail" />
      <slot v-else name="empty" />
    </section>
  </div>
</template>

<style scoped>
.arcana-md--split {
  display: grid;
  grid-template-columns: 320px minmax(0, 1fr);
  height: calc(100dvh - var(--v-layout-top, 0px));
}
.arcana-md--split .arcana-md__list {
  border-right: thin solid rgba(var(--v-border-color), var(--v-border-opacity));
  overflow-y: auto;
}
.arcana-md--split .arcana-md__detail {
  overflow-y: auto;
}
</style>
