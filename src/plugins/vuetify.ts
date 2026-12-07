import 'vuetify/styles'
import { createVuetify } from 'vuetify'
import { aliases, mdi } from 'vuetify/iconsets/mdi-svg'

/** The one Vuetify theme. Components use these color names, never literal colors. */
export const arcanaTheme = {
  dark: true,
  colors: {
    background: '#101014',
    surface: '#19191f',
    'surface-variant': '#222229',
    'on-background': '#e8dfcf',
    'on-surface': '#e8dfcf',
    'on-surface-variant': '#e8dfcf',
    primary: '#c3a568',
    'on-primary': '#171411',
    secondary: '#e3c893',
    'on-secondary': '#171411',
    error: '#bd777b',
    warning: '#e3c893',
    success: '#8eaf99',
    info: '#7aa7e8',
    antagonist: '#bd777b',
    ally: '#8eaf99',
    neutral: '#a19ca4',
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
