import type { Component } from 'vue'
import { mdiCalendarText, mdiViewDashboard } from '@mdi/js'
import type { OwnedKind } from '@/domain/types'

/** A page of the campaign workspace: a drawer entry and a route. */
export interface CampaignSection {
  /** Route name and path segment. */
  key: string
  title: string
  icon: string
  component: () => Promise<Component>
  /** True when the page shows one record at `/<key>/:recordId`. */
  hasRecords: boolean
  /** The kind of record the page lists, counted on the overview. */
  kind?: OwnedKind
  /** Overview card text. */
  description?: string
}

export const CAMPAIGN_SECTIONS: CampaignSection[] = [
  {
    key: 'overview',
    title: 'Overview',
    icon: mdiViewDashboard,
    component: () => import('./CampaignOverview.vue'),
    hasRecords: false,
  },
  {
    key: 'sessions',
    title: 'Sessions',
    icon: mdiCalendarText,
    component: () => import('@/features/sessions/SessionsPage.vue'),
    hasRecords: true,
    kind: 'sessions',
    description: 'Plans, plots and what happened at the table.',
  },
]
