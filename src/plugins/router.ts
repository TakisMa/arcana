import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'
import CampaignLibrary from '@/features/campaigns/CampaignLibrary.vue'
import CampaignWorkspace from '@/features/campaigns/CampaignWorkspace.vue'
import { CAMPAIGN_SECTIONS } from '@/features/campaigns/sections'

const sectionRoutes: RouteRecordRaw[] = CAMPAIGN_SECTIONS.map(section => ({
  path: section.key === 'overview' ? '' : section.hasRecords ? `${section.key}/:recordId?` : section.key,
  name: section.key,
  component: section.component,
  props: section.props,
}))

export const routes: RouteRecordRaw[] = [
  { path: '/', name: 'library', component: CampaignLibrary },
  { path: '/campaigns/:campaignId', component: CampaignWorkspace, children: sectionRoutes },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

// Hash history works from any static host or folder, with no server rewrites.
export function createArcanaRouter() {
  return createRouter({ history: createWebHashHistory(), routes })
}
