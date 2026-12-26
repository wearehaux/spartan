# Spartan Design System

Code-owned design system using Lit, Storybook, and a custom Figma token plugin.

Tasks live in Linear, in the [Spartan Design System initiative](https://linear.app/wearehaux/initiative/spartan-design-system-b160f723f874): Figma components, Code components and Docs site, plus Token pipeline and Figma token sync plugin.

Project documentation, status and history live in the Obsidian vault at `~/Documents/brainer/02 Projects/Spartan/` (hub `Spartan.md`). The older Linear project documents are frozen history.

Each component has a Figma issue and a related Code issue; it is complete when both are Done. Decisions are recorded by area in [decisions/](decisions/README.md) and changes in [CHANGELOG.md](CHANGELOG.md). Figma work follows [.doc/figma-workflow.md](.doc/figma-workflow.md).

## Local commands

```sh
pnpm install
pnpm dev
```

`/docs` is the published design-system usage documentation (Fumadocs), served from `content/docs`. The retired project routes (`/docs/project/*`, `/docs/architecture`, `/docs/sync/*`, `/docs/development/*`) still redirect to their Linear documents. `content/archive` remains as a migration snapshot and should not be updated as live documentation.

- `pnpm storybook`: Lit Storybook playground on http://127.0.0.1:6006
- `pnpm storybook:build`: static Storybook build
- `pnpm docs:storybook`: build Storybook and copy it to `public/storybook`, where the docs site serves and embeds it at `/storybook`
- `pnpm docs:build`: `docs:storybook` plus `pnpm build` and the Cloudflare rules, the production build of the docs site in `out/`
- `pnpm components:build`: build `packages/tokens` (`@iroshandezilva/spartan-tokens`), then `packages/components` (`@iroshandezilva/spartan-components`), which depends on it
- `pnpm tokens:build`: generate `packages/tokens/tokens.css` from Git-authored `tokens/source.json`; it never imports Figma
- `pnpm tokens:check`: validate the authored source and fail when generated CSS is stale
- `pnpm tokens:drift [export-path]`: compare the authored source with the saved or supplied Figma export without writing files; differences exit 1
- `pnpm tokens:import [export-path] [--out candidate-path]`: create a review candidate, defaulting to `tokens/figma/import-candidate.json`; refuses existing output files and the canonical source path
- `pnpm test:e2e`: builds Storybook and runs real-keyboard Chromium tests
- `pnpm test`: builds the component package, then runs token, plugin, package-consumer, and historical local tracker checks
- `pnpm build`: token output, plugin bundle, component package, and the Next.js docs build
- `pnpm typecheck`: TypeScript checks
- `pnpm plugin:build`: rebuild the Figma development plugin

`tokens/source.json` (`spartan.tokens.v2`) is the canonical Git authoring source, seeded from the verified Spartan DS export with its values, aliases, modes, and identities preserved. Edit it through reviewed changes and regenerate CSS, which is never edited by hand. Read [the token authoring guide](tokens/README.md) and [the Figma snapshot guide](tokens/figma/README.md) for ownership, validation, and deliberate reconciliation.

Import `plugin/manifest.json` into Figma. Read the [Linear plugin guide](https://linear.app/wearehaux/document/custom-figma-plugin-634833fa2f31) before use. The plugin and its tests still use the isolated v1 fixture in `tokens/fixtures/lab.json`; it cannot apply the production v2 source yet. Its production upgrade is tracked in [HAUX-85](https://linear.app/wearehaux/issue/HAUX-85), and real Figma runtime validation remains pending. The first Lit components (`sp-button`, `sp-icon-button`, `sp-input`, `sp-textarea`, `sp-checkbox`, `sp-radio-group`, `sp-switch`, `sp-select`, and `sp-dropdown-menu`) and Storybook live in `packages/components`; Figma parity is tracked in their Linear issues.

This directory preserves the previous workspace's pending deletions and does not restore the earlier React implementation.

## Icons in Storybook

Buttons take icons in the `start` (left) and `end` (right) slots, and any `<svg>` works. Storybook offers the licensed [Central Icons](https://iconists.co/central) set (round, outlined, radius 2, stroke 1.5, the Figma icon spec) through an **Icons** panel: search by name or keyword, then pick a left and a right icon.

- The icon package is an optional dependency of `packages/story-icons`, a private package that only Storybook tooling uses, so no published package lists it. Install with your license key in the environment: `CENTRAL_LICENSE_KEY=... pnpm install`. Never commit the key.
- `pnpm storybook` and `pnpm storybook:build` run `icons:generate`, which writes git-ignored `packages/components/.storybook/generated/icons.json`. Nothing from the icon set is in `src`, `dist`, or git, and the license forbids redistributing it. The icons that components ship are [Lucide](https://lucide.dev) (ISC); see `packages/components/THIRD_PARTY_NOTICES.md`.
- Without the package installed, stories fall back to a plain plus icon and the panel explains how to enable the library.

## Figma Console MCP

`.mcp.json` adds [Figma Console MCP](https://github.com/southleft/figma-console-mcp) in local mode (`npx -y figma-console-mcp@latest`) for agents in this repo. It reads your token from the environment, so nothing secret is committed.

- Make a Figma personal access token and export it before starting your agent: `export FIGMA_ACCESS_TOKEN=figd_...`. Keep it in 1Password; never commit it.
- In Figma Desktop, import `~/.figma-console-mcp/plugin/manifest.json` (Plugins, Development, Import plugin from manifest). The folder appears after the server starts once. Run the Desktop Bridge plugin in the Spartan DS file; it connects by itself.
- Ask the agent "Check Figma status" to confirm. Usage notes are in the vault note `Start Using Figma Console MCP - Spartan`.

## Branches

`dev` is the default branch and the target for feature pull requests. `main` only receives release pull requests from `dev`; see [RELEASING.md](RELEASING.md). [CONTRIBUTING.md](CONTRIBUTING.md) explains how to make a change. Both branches are protected by rulesets and take pull requests only. The `validate` workflow runs on pull requests and pushes to both branches. Run `pnpm tokens:check`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, and `pnpm test:stories` locally before opening a pull request into `dev`. Figma drift is a separate reconciliation check and does not gate code CI.

## Documentation site

The docs site is Next.js with Fumadocs. Pages are MDX under `content/docs`, grouped as Getting started, Foundations, Theming, and Components, and ordered by each folder's `meta.json`. Search is a static index at `/api/search`. The site is styled with the generated `--sp-*` tokens, and the Settings menu in its sidebar sets the `data-sp-mode-*` theme attributes.

- Run it: `pnpm dev` (http://127.0.0.1:4310). Embeds point at `/storybook`, so run `pnpm docs:storybook` once, or set `NEXT_PUBLIC_STORYBOOK_URL=http://127.0.0.1:6006` and run `pnpm storybook`.
- Add a component page: copy `content/templates/component-page.mdx` to `content/docs/components/<name>.mdx`, add the name to `content/docs/components/meta.json`, and fill every table from the component source. Describe implemented behavior only. `tests/docs.test.ts` fails if a page lacks a title or description, embeds a story id that does not exist, or uses an em dash.
- Ownership: usage documentation lives here. Task tracking stays in Linear. Project documentation lives in the Obsidian vault, and decisions live in `decisions/`.

## Publishing on Cloudflare

The docs site is live at https://spartan-docs.iroshandezilva.workers.dev. It is a static export (`out/`) served by Cloudflare Workers static assets, with no server code. `wrangler.jsonc` holds the settings. Storybook has no site of its own: the docs serve a copy at `/storybook` for their embeds and links.

```sh
pnpm docs:build    # Storybook, packages, static docs, then the Cloudflare rules in out/
pnpm docs:serve    # serve out/ locally with Cloudflare's runtime on http://127.0.0.1:4310
pnpm docs:deploy   # check for licensed icons, then publish; needs `wrangler login` once
```

- `scripts/cloudflare-files.mjs` writes `out/_redirects` (from `lib/linear-docs.json`) and `out/_headers`. `next dev` does not apply these rules.
- Search loads the static index at `/api/search` and runs in the browser.
- Deploys are by hand until the docs have their own repository (SDS-227). Pushing to Git does not update the Cloudflare site.
- To undo a deploy, run `pnpm dlx wrangler@4.177.0 rollback`.

Never publish a Storybook that contains the licensed icons. The Iconists license forbids sharing them. `pnpm docs:build` always writes an empty icon set, so embeds show the plain fallback icon, and `packages/components/scripts/check-public-icons.mjs` stops the build and the deploy if the set is present. Hosted builds on Cloudflare and Vercel are guarded the same way.

The older Vercel projects `spartan-docs` and `spartan-storybook` stay online until Iroshan retires them (SDS-229). `vercel.json` goes with them.

## Theme settings

The [shared theme contract](tokens/THEME-CONTRACT.md) defines Brand/System separation,
family Style recipes, local Appearance, and named Density roles. Review the live
**Foundations / Theme contract** fixture in Storybook. Production component adoption
and Figma synchronization retain their separate issue evidence.

Style (Atlas, Selene, Helios, Ares), color scheme (Light, Dark), **high contrast** (on or off), brand hue, and density are five independent settings. High contrast is a boolean that composes with every style and both color schemes, not a theme value. Set them with `applyTheme` from `@iroshandezilva/spartan-components/theme`, or with the `data-sp-mode-*` attributes. Storybook has a control for each, including a High contrast switch, and they are Storybook globals, so a shared link reproduces them. See `tokens/figma/README.md` for the attributes, the migration from the earlier combined theme values, and how the CSS composes them.
