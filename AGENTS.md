# Arcana: product and UI rules

Arcana is an offline-first companion for Dungeons & Dragons Dungeon Masters. These rules apply to every change, by
people and by agents. Engineering rules (architecture, tests, git) are in [CLAUDE.md](CLAUDE.md).

## Application language

**English interface, multilingual content.**

- All application-authored user-facing text uses professional US English.
- Use official D&D 2024 terminology where applicable.
- Format user-facing dates, times and numbers for the user's locale (`Intl` APIs). Keep stored and serialized values
  locale-independent (ISO 8601 strings, plain numbers). Document any fixed display locale with its reason.
- Preserve the user's local time zone.
- User-authored content stays language-independent, with full Unicode support. Never translate, restrict or
  normalize it automatically, and preserve it unchanged through input, storage, search, import and export.
- Preserve internal identifiers and stored values.

## UI component standards

- Use Vuetify components for all UI. Prefer a native Vuetify component over a custom HTML control whenever one fits.
- Keep one centralized Vuetify theme (`src/plugins/vuetify.js`). Don't hard-code colors in components; use theme
  colors and CSS variables.
- Use Material Design Icons from `@mdi/js` through Vuetify's `mdi-svg` icon set.
- Preserve accessibility (labels, focus order, keyboard use, contrast), responsive layouts and offline use.
- Avoid unnecessary custom components, duplicated CSS and extra UI libraries.
- Bundle every runtime asset and font locally; the app must work with no network.

## Product principles

- **Minimum input, maximum utility.** Ask for information only when it helps the DM prepare or run a session. Only a
  name is required to create a record; everything else is optional.
- **Single source of truth.** Reference shared records by stable IDs. Never copy a record's data into another record.
- **Progressive disclosure.** Keep frequent actions visible; make advanced settings available on demand.
- **Automation first.** Derive and prefill information where it is safe. Require explicit confirmation for
  destructive actions such as deletes.
- **DM control.** Story decisions, revelations and outcomes stay under the DM's control.
- **Privacy by default.** Everything is DM-only. Nothing becomes player-facing without an explicit DM action.
- **Offline first.** Data lives in the browser (IndexedDB) and every feature works without a network. Support
  physical dice at the table.
- **Derived numbering.** Displayed numbers (such as session numbers) come from the actual order of records. Keep
  stable internal IDs.
- **Backward compatibility.** Existing stored data and backup files must keep loading. Schema changes go through a
  versioned upgrade, and backups carry a format version.
