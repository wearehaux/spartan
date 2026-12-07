# Code decisions

Lit components, public APIs, Storybook and testing. Format: [README](README.md).

## CODE-001: Lit Web Components adapted from shadcn

- **Date:** 2026-12-07 (recorded; adopted earlier)
- **Status:** Accepted
- **Links:** [packages/components](../packages/components)

**Decision.** Components are Lit Web Components in `@spartan/components`, using shadcn names, anatomy, states and APIs as the reference, and consuming only generated `--sp-*` tokens. Storybook is the playground.

**Why.** Framework-neutral components work in any product, and shadcn gives a well-known API vocabulary.

**Consequences.** The code components on `dev` are the source for the Figma rebuild: their properties, states, slots and sizes are the handoff for each Figma component.
