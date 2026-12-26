# Figma decisions

File structure, variables, components and documentation pages in [Spartan DS](https://www.figma.com/design/PhcMPmdpkpgxH3N83SvpBY/Spartan-DS). Format: [README](README.md).

## FIG-016: Button group has a Soft variant and a Split layout

- **Date:** 2026-12-23
- **Status:** Proposed
- **Links:** SDS-137, Figma `Button Group` (44:52) and `Button Group Item` (914:30443), [HeroUI reference](https://www.figma.com/design/Mc0BXUadg7U9pp8jH81pZj/HeroUI-Figma-Kit-V3--Community-?node-id=17672-70263)

**Decision.** Both components have `Variant` = Outline or Soft. Soft is one grey filled shape with short dividers instead of borders. `Count=Split` pairs a main action with a square arrow item, in both variants. The arrow is a normal item, so it has its own hover, pressed, focus and disabled states. Soft uses new tokens: `color/soft/*` (default, hover, active, border, divider) and `style/button/soft/*`. Its border is transparent except in high contrast.

**Why.** Iroshan asked for the HeroUI button group look, with separate hover and focus on the arrow. No existing neutral token worked as a resting fill; `color/control/*` is the blue selection color.

**Consequences.** Set the same Variant on the group and its items. Turn `Show divider` off on an item when the item before it is hovered, pressed or focused. In Soft, the focus ring stops at the shared edge so the next item cannot cover it. The divider is a 16 px stroke in a fixed frame, because a token-bound width moved it out of place in high contrast. The 15 tokens exist only in Figma until they are added to `tokens/source.json`, and there is no code component yet.

## FIG-015: Selected backgrounds are a light primary tint

- **Date:** 2026-12-23
- **Status:** Proposed
- **Links:** Figma `Toggle` (1203:7856) and `Select Item`, State=Selected (1197:6212)

**Decision.** Selected surfaces use `color/surface/selected`, the light tint of Primary, instead of neutral grey. It applies to the On states of Toggle and to the Selected option in Select. The selected option's text and check use `color/primary/text`. On Toggle, Ghost On has no visible border and Outline On has a `color/primary/default` border in every enabled state.

**Why.** Iroshan decided it in a Figma comment on Toggle, which said Select might be affected too. Table and Pagination already use this token for selection.

**Consequences.** Toggles that are On and selected options follow the hue. Disabled On stays neutral. In Select, the highlighted option, including one that is also selected, keeps the solid Primary fill so the active row stands out. Code still differs: `toggle/pressed-background` is neutral and the selected option has no background. Toggle group, Listbox, Dropdown menu and Command menu still use neutral or no selected backgrounds in Figma.

## FIG-014: Button group shares one border between items and is horizontal only

- **Date:** 2026-12-23
- **Status:** Proposed
- **Links:** Figma `Button Group` (44:52) and `Button Group Item` (914:30443)

**Decision.** Button Group Item draws its border outside. The group has no border of its own: its slot gap and padding equal `style/button/border-width`, so neighboring borders sit on the same line. The group fill is `color/border/default`, which shows through the gap in Styles where the button border is transparent (Selene). Clip content is off. The Vertical orientation is removed from both components, with its examples.

**Why.** Iroshan asked in Figma comments for a permanent fix for the overlapping borders and to drop vertical. The group and each item both drew a border, so every edge was double width. The new setup holds for any item count, and in high contrast, where the border is 2 px.

**Consequences.** `Orientation` is gone from both components, which is a breaking change for the library. Corners now depend only on each item's Position (First, Middle, Last), because the group no longer clips them. Disabled items keep a border so the outline has no gap. The next item covers the right edge of a hovered or focused item. There is no code component yet. FIG-013 is on the file audit branch.

## FIG-013: Keep, rebuild or remove verdicts from the file audit

- **Date:** 2026-12-09
- **Status:** Proposed
- **Links:** SDS-113, [audit document](https://linear.app/wearehaux/document/sds-113-spartan-ds-figma-audit-2026-12-09-6dce6e45f68d)

**Decision.** Proposed, item by item, in the SDS-113 audit document. The headline verdicts:

- **Keep** all 7 variable collections and their modes, and extend them from `tokens/source.json` (948 code-only tokens, 31 changed). Live Figma still matches the October export exactly.
- **Keep** the 🟢 pages (Button, Icon Button, Link action, Avatar, Keyboard shortcut) untouched until Iroshan authorises edits. Their gaps (clip content, missing states, API differences) are recorded, not fixed.
- **Rebuild** components whose Figma API differs from the Lit contract: Badge, Card, Button Group, Table / Composed, Banner, Empty, Progress, Spinner, Loading, Skeleton, Slider, Radio Group, Pagination, Tabs, Popover, Tooltip, Attachment. Rebuild the unbound text styles on the `type/*` scale and the 4 literal-color shadow effect styles.
- **Remove**, after a consumer count: the 117 `tailwind/*` text styles, the 7 hidden Large-tier variables, duplicates (Alert, Toast, Field Message, Badge appearance sets), legacy sets (Table, Chart, Date picker, File Upload `[1.0]`), Progressive Blur, Scroll Shadow, Typography specimens, and recovery, review, stray and detached frames.
- **Move out** of the library file: Reference Screens captures, the Attio study and the Forms reference originals.
- **Hold** Figma-only components with no Lit twin (Sidebar, Navigation Menu, Page Header, Input OTP, Input Group, Listbox, Filter, System Banner) until Iroshan decides whether Figma may lead.
- Before any documentation page is rebuilt, move component masters out of their `<Name> / Documentation` frames, and relink instances of the orphaned mains `21:2` (legacy Button) and `398:354` (`_Documentation / Preview`).

**Why.** The audit found the variable layer sound but frozen, about 60 sets that break FIG-003, masters nested in hand-built doc frames, unbound legacy styles, about 18,000 nodes of reference material in the library, and many components that disagree with code. Restarting from foundations (FIG-001) needs a clean, agreed inventory.

**Consequences.** Iroshan confirms or changes each verdict and answers the open questions in the audit document. Accepted verdicts then become Accepted here, one cleanup or rebuild issue at a time. No Figma write happens until then.

## FIG-012: Central Icons always use the flattened layer

- **Date:** 2026-12-23
- **Status:** Accepted
- **Links:** [.doc/figma.md](../.doc/figma.md#icons)

**Decision.** Every Central Icons instance uses the published `Central Icons + Haux` library with Layers set to `Flat`, never `Original`. This adds to the existing Outlined, Radius 2, Stroke 1.5 rule.

**Why.** Iroshan asked for the flattened style everywhere. A flat icon is one filled shape, so it scales as a whole and takes its color from one fill.

**Consequences.** All icon instances in Spartan DS moved from an old local copy (live strokes, no Layers property) to the library on 2026-12-23, keeping icon and color token. Line weight now scales with size: a 16 px icon draws at about 1 px instead of 1.5 px. The suggested icons on Toggle, Input and Link still point to old icons that no longer exist and need choosing again. FIG-004 to FIG-011 are on the missing-components branch.

## FIG-011: Nineteen missing components are built in Figma as one batch

- **Date:** 2026-12-22
- **Status:** Proposed
- **Links:** [FIG-009](#fig-009-figma-leads-for-components-with-no-code-yet-some-are-parked-or-dropped), [FIG-006](#fig-006-each-component-lives-only-on-its-docs-page), [research](../doc/missing-components-research.md), SDS-181 to SDS-199

**Decision.** At Iroshan's request, nineteen components from the missing components research get masters and a component page, with Figma leading as in FIG-009: Toggle group, Collapsible, Item, Multi-select (with Tag input), Context menu, Rich text editor, Mentions, Toolbar, Number field, Password field, Checkbox group, Listbox, Message, Code block, Search, Date time picker (with Time selector list), Delta, Sparkline and Segmented bar. The request said "Bar"; it was read as Segmented bar, because Charts stay parked.

**Why.** Designers need these now, and the research ranks them as gaps. One batch keeps the pages and shared parts consistent. Like FIG-005, it is an exception to the one-step-at-a-time rule in FIG-002.

**Consequences.** Every page is `Draft` and says there is no code component yet. No existing master was edited and no variable was added. Fourteen Central Icons were added inside the Components sections that need them, because the icon page was removed; they need a permanent home.

Open questions for Iroshan:

1. Multi-select or the Multiple mode of Combobox: keep both, or merge under FIG-006?
2. Listbox Option or Select Item: FIG-006 removed an older Listbox page because Select Item did that job. The new Listbox is an always-visible list. Keep it, or merge the two items?
3. Input still has the types Number and Password. Remove them now that Number field and Password field exist?
4. Is Segmented bar the right reading of "Bar"?

## FIG-010: Checkbox has a 16 px Small size for tables

- **Date:** 2026-12-22
- **Status:** Accepted
- **Links:** [FIG-009](#fig-009-figma-leads-for-components-with-no-code-yet-some-are-parked-or-dropped)

**Decision.** Iroshan found the 20 px checkbox too big in tables. Checkbox (35:75) gets a `Size` property: Default keeps the 20 px box, Small is a 16 px box with a 12 px mark, bound to a new Figma variable `selection/box/small` = 16 in 05 Component. The Table Cell and Table Head checkboxes, and so every Data table, use Size=Small. Everything else keeps Default.

**Why.** At 20 px the selection column dominates dense table rows. A 16 px box matches the table's 16 px icons.

**Consequences.** This is a mismatch with code: `sp-checkbox` has one 20 px size and `tokens/source.json` has no `selection/box/small`. The code side needs a Code components issue to add the token and a small size (keeping the 44 px target) before the Figma variable is synced. Until then the Figma variable has no code identity.

## FIG-009: Figma leads for components with no code yet; some are parked or dropped

- **Date:** 2026-12-22
- **Status:** Accepted
- **Links:** [FIG-005](#fig-005-component-documentation-is-built-by-skills-and-the-common-components-ran-as-one-batch), [FIG-006](#fig-006-each-component-lives-only-on-its-docs-page)

**Decision.** Iroshan asked for component pages for library components that have no Lit component yet, so Figma leads for them and the code follows: Table (cells modelled on Attio's tables), Empty, Banner, Chip (the old Tag, the clickable sibling of Badge used for filters and selected values), Loading, Close button, Link (the old Link action, since the library has no other link) and Input OTP, plus Input group. Their 🟢 and 🟣 masters may be redesigned and completed, keeping node ids. Parked for later: Charts (need a better design), Headers, Navigation and Sidebar. Dropped as components: Surface, Progressive Blur, Scroll Shadow and Filter; their pages were deleted, as was `Form controls` after Option Label moved to the Field page.

**Why.** Figma is ahead of the code for these, and designers need them now. The dropped items are effects or patterns, not components.

**Consequences.** Each page says the code component does not exist yet. When the Lit component is built, the page is checked against it and mismatches follow the code, as for every other component. A separate research note, `doc/missing-components-research.md`, lists what Attio, Base UI and shadcn have that Spartan lacks.

## FIG-008: Component documentation pages are named after the component

- **Date:** 2026-12-22
- **Status:** Accepted
- **Links:** [FIG-004](#fig-004-documentation-pages-are-assembled-from-a-shared-template), [create-component-docs](../.claude/skills/create-component-docs/SKILL.md)

**Decision.** A component's documentation page is named after the component alone, for example `Button`, not `Docs / Button`. Pages that are not about one component keep the prefix: `Docs / Index`, `Docs / Template parts` and `Docs / Tokens: Color`.

**Why.** Iroshan asked for it: the component pages are the library now, so the prefix adds nothing to the page list.

**Consequences.** On 2026-12-22 the 25 component pages that existed were renamed with their ids kept. The `create-component-docs` skill and its Button example now create pages without the prefix. Earlier decisions and Linear comments that say `Docs / <Component>` refer to the same pages.

## FIG-007: The remaining code components get Docs pages as a second batch

- **Date:** 2026-12-22
- **Status:** Accepted
- **Links:** [FIG-005](#fig-005-component-documentation-is-built-by-skills-and-the-common-components-ran-as-one-batch), [FIG-006](#fig-006-each-component-lives-only-on-its-docs-page)

**Decision.** At Iroshan's request, every Lit component on `dev` without a Docs page is documented in Figma with the FIG-005 skills, as parallel agents with one page each. Accordion, Avatar (with Avatar group), Badge, Breadcrumb, Card, Icon button, Kbd and Separator run first; Calendar, Date picker, Combobox, Drawer, Field, Form layout, Hover card, Meter, Progress, Pagination, Segmented control, Skeleton, Spinner, Stepper and Toast follow. This is Figma work only; no code changes. Like FIG-005, it is an exception to FIG-002.

**Why.** The page template and skills are settled, so the rest is repetition, and Figma should cover the whole code contract.

**Consequences.** Masters move onto their Docs pages under FIG-006, with ids kept; masters on 🟢 and 🟣 pages move but are not edited, and their mismatches with code are findings on each Linear issue. A component with no Figma master gets one built from the code. Each page is `Draft` until Iroshan reviews it. Index cards are added afterwards in one pass. On 2026-12-22 all 21 pages were built (SDS-151 to SDS-171), and at Iroshan's request the 15 library pages they emptied were deleted, with `Alert / Sectioned`, `Toast / Sectioned` and the unused Date picker parts.

## FIG-006: Each component lives only on its Docs page

- **Date:** 2026-12-21
- **Status:** Accepted
- **Links:** [.claude/skills/create-component-docs](../.claude/skills/create-component-docs/SKILL.md)

**Decision.** A component's masters live in a `<Component> / Components` Section on its documentation page, to the right of the Ready-made frame. The older per-component library pages for documented components are removed. Components that do the same job under different names are merged: one component and one page per job.

**Why.** Two copies of a component (Button on a library page and on its Docs page, Field Message and Support Text, Listbox Item and Select Item) let designers pick the wrong one, and fixes landed on only one copy.

**Consequences.** On 2026-12-21 the 17 documented components' masters were moved onto their Docs pages with their ids kept, so every instance stays linked. Then these were removed: the old `Documentation` page, the unused `Listbox` page (Select Item and Dropdown Menu Item do that job), the unused `Description and error message` page (Support Text on Form controls does that job), and the unused `File Upload [1.0]` legacy sets. Shared building blocks used by Docs pages (Form controls, Icon Button, Close Button) stay on their pages until they get their own Docs page. Attachment and File upload were merged under the code's name: `Docs / Attachment` became `Docs / File upload`, the File upload masters moved into its Components section with ids kept, and the old `File upload` page was deleted (SDS-141). A version checkpoint was saved in Figma before each deletion.

## FIG-005: Component documentation is built by skills, and the common components ran as one batch

- **Date:** 2026-12-09
- **Status:** Proposed
- **Links:** SDS-123, SDS-124 to SDS-132, [.claude/skills/create-component-docs](../.claude/skills/create-component-docs/SKILL.md)

**Decision.** A component documentation page is built with the skill `create-component-docs` and its four sub-skills: `create-component-scene` (hero), `create-component-anatomy`, `create-component-examples` and `create-component-ready-made`. The skills hold the FIG-004 layout as steps and rules; when the layout changes, the skills change in the same session. At Iroshan's request the common components (Checkbox, Radio, Input, Textarea, Switch, Toggle, Button Group, Select, Native Select, Slider, Tabs, Tooltip, Popover, Dialog, Dropdown Menu, Attachment) ran as one batch of agents, each on its own page. This is a one-time exception to FIG-002, which stays the default.

**Why.** The Button pilot fixed the structure, so the remaining pages are repetition. Writing the process down once keeps sixteen pages consistent and lets a later layout change be applied the same way everywhere.

**Consequences.** Components on unmarked library pages were finished in place to match the code, and improved where the code was weak. Components on 🟢 and 🟣 pages were documented as they are; their mismatches with code are findings on the Linear issue, not edits. Shared findings need a foundations step: the focus ring follows `02 Primary` in Figma but not in code, Figma has no variables for the System and Selection roles, and `density/space/*` has the same values in Relaxed and Compact. Native Select and Button Group have no code component yet. Every page is `Draft` until Iroshan reviews it.

## FIG-004: Documentation pages are assembled from a shared template

- **Date:** 2026-12-09
- **Status:** Proposed
- **Links:** SDS-123, SDS-122, SDS-119

**Decision.** Every documentation page in Spartan DS is a 1280 px frame assembled from the components on the page `Docs / Template parts`: Page header, Hero, Section, Preview, Example, Guideline, Token header, Token row, Index card and Footer. A component page has three frames side by side. The documentation frame follows this order: header, in-context hero, a full-width annotated anatomy (drawn callouts plus native Figma annotations on the instance), sizes and density, properties, states, variants, modes, usage with do and don't, accessibility, footer. It has no tokens section. Examples in context (Light and Dark twins) and ready-made groups are separate frames to its right. Surfaces are layered: page background, raised section cards with the Elevation/Surface style, muted preview wells inside them. The page header is a raised card with the Spartan logo, the helmet as a watermark, a ruler strip and a Status, Source and Updated strip. The index is a grid of numbered cards with a status chip and stylized previews drawn from tokens. A token page is a tree table: one group row per role family, one child row per variable, with swatches bound to the variable and the alias name per mode.

**Why.** SDS-123 picks one strength from each reference collected in SDS-122: the Nuxt UI index, the HeroUI page structure, Align UI examples in context, Atlassian ready-made groups, the shadcn PRO in-context hero and the Untitled UI variable table. Shared parts keep later pages consistent and cheap to build.

**Consequences.** The pilot pages are `Docs / Index`, `Docs / Button` and `Docs / Tokens: Color`. Page layout spacing in the template is numeric, not bound to variables. The earlier `Index` and `Documentation` pages stay in the file until Iroshan accepts this template, then they can be removed. The documented component is always instanced, never detached or edited.

## FIG-003: Clip content is off by default

- **Date:** 2026-12-08
- **Status:** Accepted
- **Links:** SDS-112, [.doc/figma.md](../.doc/figma.md#section-padding-floating-controls-and-unclipped-effects)

**Decision.** Every frame, component, component set and wrapper built for the library has Clip content turned off. Clipping is allowed only on a dedicated inner viewport that has to crop or scroll content, never on the shell that carries a shadow or on an ancestor of one.

**Why.** Figma turns Clip content on by default, so agent-built components kept cropping their own shadows and focus rings. Fixing it afterwards cost more than setting it when the node is created.

**Consequences.** The `figma-builder`, `figma-foundations` and `figma-documenter` agents set `clipsContent = false` on every node they create. The `figma-reviewer` agent reads the property on each component and its ancestors and fails any node that clips without a reason.

## FIG-002: Figma work is designer-led, step by step, with agent help

- **Date:** 2026-12-07
- **Status:** Accepted
- **Links:** SDS-112, [.doc/figma-workflow.md](../.doc/figma-workflow.md)

**Decision.** Iroshan does the Figma work with AI help. The `figma-*` agents inspect, propose and carry out one bounded step at a time, and Iroshan confirms before each write and after each step. No step runs as an unattended batch.

**Why.** Earlier automated batches produced components without a coherent file structure, styling or documentation, and rework cost more than it saved.

**Consequences.** Each step ends with a screenshot and a summary for review. Agents never mark a page 🟣 or close an issue without that review.

## FIG-001: Restart from foundations before components

- **Date:** 2026-12-07
- **Status:** Accepted
- **Links:** [Figma components project](https://linear.app/wearehaux/project/figma-components-3a1bb9c90d02)

**Decision.** Rebuild the Figma library in this order: audit the current file, define the file structure, lay down foundations (variables and modes for Style, color scheme, high contrast, density and hue; text and effect styles), build a documentation template, then bring components across from code, starting with a Button pilot.

**Why.** Many components already exist in code (`packages/components`) and some in Figma, but the Figma file has no consistent structure, styling or documentation. Components built on unstable foundations had to be redone.

**Consequences.** The earlier "components only, no documentation pages" rule is replaced: every component now gets a documentation page from the template. Code remains the source for component behavior and the token contract; Figma represents it.
