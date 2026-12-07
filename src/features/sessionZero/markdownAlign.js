import {getHTMLFromFragment} from '@tiptap/core'
import {Fragment} from '@tiptap/pm/model'
import {Heading} from '@tiptap/extension-heading'
import {Paragraph} from '@tiptap/extension-paragraph'

/**
 * Markdown has no text alignment. An aligned paragraph or heading is written as an HTML block, which Markdown allows
 * and the editor reads back; everything else stays plain Markdown. `schema` returns the editor's schema.
 */
export function alignedNodes(schema) {
	const keepsAlignment = Node =>
		Node.extend({
			renderMarkdown(node, helpers, context) {
				const align = node.attrs?.textAlign
				if (!align || align === 'left') return this.parent?.(node, helpers, context) ?? ''
				return getHTMLFromFragment(Fragment.from(schema().nodeFromJSON(node)), schema())
			},
		})
	return [keepsAlignment(Paragraph), keepsAlignment(Heading)]
}
