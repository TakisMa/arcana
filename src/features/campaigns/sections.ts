import type { Component } from 'vue'
import { mdiViewDashboard } from '@mdi/js'

/** A page of the campaign workspace: a drawer entry and a route. */
export interface CampaignSection {
  /** Route name and path segment. */
  key: string
  title: string
  icon: string
  component: () => Promise<Component>
  /** True when the page shows one record at `/<key>/:recordId`. */
  hasRecords: boolean
}

export const CAMPAIGN_SECTIONS: CampaignSection[] = [
  {
    key: 'overview',
    title: 'Overview',
    icon: mdiViewDashboard,
    component: () => import('./CampaignOverview.vue'),
    hasRecords: false,
  },
]
