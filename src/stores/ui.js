import {ref} from 'vue'
import {defineStore} from 'pinia'

/** Shell state that isn't campaign data: the snackbar message and the section drawer on small screens. */
export const useUiStore = defineStore('ui', () => {
	const notice = ref({show: false, text: '', color: 'info'})
	/** null lets Vuetify decide from the screen size. */
	const drawer = ref(null)

	function toggleDrawer() {
		drawer.value = !drawer.value
	}

	function notify(text, color = 'info') {
		notice.value = {show: true, text, color}
	}

	return {notice, notify, drawer, toggleDrawer}
})
