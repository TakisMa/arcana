import {ref} from 'vue'
import {defineStore} from 'pinia'

/** Shell state that isn't campaign data: the snackbar message. */
export const useUiStore = defineStore('ui', () => {
	const notice = ref({show: false, text: '', color: 'info'})

	function notify(text, color = 'info') {
		notice.value = {show: true, text, color}
	}

	return {notice, notify}
})
