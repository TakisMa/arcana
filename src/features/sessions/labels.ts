import { SESSION_STATUSES, type SessionStatus } from '@/domain/types'

export const STATUS_LABELS: Record<SessionStatus, string> = {
  draft: 'Draft',
  ready: 'Ready',
  completed: 'Completed',
}

export const STATUS_OPTIONS = SESSION_STATUSES.map(value => ({ value, title: STATUS_LABELS[value] }))
