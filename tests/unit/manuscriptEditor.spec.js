import {afterEach, describe, expect, it} from 'vitest'
import {nextTick} from 'vue'
import {mount} from '@vue/test-utils'

import ManuscriptEditor from '@/features/sessionZero/ManuscriptEditor.vue'
import {createArcanaVuetify} from '@/plugins/vuetify'

const wrappers = []

async function mountEditor(modelValue) {
	const wrapper = mount(ManuscriptEditor, {
		props: {label: 'World manuscript', modelValue},
		global: {plugins: [createArcanaVuetify()]},
		attachTo: document.body,
	})
	wrappers.push(wrapper)
	await nextTick()
	return wrapper
}

afterEach(() => wrappers.splice(0).forEach(w => w.unmount()))

describe('ManuscriptEditor', () => {
	it('keeps alignment, underline, checklists and tables through Markdown', async () => {
		const first = await mountEditor('')
		const {editor} = first.vm
		editor.commands.setContent(
			'<h2 style="text-align: center">Ἀρχή</h2>' +
				'<p style="text-align: right">The <strong>bell</strong> <u>tolls</u></p>' +
				'<p>Plain</p>' +
				'<ul data-type="taskList"><li data-type="taskItem" data-checked="true"><p>Done</p></li></ul>' +
				'<table><tr><th><p>Town</p></th></tr><tr><td><p>Saltmere</p></td></tr></table>',
			{emitUpdate: true},
		)
		await nextTick()
		const markdown = first.emitted('update:modelValue').at(-1)[0]
		expect(markdown).toContain('Plain')

		const second = await mountEditor(markdown)
		const html = second.vm.editor.getHTML()
		expect(html).toMatch(/<h2 style="text-align: center;?">Ἀρχή<\/h2>/)
		expect(html).toMatch(/<p style="text-align: right;?">The <strong>bell<\/strong> <u>tolls<\/u><\/p>/)
		expect(html).toContain('data-checked="true"')
		expect(html).toContain('Saltmere')
		expect(html).toContain('<table')
	})

	it('shows the word count', async () => {
		const w = await mountEditor('The **lich** wakes.')
		await new Promise(resolve => setTimeout(resolve, 0))
		await nextTick()
		expect(w.text()).toContain('3 words')
	})
})
