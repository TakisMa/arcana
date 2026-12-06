import { onBeforeUnmount, reactive, ref, watch, type Ref, type UnwrapRef } from 'vue'

export type SaveStatus = 'saved' | 'pending' | 'saving' | 'error'

/**
 * A local, editable copy of some fields of a record, saved automatically shortly after each change.
 *
 * The form reloads only when a different record is shown, never when the store updates the current one, so typing is
 * never interrupted. Pending changes are saved before the record changes, when the component unmounts and when the
 * page is hidden.
 */
export function useAutosave<T extends { id: string }, F extends keyof T>(
  record: Ref<T | undefined>,
  fields: readonly F[],
  save: (id: string, patch: Partial<Pick<T, F>>) => Promise<unknown>,
  delay = 400,
) {
  const form = reactive({}) as UnwrapRef<Pick<T, F>>
  const status = ref<SaveStatus>('saved')
  let recordId: string | null = null
  let saved: Partial<Pick<T, F>> = {}
  let timer: ReturnType<typeof setTimeout> | undefined
  let loading = false

  function copy(value: unknown): unknown {
    return value === null || typeof value !== 'object' ? value : JSON.parse(JSON.stringify(value))
  }

  function changes(): Partial<Pick<T, F>> {
    const patch: Partial<Pick<T, F>> = {}
    for (const field of fields) {
      const value = (form as Record<F, unknown>)[field]
      if (JSON.stringify(value) !== JSON.stringify(saved[field])) patch[field] = copy(value) as T[F]
    }
    return patch
  }

  async function flush(): Promise<void> {
    clearTimeout(timer)
    timer = undefined
    const id = recordId
    const patch = changes()
    if (!id || !Object.keys(patch).length) {
      if (status.value === 'pending') status.value = 'saved'
      return
    }
    status.value = 'saving'
    saved = { ...saved, ...patch }
    try {
      await save(id, patch)
      if (!timer) status.value = 'saved'
    } catch (error) {
      status.value = 'error'
      throw error
    }
  }

  function load(next: T | undefined) {
    loading = true
    recordId = next?.id ?? null
    saved = {}
    for (const field of fields) {
      const value = next ? copy(next[field]) : undefined
      ;(form as Record<F, unknown>)[field] = value
      saved[field] = copy(value) as T[F]
    }
    status.value = 'saved'
    queueMicrotask(() => (loading = false))
  }

  watch(
    () => record.value?.id,
    (id, previous) => {
      if (previous && id !== previous) void flush()
      load(record.value)
    },
    { immediate: true },
  )

  watch(
    () => form,
    () => {
      if (loading || !recordId) return
      status.value = 'pending'
      clearTimeout(timer)
      timer = setTimeout(() => void flush(), delay)
    },
    { deep: true },
  )

  const onHide = () => void flush()
  window.addEventListener('pagehide', onHide)
  onBeforeUnmount(() => {
    window.removeEventListener('pagehide', onHide)
    void flush()
  })

  return { form, status, flush }
}
