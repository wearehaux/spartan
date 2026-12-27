# Code decisions

Lit components, public APIs, Storybook and testing. Format: [README](README.md).

## CODE-007: Icons inside the shipped components are Phosphor

- **Date:** 2026-12-27
- **Status:** Accepted
- **Links:** [SDS-233](https://linear.app/wearehaux/issue/SDS-233), CODE-004, CODE-006, [icon paths](../packages/components/src/icons/phosphor.ts), [third-party notices](../packages/components/THIRD_PARTY_NOTICES.md)

**Decision.** Every icon drawn by a component or template is unchanged [Phosphor](https://phosphoricons.com) artwork. This replaces the Lucide part of CODE-004 and the last sentence of CODE-006. Each icon uses the weight nearest to the line it replaced: Regular for 1.5px lines and Bold for 2px lines, on a 24px icon. Icon boxes, layout, states, motion and accessible names do not change. The paths are generated into `src/icons/phosphor.ts` and committed, so the published package has no icon dependency.

**Why.** One icon set in Storybook, components and products looks consistent, and it needs one MIT notice instead of three licenses.

**Consequences.** Charts, sparklines, banner art and the self-drawing check in Onboarding checklist are drawings, not icons, so they stay hand-drawn; that check follows the lines of Phosphor `check-circle`. `tests/publishable.test.ts` fails on any other hand-drawn SVG. Phosphor fills more of its box than Lucide, so some icons look slightly larger. Figma keeps its library, so glyph shapes differ until a Figma decision; a parity check should report this as known.

## CODE-006: Development uses Phosphor icons

- **Date:** 2026-12-27
- **Status:** Accepted
- **Links:** [SDS-232](https://linear.app/wearehaux/issue/SDS-232), [SDS-223](https://linear.app/wearehaux/issue/SDS-223), CODE-004, [packages/story-icons](../packages/story-icons)

**Decision.** Icons in development come from [Phosphor](https://phosphoricons.com), Regular weight. Storybook's Icons panel and all stories use it. The licensed Central Icons package and its `CENTRAL_LICENSE_KEY` setup are removed. This replaces the part of CODE-004 that kept the licensed package as Storybook tooling.

**Why.** Phosphor is MIT licensed, so it can be installed, committed and published without a key or sharing limits. The Central Icons license forbids sharing, and the set had already reached public Storybook builds (SDS-223).

**Consequences.** Public Storybook builds now show the real icons and carry the Phosphor license. The Icons panel tests run in CI instead of being skipped. `check-public-icons.mjs` stays as a guard against the licensed set. The glyphs inside the shipped components stay Lucide, and Figma keeps its library: moving either to Phosphor is a separate decision.

## CODE-005: npm names under @iroshandezilva, and the MIT license

- **Date:** 2026-12-26
- **Status:** Accepted
- **Links:** [SDS-226](https://linear.app/wearehaux/issue/SDS-226), [PRO-010](process.md), [LICENSE](../LICENSE)

**Decision.** The published packages are `@iroshandezilva/spartan-components` and `@iroshandezilva/spartan-tokens`, both starting at `0.1.0`. They replace the temporary names `@spartan/components` and `@spartan/tokens`. The private packages keep the `@spartan` scope because they never reach npm. The repository and both packages use the MIT license, and each package ships its own copy of `LICENSE` and a README. `tests/publishable.test.ts` enforces this.

**Why.** Iroshan owns the `@iroshandezilva` scope. It is a personal scope that can hold other work, so the names include `spartan`. MIT is short, well known and allows commercial use.

**Consequences.** Older decisions and changelog entries keep the temporary names. A published name cannot be reused or renamed, so changing it later means a new package and a deprecation. The Lucide and Feather notices still ship with the components.

## CODE-004: Shipped icons are Lucide, and the licensed icon package is Storybook tooling only

- **Date:** 2026-12-25
- **Status:** Accepted
- **Links:** [SDS-225](https://linear.app/wearehaux/issue/SDS-225), [SDS-223](https://linear.app/wearehaux/issue/SDS-223), [third-party notices](../packages/components/THIRD_PARTY_NOTICES.md), [packages/story-icons](../packages/story-icons)

**Decision.** The SVG masks in Checkbox, Select, Combobox and Dropdown menu are Lucide icons at a 1.5 stroke. Component sizes, layout and behavior do not change: each viewBox is cropped or widened so the glyph keeps close to its old size and its old drawn stroke. Only `src/components/*/assets` ships; icons used by stories live in `story-icons` folders. `@central-icons-react/round-outlined-radius-2-stroke-1.5` moves from `@spartan/components` to `@spartan/story-icons`, a private package. `@spartan/components` ships `THIRD_PARTY_NOTICES.md` with the Lucide (ISC) and Feather (MIT) licenses. `tests/publishable.test.ts` enforces all of this. Published JavaScript source maps contain their sources, and declaration maps are left out because they can only point at `src`, which does not ship.

**Why.** The Central Icons license forbids redistribution, so its artwork cannot be in a public npm package. As an optional dependency it would also run its license check on every consumer's install.

**Consequences.** Figma still uses the Central glyphs, so glyph shapes differ between code and Figma until a Figma decision; a parity check should report this as known. The Central exports remain in the git history from before this change. The license of the Spartan packages, their npm scope and publishing are still open.

## CODE-003: Tokens are their own package, and packages never reach outside their folder

- **Date:** 2026-12-25
- **Status:** Proposed
- **Links:** [SDS-225](https://linear.app/wearehaux/issue/SDS-225), [PRO-010](process.md), [packages/tokens](../packages/tokens), [packages/token-tools](../packages/token-tools)

**Decision.** `packages/tokens` (`@spartan/tokens`, a temporary name) ships the generated `tokens.css`, a `tokens.json` built from `tokens/source.json` without Figma provenance and with each CSS name, and the theme API. `@spartan/components` depends on it and keeps its `./theme` and `./tokens.css` exports. The token contracts, CSS generator and drift check move from `lib/` to `packages/token-tools`, which is private and never published. `tokens/source.json` stays the canonical source. No file in `packages/tokens` or `packages/components` may use a path that leaves its package, and a test enforces it.

**Why.** PRO-010 publishes tokens and components as two npm packages. A package that copies files from the repository root cannot be installed or versioned on its own. Figma IDs and keys are repository provenance, so package users do not need them.

**Consequences.** `public/tokens.css` is gone; the committed file is `packages/tokens/tokens.css`, with the same content. Commands that need the theme API build `@spartan/tokens` first. A new field in `tokens/source.json` reaches `tokens.json` only when the build script adds it. The final npm scope, the license and publishing are still open.

## CODE-002: Empty is one element with slots plus a media element

- **Date:** 2026-12-21
- **Status:** Proposed
- **Links:** [SDS-145](https://linear.app/wearehaux/issue/SDS-145), [SDS-143](https://linear.app/wearehaux/issue/SDS-143), [sp-empty](../packages/components/src/components/empty/sp-empty.ts)

**Decision.** shadcn Empty's six parts (Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription, EmptyContent) map to two Lit elements: `sp-empty` with `media`, `title`, default (description) and `content` slots, and `sp-empty-media` with `variant="default | icon"`. `bordered` adds shadcn's dashed outline; there are no sizes, Density scales it. The title is a heading at `heading-level`, 3 by default. It lives beside the existing `sp-empty-state` template, which stays a ready-made composition.

**Why.** Header, title, description and content are layout wrappers that need no API of their own, and slots keep the light DOM short, like Alert and Card. Media is its own element because the Figma file has a separate Empty / Media component with an icon variant.

**Consequences.** Figma Empty (SDS-143) maps its title, description, content and media slots to these slots and binds the 19 `empty/*` Component tokens; Empty / Media maps to `sp-empty-media` and its `variant`. Rebuilding `sp-empty-state` on `sp-empty` is a separate change.

## CODE-001: Lit Web Components adapted from shadcn

- **Date:** 2026-12-07 (recorded; adopted earlier)
- **Status:** Accepted
- **Links:** [packages/components](../packages/components)

**Decision.** Components are Lit Web Components in `@spartan/components`, using shadcn names, anatomy, states and APIs as the reference, and consuming only generated `--sp-*` tokens. Storybook is the playground.

**Why.** Framework-neutral components work in any product, and shadcn gives a well-known API vocabulary.

**Consequences.** The code components on `dev` are the source for the Figma rebuild: their properties, states, slots and sizes are the handoff for each Figma component.
