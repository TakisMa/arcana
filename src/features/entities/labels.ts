import {
  mdiAccountGroup,
  mdiDramaMasks,
  mdiHandshake,
  mdiMapMarker,
  mdiShieldCrown,
  mdiSword,
  mdiAccount,
} from '@mdi/js'
import type { EntityType, NpcRole } from '@/domain/types'

export const ENTITY_LABELS: Record<
  EntityType,
  { singular: string; plural: string; icon: string; article: 'a' | 'an' }
> = {
  player: { singular: 'Player', plural: 'Players', icon: mdiAccountGroup, article: 'a' },
  npc: { singular: 'NPC', plural: 'NPCs', icon: mdiDramaMasks, article: 'an' },
  organization: { singular: 'Organization', plural: 'Organizations', icon: mdiShieldCrown, article: 'an' },
  location: { singular: 'Location', plural: 'Locations', icon: mdiMapMarker, article: 'a' },
}

export const NPC_ROLE_LABELS: Record<NpcRole, { title: string; plural: string; icon: string; color: string }> = {
  antagonist: { title: 'Antagonist', plural: 'Antagonists', icon: mdiSword, color: 'antagonist' },
  ally: { title: 'Ally', plural: 'Allies', icon: mdiHandshake, color: 'ally' },
  neutral: { title: 'Neutral', plural: 'Neutral', icon: mdiAccount, color: 'neutral' },
}

/** Suggestions for connection labels; any text is allowed. */
export const LINK_LABEL_SUGGESTIONS = [
  'Ally',
  'Rival',
  'Enemy',
  'Friend',
  'Family',
  'Mentor',
  'Student',
  'Employer',
  'Member of',
  'Leader of',
  'Owes a debt to',
  'Romance',
  'Lives in',
  'Hunted by',
]
