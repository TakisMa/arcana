import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { mount, type VueWrapper } from '@vue/test-utils'
import type { Editor } from '@tiptap/core'
import RichTextEditor from '@/components/RichTextEditor.vue'
import { createArcanaVuetify } from '@/plugins/vuetify'

let wrapper: VueWrapper | undefined

async function mountEditor(modelValue: string) {
  wrapper = mount(RichTextEditor, {
    props: { label: 'Plot', modelValue },
    global: { plugins: [createArcanaVuetify()] },
    attachTo: document.body,
  })
  await nextTick()
  return wrapper
}

const editorOf = (w: VueWrapper) => (w.vm as unknown as { editor: Editor }).editor

afterEach(() => wrapper?.unmount())

describe('RichTextEditor', () => {
  it('renders Markdown as rich text with an accessible label', async () => {
    const w = await mountEditor('The **lich** wakes.\n\n- crypt\n- bell')
    const prose = w.find('[role="textbox"]')
    expect(prose.attributes('aria-label')).toBe('Plot')
    expect(prose.find('strong').text()).toBe('lich')
    expect(prose.findAll('li')).toHaveLength(2)
  })

  it('emits Markdown when edited, keeping formatting and Unicode', async () => {
    const w = await mountEditor('Start')
    editorOf(w).commands.setContent('Ζήνων meets **Vex** in ==Highport==', {
      contentType: 'markdown',
      emitUpdate: true,
    })
    await nextTick()
    const emitted = w.emitted('update:modelValue')!.at(-1)![0] as string
    expect(emitted).toContain('Ζήνων meets **Vex**')
    expect(emitted).toContain('==Highport==')
  })

  it('emits an empty string when cleared', async () => {
    const w = await mountEditor('Something')
    editorOf(w).commands.clearContent(true)
    await nextTick()
    expect(w.emitted('update:modelValue')!.at(-1)).toEqual([''])
  })

  it('replaces its content when the value changes from outside, without echoing it back', async () => {
    const w = await mountEditor('First')
    await w.setProps({ modelValue: 'Second *draft*' })
    expect(w.find('[role="textbox"]').text()).toBe('Second draft')
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })
})
