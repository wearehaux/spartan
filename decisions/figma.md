# Figma decisions

File structure, variables, components and documentation pages in [Spartan DS](https://www.figma.com/design/PhcMPmdpkpgxH3N83SvpBY/Spartan-DS). Format: [README](README.md).

## FIG-004: Keep, rebuild or remove verdicts from the file audit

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
