# Changelog

What changed in the Spartan Design System, newest first. Tag each entry with its area: `[Figma]`, `[Tokens]`, `[Code]`, `[Docs]` or `[Process]`. Link the decision ID, issue or pull request when there is one. Decisions and their reasons live in [decisions/](decisions/README.md).

## 2026-12-29

- [Docs] The old copy of the docs site is removed from this repository: the Next.js app, its content and examples, and the Cloudflare build and deploy commands. The site lives in [spartan-docs](https://github.com/iroshandezilva/spartan-docs). The frozen project snapshots in `content/archive` were not moved and remain in Git history. (PRO-010, [SDS-227](https://linear.app/wearehaux/issue/SDS-227))

## 2026-12-27

- [Code] The icons inside every component and template are now Phosphor (MIT) instead of Lucide and hand-drawn shapes. Icon boxes, layout and behavior did not change. Figma keeps its library. (CODE-007, [SDS-233](https://linear.app/wearehaux/issue/SDS-233))
- [Code] Storybook's Icons panel and all stories use Phosphor icons (MIT) instead of the licensed Central Icons set. The licensed package and its key are gone, and public Storybook builds now include the icons. The glyphs inside the components did not change. (CODE-006, [SDS-232](https://linear.app/wearehaux/issue/SDS-232))

## 2026-12-26

- [Process] GitHub will publish both packages to npm, with a changelog, tag and GitHub Release for each. Contributing and release guides are added. (PRO-011, [SDS-226](https://linear.app/wearehaux/issue/SDS-226))
- [Docs] The docs home is rebuilt after the Figma design: a hero with a Brand color picker that changes the whole site, one form in four styles, a short history, links to each part and the current status. Component, token and version counts come from the code. ([SDS-231](https://linear.app/wearehaux/issue/SDS-231))
- [Docs] The docs site has a new shell after the Figma design: a sidebar, a content panel, a page header and a Settings menu. The Button page is the template for component pages, with Examples, Code, Guidelines and Changelog tabs and a live playground. The other pages keep their content for now. (DOC-002, awaiting confirmation, [SDS-230](https://linear.app/wearehaux/issue/SDS-230))
- [Code] First npm release: `@iroshandezilva/spartan-components@0.1.0` and `@iroshandezilva/spartan-tokens@0.1.0`. The docs now show `npm install`. (CODE-005, [SDS-226](https://linear.app/wearehaux/issue/SDS-226))
- [Code] The packages are now `@iroshandezilva/spartan-components` and `@iroshandezilva/spartan-tokens`, licensed under MIT, with a README each. Both are at `0.1.0` and no longer marked private. (CODE-005, [SDS-226](https://linear.app/wearehaux/issue/SDS-226))

## 2026-12-25

- [Docs] The docs site is now static files on Cloudflare: https://spartan-docs.iroshandezilva.workers.dev. Storybook no longer has its own site; the docs serve a copy at `/storybook`. The Vercel sites stay online until they are retired. (DOC-003, [SDS-229](https://linear.app/wearehaux/issue/SDS-229))
- [Code] The icons inside Checkbox, Select, Combobox and Dropdown menu are now Lucide at a 1.5 stroke instead of licensed Central Icons. `@spartan/components` no longer lists the licensed package and ships third-party notices, and both packages have npm metadata. Figma still uses the Central glyphs. (CODE-004, [SDS-225](https://linear.app/wearehaux/issue/SDS-225))
- [Code] Tokens, their CSS and the theme API are now their own package, `@spartan/tokens`, and `@spartan/components` depends on it. Values and exports did not change. Nothing is published yet. (CODE-003, awaiting confirmation, [SDS-225](https://linear.app/wearehaux/issue/SDS-225))
- [Docs] Public Storybook builds on Vercel always leave out the licensed Central Icons set and fail if it is present. ([SDS-223](https://linear.app/wearehaux/issue/SDS-223))
- [Process] Spartan will split into a design system repository, which publishes tokens and components to npm, and a docs repository that installs them. Nothing has moved yet. (PRO-010, [SDS-222](https://linear.app/wearehaux/issue/SDS-222))

## 2026-12-23

- [Figma] `color/control/*` now aliases `color/primary/*`, so selected controls follow the hue; calendar range day text uses `color/primary/text`. (TOK-005)
- [Tokens] Selected controls and selection text follow the Primary hue instead of System blue; the focus ring stays System. (TOK-005)
- [Figma] Button group has a Soft variant with short dividers and a Split layout with an arrow that has its own states. Adds 15 soft tokens in Figma only. (FIG-016)
- [Figma] Toggle On states and the selected Select option use the light primary tint `color/surface/selected`. Code does not match yet. (FIG-015)
- [Figma] Toggle Ghost On has no border and Outline On has a primary border. (FIG-015)
- [Figma] Button group items share one border instead of doubling it, and the Vertical orientation is removed. (FIG-014)
- [Figma] All Central Icons in Spartan DS now use the library's flattened version (Layers `Flat`), and the icon rule requires it. Small icons draw slightly thinner. (FIG-012)
- [Tokens] Figma code syntax now matches the generated `--sp-*` names on all 547 linked variables; 460 were wrong or empty. Values did not change. (TOK-004)
- [Process] Removed the `spartan-linear` skill. It described the retired `Dev:` and `Figma:` labels; the Linear rules are in `AGENTS.md`.
- [Figma] The Figma library gets semantic versions and its own changelog in `figma/CHANGELOG.md`; the `figma-release` skill drafts the version and publish notes. (PRO-009)
- [Process] Figma agents use Figma Console MCP first and the official Figma MCP as the fallback; the `figma-*` agents get Console MCP tools. (PRO-008)
- [Process] Passing checks replace human review for code, docs, token and infrastructure work: agents merge into `dev` when `validate` passes and set the issue to Done. Iroshan's one review per component is the Figma match, on its Figma components issue; Agent Done remains for Figma issues only. (PRO-007)

## 2026-12-22

- [Figma] Built 19 Figma-first components and their Draft pages from the missing components research: Toggle group, Collapsible, Item, Multi-select and Tag input, Context menu, Rich text editor, Mentions, Toolbar, Number field, Password field, Checkbox group, Listbox, Message, Code block, Search, Date time picker and Time selector list, Delta, Sparkline and Segmented bar (SDS-181 to SDS-199). `Docs / Index` lists 69 component pages. (FIG-011, Proposed)
- [Figma] `Docs / Index` lists 50 component pages: added Draft cards for Data table and Command menu, and gave every card the same 368 x 270 size. Iroshan removed the old foundation pages (Color, Typography, Spacing and Radius, Elevation, Density and Contrast, Assets and icon sets, Typography specimens, Blocks and compositions) and the category dividers. (FIG-009)
- [Figma] Checkbox has a 16 px Small size, used by Table and Data table; new Figma variable `selection/box/small`. Code does not have it yet. (FIG-010)
- [Figma] Built Command menu (SDS-179) and Data table (SDS-180) pages, Figma-first on top of Table. (FIG-009)
- [Figma] Built the Figma-first pages Table, Close button, Input group, Chip, Loading, Empty, Input OTP, Banner and Link (SDS-172 to SDS-178, SDS-143, SDS-144). Existing masters were redesigned with ids kept; Link Action is renamed Link. `Docs / Index` now lists 48 component pages, the new ones as Draft. (FIG-009)
- [Figma] Deleted the legacy `Banner 🟣` and `Loading 🟣` pages; they held only old documentation and reference frames, no masters. (FIG-009)
- [Figma] Deleted the Surface, Progressive Blur, Scroll Shadow, Filter and Form controls pages; Option Label moved to the Field page with its id kept. (FIG-009)
- [Figma] Every Lit component on `dev` now has a component page: 21 new pages for 24 components, built by the documentation skills (SDS-151 to SDS-171). Masters moved onto their pages with ids kept; Avatar group, Meter, Segmented control, Hover card, Combobox, Field Counter, Form section and Form layout were built new. All pages are Draft. (FIG-007)
- [Figma] Component pages are named after the component, without the `Docs /` prefix. (FIG-008)
- [Figma] Removed the 15 old library pages left empty by the move, the unused duplicates `Alert / Sectioned` and `Toast / Sectioned`, and the Date picker parts it no longer uses (Date Field, Date Range Value, Date Value, Date Segment). A version checkpoint was saved first. (FIG-006)
- [Figma] `Docs / Index` lists the component pages in page order, each with a live preview and its status (Button Ready, the rest Draft). (FIG-004)
- [Process] Figma or code can lead a component; both must match, checked with a design-code parity check. Replaces the code-first order. (PRO-006)
- [Process] Southleft Skills for Figma (18 skills) added to `.claude/skills/`.
- [Figma] `.mcp.json` adds Figma Console MCP in local mode; the token comes from `FIGMA_ACCESS_TOKEN` in your environment.

## 2026-12-21

- [Process] Project documentation moved from Linear documents to the Obsidian vault folder `02 Projects/Spartan`; Linear holds tasks only. (PRO-005)
- [Code] `sp-empty` and `sp-empty-media`: empty state with media, title, description and content slots after shadcn Empty, a `bordered` dashed outline and Density sizing, with stories, story tests and e2e checks. ([SDS-145](https://linear.app/wearehaux/issue/SDS-145), CODE-002, proposed)
- [Tokens] 19 additive `empty/*` Component tokens (1495 to 1514), aliases of Density, Semantic and type roles. (TOK-003, proposed)
- [Docs] Empty component page with live previews. ([SDS-145](https://linear.app/wearehaux/issue/SDS-145))

## 2026-12-08

- [Figma] Clip content is off by default on library frames, components and wrappers, so shadows and focus rings are never cropped. The Figma agents set it on every node they create and the reviewer checks it. (FIG-003)

## 2026-12-07

- [Process] Linear restructured: the Spartan Design System initiative with Figma components, Code components and Docs site as primary projects, plus Token pipeline and Figma token sync plugin. Old open issues canceled. (PRO-001)
- [Process] Figma and Code work tracked as separate related issues; `Dev:` and `Figma:` track labels retired. (PRO-002)
- [Process] Local task tracker, task API and `doc/task-order.html` rule removed; `/docs/project/tasks` redirects to the Linear initiative. (PRO-003)
- [Process] Decision log (`decisions/`) and this changelog added. (PRO-004)
- [Figma] Figma-first restart: audit, file structure, foundations, documentation template, then components. Figma agents and `.doc/figma-workflow.md` added. (FIG-001, FIG-002)
