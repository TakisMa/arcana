# Arcana

An offline-first companion for Dungeons & Dragons Dungeon Masters. Manage campaigns and their sessions, players,
NPCs (antagonists and allies), organizations, locations, battle maps and tokens, all in the browser. Data stays on
your device in IndexedDB; export a backup file to move or keep it.

## Getting started

```bash
npm ci
npm run dev
```

Open http://127.0.0.1:4173. See [CLAUDE.md](CLAUDE.md) for all commands and the architecture, and
[AGENTS.md](AGENTS.md) for product and UI rules.

## Dependencies

Runtime and tooling follow the original ARCANA project: Vue 3, Vuetify 3, Pinia, TipTap, `@mdi/js`, Vite, Vitest,
Vue Test Utils, Playwright, ESLint and Prettier. Packages added for this app:

| Package                                                 | Why                                                                                                                        | Alternatives considered                              |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `typescript`, `vue-tsc`, `@vue/tsconfig`, `@types/node` | Typed domain model; `vue-tsc` type-checks `.vue` templates                                                                 | JSDoc `@ts-check` (weaker in single-file components) |
| `typescript-eslint`                                     | Lints TypeScript in the ESLint flat config                                                                                 | none                                                 |
| `vue-router`                                            | Nested routes (campaign, section, record); hash history works on any static host and offline                               | hand-rolled routing                                  |
| `dexie`                                                 | IndexedDB with typed tables, indexes, transactions for cascade deletes and versioned schema upgrades                       | a hand-written IndexedDB wrapper                     |
| `fake-indexeddb` (dev)                                  | Runs the real Dexie schema and upgrades in unit tests                                                                      | mocking Dexie                                        |
| `vite-plugin-vuetify` (dev)                             | Imports only the Vuetify components and styles in use: an empty app went from 630 kB JS / 520 kB CSS to a fraction of that | importing all components; registering each by hand   |
