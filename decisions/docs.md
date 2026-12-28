# Docs decisions

The published docs site (Next.js and Fumadocs). It moved to its own repository, [spartan-docs](https://github.com/iroshandezilva/spartan-docs), on 2026-12-26, and its code was removed from here on 2026-12-29. New docs decisions, from DOC-004 (Storybook comes from the component release) on, are recorded in [its decisions folder](https://github.com/iroshandezilva/spartan-docs/tree/main/decisions). The entries below are history. Format: [README](README.md).

## DOC-003: The docs site is static files on Cloudflare, and Storybook has no site of its own

- **Date:** 2026-12-25
- **Status:** Accepted
- **Links:** [SDS-229](https://linear.app/wearehaux/issue/SDS-229), `wrangler.jsonc` and `scripts/cloudflare-files.mjs` in the docs repository

**Decision.** The docs site moves from Vercel to Cloudflare Workers static assets. Next.js exports it to static files, so no server code runs. Only the docs site is hosted. The docs keep a copy of Storybook at `/storybook`, because their pages embed and link to stories.

**Why.** Iroshan asked for Cloudflare hosting and for the docs to be the only live site. Every page and the search index are already known at build time, so a server adds cost and upkeep with no benefit.

**Consequences.** Redirects and headers are Cloudflare rules written after the build, and `next dev` does not apply them. Search downloads its index (about 0.8 MB compressed) when the dialog opens. Features that need a server, such as image optimization, are not available. Deploys are by hand until the docs repository exists (SDS-227).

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
- **Links:** [Spartan Doc site Figma file](https://www.figma.com/design/EI2vAeFEnVvFyuKAJCtUyY/Spartan-Doc-site?node-id=0-1) (Button: 2:3448, 2:3960, 2:4209, 2:4661), [SDS-230](https://linear.app/wearehaux/issue/SDS-230). The first draft was page `Documentation site` (1340:16) in the Spartan DS file.

**Decision.** The docs site gets a new design, drawn first in Figma. The side navigation sits on the muted page background (`color/surface/muted`). The page content sits in its own white panel (`color/surface/default`, `color/border/subtle` border, `radius/xl`), inset 8 px from the window edge. The panel holds the article, 764 px wide, and an "On this page" list. A component page has a header (title, Open in Figma, status badge, last updated, description), Examples, Code, Guidelines and Changelog tabs, then sections with example boxes (preview, optional controls, a footer with Show code and Copy code) and a feedback row. Everything uses Spartan components, text styles and semantic color variables. Three local components support it: `Docs site / Nav item`, `Docs site / TOC item` and `Docs site / Example footer`.

**Why.** The current Fumadocs layout looks generic. A detached panel separates navigation from reading and matches the reference Iroshan supplied.

**Consequences.** The shell and the Button page are built, and Button is the template for the other component pages. The site uses the repository's facts where Figma differs, such as the package name, dates and the component list. Selection in the docs interface is gray. The playground changes Style, hue, density, direction, color scheme and contrast, and the component's properties. Below 1200 px "On this page" becomes a menu above the article, and on phones the sidebar becomes a drawer. "Was this page helpful?" opens a prefilled GitHub issue, because the site has no server. Still to build: Home, Components overview, Installation, Foundations, Theming, and the other component pages.
