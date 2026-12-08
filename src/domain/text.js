/** Plain text from Markdown, for one-line previews. Not a full parser: it strips the syntax the editor produces. */
export function markdownToPlain(markdown) {
	return markdown
		.replace(/```[\s\S]*?```/g, ' ')
		.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
		.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
		.replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+[.)])\s+/gm, '')
		.replace(/(\*\*|__|\*|_|~~|==|`)/g, '')
		.replace(/^\s*\|?[-:\s|]+\|?\s*$/gm, '')
		.replace(/\|/g, ' ')
		.replace(/\s+/g, ' ')
		.trim()
}

/** At most `max` characters, cut at a word boundary where possible, with an ellipsis when shortened. */
export function excerpt(markdown, max = 160) {
	const text = markdownToPlain(markdown)
	if (text.length <= max) return text
	const cut = text.slice(0, max)
	const space = cut.lastIndexOf(' ')
	return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trimEnd()}…`
}

/** Words in any language, counted by the Unicode word segmentation rules. */
export function countWords(text) {
	let count = 0
	for (const part of new Intl.Segmenter(undefined, {granularity: 'word'}).segment(text)) {
		if (part.isWordLike) count++
	}
	return count
}

/** Where `query` occurs in `text`, ignoring case, as `{from, to}` offsets. Matches don't overlap. */
export function findMatches(text, query) {
	if (!query) return []
	const pattern = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'giu')
	return [...text.matchAll(pattern)].map(match => ({from: match.index, to: match.index + match[0].length}))
}

/** An imported document added after the existing text, which is never replaced. */
export function appendDocument(existing, added) {
	const text = added.replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '')
	return existing ? `${existing.trimEnd()}\n\n${text}` : text
}
