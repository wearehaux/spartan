# Spartan Design System

Code-owned design system using Lit, Storybook, and a custom Figma token plugin.

Tasks live in Linear, in the [Spartan Design System initiative](https://linear.app/wearehaux/initiative/spartan-design-system-b160f723f874): Figma components, Code components and Docs site, plus Token pipeline and Figma token sync plugin.

Project documentation, status and history live in the Obsidian vault at `~/Documents/brainer/02 Projects/Spartan/` (hub `Spartan.md`). The older Linear project documents are frozen history.

Each component has a Figma issue and a related Code issue; it is complete when both are Done. Decisions are recorded by area in [decisions/](decisions/README.md) and changes in [CHANGELOG.md](CHANGELOG.md). Figma work follows [.doc/figma-workflow.md](.doc/figma-workflow.md).

## Local commands

```sh
pnpm install
pnpm storybook
```

- `pnpm storybook`: Lit Storybook playground on http://127.0.0.1:6006
- `pnpm storybook:build`: static Storybook build
- `pnpm components:build`: build `packages/tokens` (`@iroshandezilva/spartan-tokens`), then `packages/components` (`@iroshandezilva/spartan-components`), which depends on it
- `pnpm tokens:build`: generate `packages/tokens/tokens.css` from Git-authored `tokens/source.json`; it never imports Figma
- `pnpm tokens:check`: validate the authored source and fail when generated CSS is stale
- `pnpm tokens:drift [export-path]`: compare the authored source with the saved or supplied Figma export without writing files; differences exit 1
- `pnpm tokens:import [export-path] [--out candidate-path]`: create a review candidate, defaulting to `tokens/figma/import-candidate.json`; refuses existing output files and the canonical source path
- `pnpm test:e2e`: builds Storybook and runs real-keyboard Chromium tests
- `pnpm test`: builds the component package, then runs token, plugin, and package-consumer checks
- `pnpm build`: token output, plugin bundle, and the two packages
- `pnpm typecheck`: TypeScript checks
- `pnpm plugin:build`: rebuild the Figma development plugin

`tokens/source.json` (`spartan.tokens.v2`) is the canonical Git authoring source, seeded from the verified Spartan DS export with its values, aliases, modes, and identities preserved. Edit it through reviewed changes and regenerate CSS, which is never edited by hand. Read [the token authoring guide](tokens/README.md) and [the Figma snapshot guide](tokens/figma/README.md) for ownership, validation, and deliberate reconciliation.

Import `plugin/manifest.json` into Figma. Read the [Linear plugin guide](https://linear.app/wearehaux/document/custom-figma-plugin-634833fa2f31) before use. The plugin and its tests still use the isolated v1 fixture in `tokens/fixtures/lab.json`; it cannot apply the production v2 source yet. Its production upgrade is tracked in [HAUX-85](https://linear.app/wearehaux/issue/HAUX-85), and real Figma runtime validation remains pending. The first Lit components (`sp-button`, `sp-icon-button`, `sp-input`, `sp-textarea`, `sp-checkbox`, `sp-radio-group`, `sp-switch`, `sp-select`, and `sp-dropdown-menu`) and Storybook live in `packages/components`; Figma parity is tracked in their Linear issues.

This directory preserves the previous workspace's pending deletions and does not restore the earlier React implementation.

## Icons in Storybook

Buttons take icons in the `start` (left) and `end` (right) slots, and any `<svg>` works. Storybook offers the [Phosphor](https://phosphoricons.com) icons (Regular weight, MIT license) through an **Icons** panel: search by name or keyword, then pick a left and a right icon. Use Phosphor for icons in development ([CODE-006](decisions/code.md)).

- `@phosphor-icons/core` is a dependency of `packages/story-icons`, a private package that only Storybook tooling uses, so no published package lists it. It needs no license key.
- `pnpm storybook` and `pnpm storybook:build` run `icons:generate`, which writes git-ignored `packages/components/.storybook/generated/icons.json`. Storybook builds serve the Phosphor license at `licenses/phosphor-icons.txt`.
- The icons inside the shipped components are Phosphor too ([CODE-007](decisions/code.md)). Their paths are committed in `packages/components/src/icons/phosphor.ts`. To add one, add its name to `packages/components/scripts/generate-icons.mjs`, run `pnpm --filter @iroshandezilva/spartan-components icons:components`, and draw it with `icon()` from `src/icons/icon.ts`. Figma uses its own icon library.

## Figma Console MCP

`.mcp.json` adds [Figma Console MCP](https://github.com/southleft/figma-console-mcp) in local mode (`npx -y figma-console-mcp@latest`) for agents in this repo. It reads your token from the environment, so nothing secret is committed.

- Make a Figma personal access token and export it before starting your agent: `export FIGMA_ACCESS_TOKEN=figd_...`. Keep it in 1Password; never commit it.
- In Figma Desktop, import `~/.figma-console-mcp/plugin/manifest.json` (Plugins, Development, Import plugin from manifest). The folder appears after the server starts once. Run the Desktop Bridge plugin in the Spartan DS file; it connects by itself.
- Ask the agent "Check Figma status" to confirm. Usage notes are in the vault note `Start Using Figma Console MCP - Spartan`.

## Branches

`dev` is the default branch and the target for feature pull requests. `main` only receives release pull requests from `dev`; see [RELEASING.md](RELEASING.md). [CONTRIBUTING.md](CONTRIBUTING.md) explains how to make a change. Both branches are protected by rulesets and take pull requests only. The `validate` workflow runs on pull requests and pushes to both branches. Run `pnpm tokens:check`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, and `pnpm test:stories` locally before opening a pull request into `dev`. Figma drift is a separate reconciliation check and does not gate code CI.

## Documentation site

The usage docs live in their own repository, [spartan-docs](https://github.com/iroshandezilva/spartan-docs), and are published at https://spartan-docs.iroshandezilva.workers.dev ([DOC-004](decisions/docs.md)). They install the published npm packages and take Storybook from the GitHub Release of that components version. Update them after a release here.

Never publish a Storybook that contains the licensed Central Icons set. The Iconists license forbids sharing it. This repository no longer installs it, and `packages/components/scripts/check-public-icons.mjs` still stops a public build if the set is present.

The older Vercel projects `spartan-docs` and `spartan-storybook` stay online until Iroshan retires them (SDS-229). `vercel.json` goes with them.

## Theme settings

The [shared theme contract](tokens/THEME-CONTRACT.md) defines Brand/System separation,
family Style recipes, local Appearance, and named Density roles. Review the live
**Foundations / Theme contract** fixture in Storybook. Production component adoption
and Figma synchronization retain their separate issue evidence.

Style (Atlas, Selene, Helios, Ares), color scheme (Light, Dark), **high contrast** (on or off), brand hue, and density are five independent settings. High contrast is a boolean that composes with every style and both color schemes, not a theme value. Set them with `applyTheme` from `@iroshandezilva/spartan-components/theme`, or with the `data-sp-mode-*` attributes. Storybook has a control for each, including a High contrast switch, and they are Storybook globals, so a shared link reproduces them. See `tokens/figma/README.md` for the attributes, the migration from the earlier combined theme values, and how the CSS composes them.
