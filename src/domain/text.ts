import type { Markdown } from './types'

/** Plain text from Markdown, for one-line previews. Not a full parser: it strips the syntax the editor produces. */
export function markdownToPlain(markdown: Markdown): string {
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
export function excerpt(markdown: Markdown, max = 160): string {
  const text = markdownToPlain(markdown)
  if (text.length <= max) return text
  const cut = text.slice(0, max)
  const space = cut.lastIndexOf(' ')
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trimEnd()}…`
}
