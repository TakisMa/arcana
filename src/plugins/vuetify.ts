import 'vuetify/styles'
import { createVuetify } from 'vuetify'
import { aliases, mdi } from 'vuetify/iconsets/mdi-svg'

/** The one Vuetify theme. Components use these color names, never literal colors. */
export const arcanaTheme = {
  dark: true,
  colors: {
    background: '#121016',
    surface: '#1c1922',
    'surface-variant': '#2a2533',
    'on-surface-variant': '#e6e0ef',
    primary: '#b48cf0',
    secondary: '#e0a45a',
    error: '#ef6f6c',
    warning: '#f0b45a',
    success: '#7cc29a',
    info: '#7aa7e8',
    antagonist: '#ef6f6c',
    ally: '#7cc29a',
    neutral: '#a9a3b5',
  },
}

// Components and directives are imported on demand by vite-plugin-vuetify (see vite.config.ts).
export function createArcanaVuetify() {
  return createVuetify({
    icons: { defaultSet: 'mdi', aliases, sets: { mdi } },
    theme: { defaultTheme: 'arcana', themes: { arcana: arcanaTheme } },
    defaults: {
      VTextField: { variant: 'outlined', density: 'comfortable', color: 'primary' },
      VTextarea: { variant: 'outlined', density: 'comfortable', color: 'primary' },
      VSelect: { variant: 'outlined', density: 'comfortable', color: 'primary' },
      VAutocomplete: { variant: 'outlined', density: 'comfortable', color: 'primary' },
      VFileInput: { variant: 'outlined', density: 'comfortable', color: 'primary' },
      VBtn: { rounded: 'lg' },
      VCard: { rounded: 'lg' },
    },
  })
}
