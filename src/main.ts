import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { createArcanaRouter } from './plugins/router'
import { createArcanaVuetify } from './plugins/vuetify'
import { useUiStore } from './stores/ui'
import './styles/main.css'

const app = createApp(App)
const pinia = createPinia()
app.use(pinia).use(createArcanaRouter()).use(createArcanaVuetify())

// Unexpected errors are reported to the DM instead of failing silently.
function report(error: unknown) {
  console.error(error)
  useUiStore(pinia).notify('Something went wrong, and the last change may not be saved. Please try again.', 'error')
}
app.config.errorHandler = report
window.addEventListener('unhandledrejection', event => report(event.reason))

app.mount('#app')
