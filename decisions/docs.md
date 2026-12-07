# Docs decisions

The published docs site (`content/docs`, Next.js and Fumadocs). Format: [README](README.md).

## DOC-001: The docs site is usage documentation only

- **Date:** 2026-12-07 (recorded; adopted earlier)
- **Status:** Accepted
- **Links:** [Spartan Design System initiative](https://linear.app/wearehaux/initiative/spartan-design-system-b160f723f874)

**Decision.** The docs site publishes how to use the design system: getting started, foundations, theming and component references with live previews. Project documentation lives in Linear and this repository, not on the site.

**Why.** Mixing project management pages into the public docs confused the two audiences.

**Consequences.** Retired project routes redirect to Linear. Each component ships with its docs page.
