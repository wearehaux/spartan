# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

AGENTS.md is the project source of truth. Read the linked guide for the task: [.doc/project.md](.doc/project.md) for code, tokens, plugin, and Linear task tracking; [.doc/figma.md](.doc/figma.md) for any Figma work. Project documentation lives in the Obsidian vault at `~/Documents/brainer/02 Projects/Spartan/` (hub `Spartan.md`); Linear holds tasks only.

## Delivery policy

Follow [AGENTS.md](AGENTS.md#delivery): Figma restarts from foundations ([decisions/figma.md](decisions/figma.md)), led by Iroshan one confirmed step at a time with the `figma-*` agents and [.doc/figma-workflow.md](.doc/figma-workflow.md). Figma or code can lead a component; it is finished only when a parity check shows both match ([PRO-006](decisions/process.md)). Track work in the Linear initiative (Figma components, Code components, Docs site); a component has a related issue in each of the first two. Record decisions in `decisions/` and changes in `CHANGELOG.md`. The [theme report](doc/theme-system-report.html) and [implementation plan](doc/code-first-implementation-plan.html) are planning context, not approved migrations.

Figma MCP limits and importer runtime checks gate Figma writes only. Preserve 🟢 pages; only Iroshan marks a page 🟣.

## Repository state

- All code lives at the repository root, with its own `package.json` and four packages: `packages/tokens`, `packages/components`, and the private `packages/token-tools` and `packages/story-icons` (the only place that lists the Phosphor icon package). The old React monorepo (`apps/`, the old `packages/`, old root config) shows as deletions or replaced files in `git status`. Keep those deletions and never restore the old project.
- Root `.npmrc` (`engine-strict`) and `.node-version` (Node 26) still apply.
- `.changeset/` and `.github/workflows/release.yml` release the two npm packages; see [RELEASING.md](RELEASING.md). They are new. The React-era CI workflows, `.github/` guides, changesets, and the `spartan-component-builder` skill were deleted. Do not recreate them; the earlier React Linear issues are historical only.
- `doc/` holds reference captures (Attio audits) and planning reports. It is not part of the build. `.doc/` holds the agent guides. `decisions/` holds the decision log by area, and `CHANGELOG.md` the dated changes.

## Commands

Run everything from the repository root with pnpm (the only supported package manager):

```sh
pnpm install
pnpm dev              # Next.js on http://127.0.0.1:4310
pnpm test             # node:test over tests/*.test.ts via tsx
pnpm build            # tokens:build, plugin:build, components:build, then next build --webpack
pnpm typecheck        # app tsconfig plus plugin/tsconfig.json
pnpm tokens:build     # Git-authored tokens/source.json -> packages/tokens/tokens.css, no Figma import
pnpm tokens:check     # validate authored source and fail if generated CSS is stale
pnpm tokens:drift     # compare authored source with saved Figma export; optional export-path
pnpm tokens:import    # review candidate only; optional export-path and --out candidate-path
pnpm tokens:manifest  # diff a Figma hash manifest against the snapshot to find what to refetch
pnpm plugin:build     # esbuild plugin/code.ts + ui.html -> plugin/dist
pnpm components:build # packages/tokens -> dist, then packages/components -> dist (typed exports + tokens.css)
pnpm storybook        # Lit Storybook on http://127.0.0.1:6006
pnpm test:e2e         # builds Storybook, then real-keyboard Chromium tests (Playwright)
pnpm icons:generate   # (in packages/components) Phosphor icons -> git-ignored Storybook data
```

Run a single test file or test by name:

```sh
node --import tsx --test tests/tokens.test.ts
node --import tsx --test --test-name-pattern="aliases" tests/*.test.ts
```

## Architecture

Follow [tokens/THEME-CONTRACT.md](tokens/THEME-CONTRACT.md) for the implemented Brand/System separation, family Style recipes, local Appearance and named Density roles. Preserve current density typography/icons and Card anatomy. Build/check enforce ownership rules in `packages/token-tools/src/token-ownership.ts`. **Foundations / Theme contract** contains infrastructure fixtures for review, while production component adoption stays on its existing issue.

The token pipeline feeds the Lit components in `packages/components` (`@iroshandezilva/spartan-components`: `sp-button`, `sp-icon-button`) and their Storybook.

- `tokens/source.json` (`spartan.tokens.v2`) is the canonical Git authoring source, seeded from the verified Figma export without changing its values, aliases, modes, or identities. Edit it through reviewed changes. `packages/tokens/tokens.css` is generated from it; do not edit CSS by hand. [tokens/README.md](tokens/README.md) covers authoring and validation.
- `packages/tokens` (`@iroshandezilva/spartan-tokens`) is the package other projects install: `tokens.css`, `tokens.json` (built from the authored source without Figma provenance) and the theme API. `packages/token-tools` (`@spartan/token-tools`) holds the token contracts and generators, exports TypeScript source and is never published. Nothing in `packages/tokens` or `packages/components` may use a path that leaves its package; `tests/package-boundaries.test.ts` enforces it ([CODE-003](decisions/code.md)).
- `tokens/figma/spartan-ds.export.json` is read-only migration provenance and a comparison snapshot of 547 variables in seven collections, including 07 Style. `tokens/figma/README.md` explains collection modes and deliberate reconciliation. `tokens:build` and `tokens:check` do not import or compare Figma. `tokens:drift [export-path]` reports differences without writes and exits 1 for drift. `tokens:import [export-path] [--out candidate-path]` writes a review candidate, defaulting to `tokens/figma/import-candidate.json`, and refuses existing files and the canonical source path. Review the candidate and manually merge accepted changes; never automatically replace the authored source.
- Figma provenance, token/collection bindings, and mode IDs are optional for new code-authored entries. Preserve existing IDs and keys and never invent them. Production v2 support in the Figma plugin remains tracked in [HAUX-85](https://linear.app/wearehaux/issue/HAUX-85); the ownership migration does not upgrade that plugin.
- `packages/token-tools/src/figma-tokens.ts` is the v2 contract: import, validation, cross-collection alias resolution, mode-aware CSS (`data-sp-mode-<collection>` attributes), and drift diff. It fails explicitly on unresolved aliases, type or unit mismatches, cycles, and unsupported values.
- `packages/token-tools/src/token-contract.ts` is the v1 contract. It still drives the custom Figma plugin and its fixture `tokens/fixtures/lab.json`, and rejects cross-collection aliases. Changes there affect the plugin and its tests.
- `plugin/code.ts` is the custom Figma plugin (no MCP). It validates input with the v1 contract, previews a diff, then applies it, persisting a token-key to Figma-ID map in root plugin data (`spartan-token-map-v1`). It cannot import the production v2 source yet. Import `plugin/manifest.json` into Figma; it has no network access.
- Storybook has an Icons panel (`.storybook/manager.tsx`) over the Phosphor icons (MIT), generated into a git-ignored file. Use Phosphor for every icon, also inside components, never Central Icons ([CODE-006 and CODE-007](decisions/code.md)); see `README.md`.
- Theme settings are five independent attributes (style, color scheme, contrast, hue, density); high contrast is a boolean, never a theme value. The CSS composes them with inherited toggle variables, `packages/tokens/src/theme.ts` is the runtime API (re-exported by `@iroshandezilva/spartan-components`), and Storybook has a control for each. See `tokens/figma/README.md`.
- Components consume only generated `--sp-*` variables. Sizes, paddings, type, and icon sizes come from the Component and Density collections, so Relaxed and Compact density change them.
- The Next.js + Fumadocs app publishes the design-system usage docs from `content/docs` (Getting started, Foundations, Theming, Components) with static search at `/api/search`. Retired project routes redirect to Linear via `lib/linear-docs.json` (written to `out/_redirects` by `scripts/cloudflare-files.mjs`). `content/archive` MDX are frozen migration snapshots; do not edit them as live docs. There is no local task tracker. `pnpm docs:build` also embeds the static Storybook at `/storybook`. The site is a static export on Cloudflare; build and deploy steps are in `README.md`.

## Session logs

Session logging: **on** (set to `off` to stop).

- At the end of a working session, or when the user says "log session", call the `session-logger` subagent (`.claude/agents/session-logger.md`, Haiku). Pass only the date and a summary of 25 words or fewer: what was done and where it stopped.
- Do not read or rewrite the log yourself; the subagent prepends one line to `Session Log - Spartan` in the Obsidian vault at `02 Projects/Spartan/Log/` and bumps the hub's `updated` date.
- The log is minimal on purpose. Decisions go in `decisions/`, status and plans go in the vault hub and its notes, and issue evidence still goes in Linear.

## Writing rules

- Do not use em dashes in code or docs.
- Mocked Plugin API tests and a passing build do not prove Figma runtime behavior; say so when reporting.
