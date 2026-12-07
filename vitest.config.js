import {defineConfig, mergeConfig} from 'vitest/config'
import viteConfig from './vite.config.js'

export default mergeConfig(
	viteConfig,
	defineConfig({
		test: {
			environment: 'jsdom',
			include: ['tests/unit/**/*.spec.js'],
			setupFiles: ['tests/unit/setup.js'],
			// Vuetify components import their own CSS, so Vite has to process the package.
			server: {deps: {inline: ['vuetify']}},
		},
	}),
)
