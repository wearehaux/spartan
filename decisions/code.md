# Code decisions

Lit components, public APIs, Storybook and testing. Format: [README](README.md).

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
