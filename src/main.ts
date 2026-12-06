import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { createArcanaVuetify } from './plugins/vuetify'
import './styles/main.css'

createApp(App).use(createPinia()).use(createArcanaVuetify()).mount('#app')
