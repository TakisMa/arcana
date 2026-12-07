import js from '@eslint/js'
import {defineConfig, globalIgnores} from 'eslint/config'
import pluginVue from 'eslint-plugin-vue'
import globals from 'globals'

export default defineConfig([
	// .claude/ holds agent worktrees: whole copies of the repository.
	globalIgnores(['.claude/**', 'dist/**', 'test-results/**', 'playwright-report/**', 'coverage/**']),
	js.configs.recommended,
	pluginVue.configs['flat/recommended'],
	{
		name: 'arcana/browser',
		files: ['src/**/*.{js,vue}'],
		languageOptions: {globals: globals.browser},
	},
	{
		name: 'arcana/node',
		files: ['*.config.js', 'tests/**/*.js'],
		languageOptions: {globals: {...globals.node, ...globals.browser}},
	},
	{
		name: 'arcana/rules',
		rules: {
			'no-unused-vars': ['error', {argsIgnorePattern: '^_', varsIgnorePattern: '^_'}],
			// Prettier owns formatting.
			'vue/max-attributes-per-line': 'off',
			'vue/singleline-html-element-content-newline': 'off',
			'vue/html-self-closing': 'off',
			'vue/html-indent': 'off',
			'vue/html-closing-bracket-newline': 'off',
			'vue/multiline-html-element-content-newline': 'off',
		},
	},
])
