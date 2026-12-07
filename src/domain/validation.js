export const NAME_MAX_LENGTH = 200

/** Names are trimmed; inner spaces and every Unicode character are kept as typed. */
export function normalizeName(value) {
	return value.trim()
}

/** A Vuetify-style rule: `true` when valid, otherwise the message to show. */
export function requiredName(value) {
	const name = normalizeName(value ?? '')
	if (!name) return 'Enter a name.'
	if (name.length > NAME_MAX_LENGTH) return `Use ${NAME_MAX_LENGTH} characters or fewer.`
	return true
}

/** Locale-aware, case-insensitive name order for lists. */
export function byName(name, locale) {
	const collator = new Intl.Collator(locale, {sensitivity: 'base', numeric: true})
	return (a, b) => collator.compare(name(a), name(b))
}
