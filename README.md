# Arcana

An offline-first companion for Dungeons & Dragons Dungeon Masters. Manage campaigns and their sessions, players,
NPCs (antagonists and allies), organizations, locations, battle maps and tokens, all in the browser. Data stays on
your device in IndexedDB; export a backup file to move or keep it.

## Getting started

```bash
npm ci
npm run dev
```

Open http://127.0.0.1:4173. The app is written in JavaScript with Vue single-file components. See
[CLAUDE.md](CLAUDE.md) for all commands and the architecture, and [AGENTS.md](AGENTS.md) for product and UI rules.

## Features

- **Campaigns** with a description, and an overview counting everything in them.
- **Sessions**: opening a campaign shows its session selection, with the next session to prepare, search and a status
  filter. A new campaign starts with Session Zero, which is completed (Review & Finalize) before Session 1 is
  created. Sessions are
  numbered by their order (reorder to renumber); each after Session Zero has a title, status (draft, ready or completed), date played,
  description, plot, summary and general notes in a Markdown rich-text editor.
- **Session Zero** opens as a guided setup with seven sections. The first, Campaign, World & Tone, is available: the
  campaign's title, description and cover, its setting, a DM-only world manuscript (written here or imported from a
  Markdown or text file), world maps (images or PDF), genre, tone and themes.
- **Players, NPCs, organizations and locations.** NPCs are antagonists, allies or neutral; locations nest inside each
  other. Any of them can be connected with a described relationship, shown from both ends (for players: player
  connections and NPC connections).
- **Tokens** with a D&D creature size, color, optional image and the player or NPC they stand for.
- **Battle maps**: upload an image, line up the grid, place tokens (one token can be placed many times), drag them or
  move them with the arrow keys, snap to the grid, and hide tokens the players haven't spotted.
- **Backups**: export one campaign or all of them to a JSON file, images included, and import it on any device. A
  campaign that is already there is imported as a separate copy, never overwritten.

Everything autosaves and works offline. Deletes ask first and clean up what depends on the deleted record.

## Backup files

A backup is one JSON file: `{ format: "arcana-backup", formatVersion, exportedAt, campaigns: [...] }`, where each
campaign carries its records by kind and its images as base64. `formatVersion` is raised whenever the layout changes,
and every older version keeps importing (`src/domain/backup.js`).

## Dependencies

Runtime and tooling follow the original ARCANA project: Vue 3, Vuetify 3, Pinia, TipTap, `@mdi/js`, Vite, Vitest,
Vue Test Utils, Playwright, ESLint and Prettier. Packages added for this app:

| Package                                                    | Why                                                                                                                        | Alternatives considered                            |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| `vue-router`                                               | Nested routes (campaign, section, record); hash history works on any static host and offline                               | hand-rolled routing                                |
| `@tiptap/extension-paragraph`, `@tiptap/extension-heading` | Extended so aligned text survives being saved as Markdown (already installed by StarterKit)                                | storing HTML; no text alignment                    |
| `dexie`                                                    | IndexedDB with typed tables, indexes, transactions for cascade deletes and versioned schema upgrades                       | a hand-written IndexedDB wrapper                   |
| `fake-indexeddb` (dev)                                     | Runs the real Dexie schema and upgrades in unit tests                                                                      | mocking Dexie                                      |
| `vite-plugin-vuetify` (dev)                                | Imports only the Vuetify components and styles in use: an empty app went from 630 kB JS / 520 kB CSS to a fraction of that | importing all components; registering each by hand |
