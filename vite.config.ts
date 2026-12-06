import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vuetify from 'vite-plugin-vuetify'

// base './' keeps the build relocatable: it works from any static host path or a local file server.
export default defineConfig({
  // vuetify() imports only the Vuetify components and styles the app uses.
  plugins: [vue(), vuetify({ autoImport: true })],
  base: './',
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { host: '127.0.0.1', port: 4173, strictPort: true },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
})
