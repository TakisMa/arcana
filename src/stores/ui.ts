import { ref } from 'vue'
import { defineStore } from 'pinia'

export type NoticeColor = 'success' | 'error' | 'info'

/** Shell state that isn't campaign data: the snackbar message and the section drawer on small screens. */
export const useUiStore = defineStore('ui', () => {
  const notice = ref({ show: false, text: '', color: 'info' as NoticeColor })
  /** null lets Vuetify decide from the screen size. */
  const drawer = ref<boolean | null>(null)

  function toggleDrawer() {
    drawer.value = !drawer.value
  }

  function notify(text: string, color: NoticeColor = 'info') {
    notice.value = { show: true, text, color }
  }

  return { notice, notify, drawer, toggleDrawer }
})
