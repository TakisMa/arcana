import type { Component } from 'vue'
import {
  mdiAccountGroup,
  mdiCalendarText,
  mdiChessPawn,
  mdiMap,
  mdiDramaMasks,
  mdiMapMarker,
  mdiShieldCrown,
  mdiViewDashboard,
} from '@mdi/js'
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
  /** Static props for the page component. */
  props?: Record<string, unknown>
}

const entityPage = () => import('@/features/entities/EntityPage.vue')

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
  {
    key: 'players',
    title: 'Players',
    icon: mdiAccountGroup,
    component: entityPage,
    props: { entityKind: 'players' },
    hasRecords: true,
    kind: 'players',
    description: 'The party, and how they connect to each other and your NPCs.',
  },
  {
    key: 'npcs',
    title: 'NPCs',
    icon: mdiDramaMasks,
    component: entityPage,
    props: { entityKind: 'npcs' },
    hasRecords: true,
    kind: 'npcs',
    description: 'Antagonists, allies and everyone in between.',
  },
  {
    key: 'organizations',
    title: 'Organizations',
    icon: mdiShieldCrown,
    component: entityPage,
    props: { entityKind: 'organizations' },
    hasRecords: true,
    kind: 'organizations',
    description: 'Factions, guilds and cults, and who belongs.',
  },
  {
    key: 'locations',
    title: 'Locations',
    icon: mdiMapMarker,
    component: entityPage,
    props: { entityKind: 'locations' },
    hasRecords: true,
    kind: 'locations',
    description: 'Realms, cities, dungeons and taverns.',
  },
  {
    key: 'maps',
    title: 'Maps',
    icon: mdiMap,
    component: () => import('@/features/maps/MapsPage.vue'),
    hasRecords: true,
    kind: 'maps',
    description: 'Battle maps with a grid and tokens you can move.',
  },
  {
    key: 'tokens',
    title: 'Tokens',
    icon: mdiChessPawn,
    component: () => import('@/features/tokens/TokensPage.vue'),
    hasRecords: true,
    kind: 'tokens',
    description: 'Pieces for players, NPCs and monsters.',
  },
]
