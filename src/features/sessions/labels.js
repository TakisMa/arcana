import {SESSION_STATUSES} from '@/domain/types'

export const STATUS_LABELS = {
	draft: 'Draft',
	ready: 'Ready',
	completed: 'Completed',
}

export const STATUS_OPTIONS = SESSION_STATUSES.map(value => ({value, title: STATUS_LABELS[value]}))
