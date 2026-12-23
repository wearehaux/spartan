# Docs decisions

The published docs site (`content/docs`, Next.js and Fumadocs). Format: [README](README.md).

## DOC-001: The docs site is usage documentation only

- **Date:** 2026-12-07 (recorded; adopted earlier)
- **Status:** Accepted
- **Links:** [Spartan Design System initiative](https://linear.app/wearehaux/initiative/spartan-design-system-b160f723f874)

**Decision.** The docs site publishes how to use the design system: getting started, foundations, theming and component references with live previews. Project documentation lives in Linear and this repository, not on the site.

**Why.** Mixing project management pages into the public docs confused the two audiences.

**Consequences.** Retired project routes redirect to Linear. Each component ships with its docs page.

## DOC-002: Docs site layout with a detached content panel

- **Date:** 2026-12-22
- **Status:** Proposed
- **Links:** Figma page `Documentation site` (node 1340:16), frame `Docs site / Desktop 1440 / Button` (1341:32)

**Decision.** The docs site gets a new design, drawn first in Figma. The side navigation sits on the muted page background (`color/surface/muted`). The page content sits in its own white panel (`color/surface/default`, `color/border/subtle` border, `radius/xl`), inset 8 px from the window edge. The panel holds the article, 764 px wide, and an "On this page" list. A component page has a header (title, Open in Figma, status badge, last updated, description), Examples, Code, Guidelines and Changelog tabs, then sections with example boxes (preview, optional controls, a footer with Show code and Copy code) and a feedback row. Everything uses Spartan components, text styles and semantic color variables. Three local components support it: `Docs site / Nav item`, `Docs site / TOC item` and `Docs site / Example footer`.

**Why.** The current Fumadocs layout looks generic. A detached panel separates navigation from reading and matches the reference Iroshan supplied.

**Consequences.** Only the Button page at 1440 px exists so far. The site code is not changed until this is accepted. The live demo toolbar has three switches: color scheme (Light, Dark), Style (Atlas, Selene, Helios, Ares) and Density (Relaxed, Compact), plus Reset. Open point: the mobile layout.
