@AGENTS.md

# Engineering rules

## Commands

Run from the repository root. Node `^20.19.0 || >=22.12.0`.

| Command             | What it does                                                                                           |
| ------------------- | ------------------------------------------------------------------------------------------------------ |
| `npm run dev`       | Dev server at http://127.0.0.1:4173                                                                    |
| `npm run build`     | Builds to `dist/`                                                                                      |
| `npm run check`     | Lint, format check and unit tests: run before every commit                                             |
| `npm run test:unit` | Vitest (jsdom, `fake-indexeddb`) for `tests/unit/**/*.spec.js`                                         |
| `npm run test:e2e`  | Playwright against the production build; set `PLAYWRIGHT_CHROMIUM_PATH` to use a preinstalled Chromium |
| `npm run format`    | Prettier: tabs, no semicolons, single quotes, width 120                                                |

`npm run check` and `npm run build` must both pass before a change is committed.

## Language

The project is written in **JavaScript** (ES modules), not TypeScript.

- New files are `.js` or `.vue` with `<script setup>`. Don't add `.ts` files, `lang="ts"` or TypeScript tooling.
- Declare component props with `defineProps({...})`, giving each a `type` and `required` or `default`; list events
  with `defineEmits([...])`.
- Record shapes are documented as JSDoc typedefs in `src/domain/types.js`. Keep them current. Nothing checks them, so
  cover behavior with tests and validate data that comes from outside the app (such as backup files).

## Architecture

```
src/
  plugins/     vuetify (theme), router (hash history), pinia
  domain/      plain JavaScript rules and the data model: no Vue, no storage, no DOM
  services/    Dexie database, repository implementations, assets, backup
  stores/      Pinia stores, one per kind of record
  features/    screens and components of one feature
  components/  components several features share
  composables/ shared composition functions
```

- **One owner per kind of data.** Each kind of record (campaigns, sessions, players, NPCs, organizations, locations,
  tokens, maps, links) has one Pinia store that holds its records in a map by ID.
- **Only store actions write.** Components read getters and call actions; they never change a record, not even a copy.
- **Stores reach storage only through the `Repository` contract** (documented in `src/services/repository.js`).
  Components and composables never import Dexie or `src/services/db.js`.
- **Records reference each other by ID.** Relationships between players, NPCs, organizations and locations are `Link`
  records; never embed one record in another.
- **`ownerId`** on players, NPCs, organizations, locations, tokens, maps and links is the owning campaign's ID. It is
  named generically on purpose: one-shot adventures (planned, see Roadmap) will own the same records.
- **Plain data at the storage boundary.** Save plain objects (`toRaw`/structured clone), never reactive proxies.
- **Binary files stay out of Pinia.** Images are `Asset` rows in their own table, referenced by ID; components get
  object URLs through `useAssetUrl`, which revokes them.
- **Schema changes** need a new Dexie `version(n)` with an `upgrade()` step and a unit test that upgrades data from
  the previous version. Backup files carry a `formatVersion`; old versions must keep importing.
- Put rules (calculations, validation, filtering, cascades) in `src/domain/` with unit tests.

## Tests

- Never use real campaign data in tests, fixtures, screenshots or commits. Use made-up names.
- Don't weaken, skip or delete a test to make checks pass. If a test has to change, explain why in the commit.
- New domain rules and store actions get unit tests; user flows get Playwright coverage in `tests/e2e/`.

## Packages

Before adding a package, record in the README's "Dependencies" table why it is needed and which alternatives were
considered. Prefer Vuetify, Vue and the existing packages over new ones.

## Git workflow

Lightweight GitHub Flow with tags:

- `main` is the only long-lived branch. It must always build and pass checks, and it is what gets deployed. It is the
  GitHub default branch.
- Work branches start from `main` and use a prefix that fits the task: `feature/`, `bugfix/`, `refactor/`,
  `hotfix/`. Each opens a **draft** pull request into `main` and is deleted after merging.
- Releases are tags on `main` (`v0.1.0`, `v0.2.0`, …), each with a GitHub Release holding the changelog. There are
  no `release`, `prod` or `dev` branches.
- Hotfixes: a `hotfix/` branch from `main`, merged back, then a patch tag. If `main` has unreleased work that
  shouldn't ship, branch from the last tag instead, tag the fix, and merge it back into `main`.
- Never push directly to `main`, force-push, delete a remote branch or merge a pull request unless the owner asks.
- Don't change other people's branches.
- Verify every change locally (`npm run check`, `npm run build`, and the app itself for UI changes) before committing.
  Then commit, push the work branch and open or update its draft pull request.

## Reporting

- Report results exactly. Say what you didn't run or couldn't verify. A Linux run doesn't verify Windows or macOS
  behavior.
- If network or permission limits block something, report the exact command, error and blocked host instead of
  working around it.

## Roadmap

- **One-shot adventures** come after the campaign features are stable: a `OneShot` record (title, description,
  summary, general notes, plot) that owns NPCs, organizations, locations, maps and tokens through `ownerId`, reusing
  the same stores and screens.
