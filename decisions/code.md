# Code decisions

Lit components, public APIs, Storybook and testing. Format: [README](README.md).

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
