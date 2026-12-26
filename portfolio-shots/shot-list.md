# Spartan portfolio shots

Upwork, 16:9, 1920 × 1080, silent loops. Upload in this order. Each caption is under 300 characters.

The images and videos are not in Git. To record a video again, from `portfolio-shots/`: `node build.mjs`, then `node capture.mjs <shot> <out.mp4>` (shots 3 to 6: `component-cluster`, `component-grid`, `sample-ui`, `theme-swap`). Shots 1, 2, 7 and 8 are exported from the "Portfolio shots" page in the Spartan DS Figma file.

## 1. Cover
`01-cover.png` (still)

> Spartan is my own design system: a Figma library and a set of web components. Work can start on either side, in Figma or in code. I only call a component done when a check shows both sides match.

Source: Either Side Can Lead (2026-12-22).

## 2. Layer stack
`02-layer-stack.mp4` (8 s)

> I moved the tokens out of Figma and into Git. While Figma was the source, code changes had no safe home and I couldn't see the two drifting apart. Now there is one file to change, and every layer above it follows.

Source: Tokens Live in Git (2026-10-13).

## 3. Component cluster
`03-component-cluster.mp4` (10 s)

> Brand color and system color are separate here. A product can choose blue, purple, orange or sky for its main actions. Focus and selected controls keep the same system blue, so they stay readable whatever the brand is.

Source: Brand and System Colors (2026-10-13).

## 4. Component grid
`04-component-grid.mp4` (10 s)

> Button used to have a Shape property. With the style experiments, it left me with 167 duplicate masters. I removed it and moved shape into the style. Want a pill button? Switch the style to Helios.

Source: Style Modes (2026-10-09).

## 5. Sample UI
`05-sample-ui.mp4` (12 s)

> I kept Spartan general, not tied to one industry. So the templates cover what most SaaS products need, like invoices, usage limits and plan pickers. This billing page is put together from Spartan components. The data is a sample.

Source: Goal, Scope; `packages/components/src/templates`.

## 6. Theme swap
`06-theme-swap.mp4` (12.5 s)

> Style and light or dark are separate settings, so any of the four styles works in both. High contrast is its own switch too. When it was combined with the theme, it couldn't mix freely with every style.

Source: High Contrast Is Separate (2026-10-09).

## 7. Docs page, preview
`07-docs-page.png` (still)

> Preview, the design is not final. I want the docs page to answer questions by trying things: change the variant, size, state, style or density and see the button update, before reading any guidelines.

Source: the docs page design in Figma. Please check this one, the reason is my reading of the layout.

## 8. Closing
`08-closing.png` (still)

> AI agents do a lot of the building. I set the rules, confirm each Figma step and review the result. An agent can only mark work "Agent Done". Moving it to Done is my call.

Source: AGENTS.md, Goal.
