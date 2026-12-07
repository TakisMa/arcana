/** Session Zero is prepared in sections, grouped the way the DM works through them. */

export const SESSION_ZERO_GROUPS = [
	{
		title: 'Foundation',
		sections: [
			{key: 'world', title: 'Campaign, World & Tone', available: true},
			{key: 'rules', title: 'Rules & Configuration', available: false},
		],
	},
	{
		title: 'People & Table',
		sections: [
			{key: 'party', title: 'Players & Party', available: false},
			{key: 'agreements', title: 'Table Agreements & Logistics', available: false},
		],
	},
	{
		title: 'Story & Connections',
		sections: [
			{key: 'story', title: 'Campaign Story', available: false},
			{key: 'connections', title: 'Party Connections', available: false},
			{key: 'journal', title: 'Session Zero Journal', available: false},
		],
	},
]

/** Every section in order, with its step number (1, 2, …). */
export const SESSION_ZERO_SECTIONS = SESSION_ZERO_GROUPS.flatMap(group => group.sections).map((section, index) => ({
	...section,
	step: index + 1,
}))

const KEYS = SESSION_ZERO_SECTIONS.map(section => section.key)

/** The known section keys among the stored ones, without repeats and in section order. */
export function completedSections(value) {
	return Array.isArray(value) ? KEYS.filter(key => value.includes(key)) : []
}

export function toggleSection(done, key) {
	return completedSections(done?.includes(key) ? done.filter(k => k !== key) : [...(done ?? []), key])
}
