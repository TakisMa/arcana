import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { mount } from '@vue/test-utils'
import { useAutosave } from '@/composables/useAutosave'

interface Note {
  id: string
  title: string
  body: string
}

function setup(initial: Note) {
  const record = ref<Note | undefined>(initial)
  const save = vi.fn(async (_id: string, _patch: Partial<Note>) => {})
  let api!: ReturnType<typeof useAutosave<Note, 'title' | 'body'>>
  const wrapper = mount(
    defineComponent({
      setup() {
        api = useAutosave(record, ['title', 'body'], save, 300)
        return () => h('div')
      },
    }),
  )
  return { record, save, wrapper, api: () => api }
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('useAutosave', () => {
  it('saves only the changed fields once typing pauses', async () => {
    const { save, api } = setup({ id: 'a', title: 'Old', body: 'Text' })
    api().form.title = 'N'
    await nextTick()
    api().form.title = 'New'
    await nextTick()
    expect(api().status.value).toBe('pending')
    expect(save).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(300)
    expect(save).toHaveBeenCalledExactlyOnceWith('a', { title: 'New' })
    expect(api().status.value).toBe('saved')
  })

  it('saves pending changes before switching records, then shows the new record', async () => {
    const { record, save, api } = setup({ id: 'a', title: 'A', body: '' })
    api().form.body = 'Unsaved'
    await nextTick()
    record.value = { id: 'b', title: 'B', body: 'Other' }
    await nextTick()
    expect(save).toHaveBeenCalledExactlyOnceWith('a', { body: 'Unsaved' })
    expect(api().form).toEqual({ title: 'B', body: 'Other' })
  })

  it('does not reset the form when the same record is updated by the store', async () => {
    const { record, api } = setup({ id: 'a', title: 'A', body: '' })
    api().form.title = 'Typing'
    await nextTick()
    record.value = { id: 'a', title: 'A', body: '', updatedAt: 'later' } as Note
    await nextTick()
    expect(api().form.title).toBe('Typing')
  })

  it('saves on unmount', async () => {
    const { save, wrapper, api } = setup({ id: 'a', title: 'A', body: '' })
    api().form.title = 'Last words'
    await nextTick()
    wrapper.unmount()
    expect(save).toHaveBeenCalledExactlyOnceWith('a', { title: 'Last words' })
  })
})
