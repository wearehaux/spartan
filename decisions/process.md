# Process decisions

Workflow, Linear structure, agents and releases. Format: [README](README.md).

## PRO-005: Project documentation moves to the Obsidian vault

- **Date:** 2026-12-21
- **Status:** Accepted
- **Links:** vault folder `~/Documents/brainer/02 Projects/Spartan/`

**Decision.** Project documentation (overview, goal, status, history, plain-language Dev and Figma guides, research and the session log) lives in the Obsidian vault folder `02 Projects/Spartan`, starting at `Spartan.md`. Linear holds tasks only. Decisions and the changelog stay in Git (PRO-004).

**Why.** The Linear project documents were hard to read in order and had grown too long. Small notes in simple English, grouped in folders, are easier to read and keep current.

**Consequences.** The Linear project documents are frozen history and are not updated. The project home in Linear carries a banner pointing to the vault. DOC-001 still holds: the docs site is usage documentation only; its note that project documentation lives in Linear is replaced by this entry.

## PRO-004: Record decisions in Git by area, with a changelog

- **Date:** 2026-12-07
- **Status:** Accepted
- **Links:** SDS-112

**Decision.** Keep decisions as Markdown in `decisions/`, one file per area (Figma, tokens, code, docs, process), and a root `CHANGELOG.md` with dated entries tagged by area.

**Why.** Markdown reads well in GitHub, diffs cleanly, and agents can append to it without a schema. JSON was considered; it adds tooling without a consumer that needs structured data today. One file per area keeps Figma choices apart from token choices, as requested.

**Consequences.** Agents read the relevant area file before changing that area, and add an entry when a decision is made. The Linear "Decisions" and "Changelog" documents are historical; new entries go here.

## PRO-003: Remove the local task tracker and the task-order view

- **Date:** 2026-12-07
- **Status:** Accepted
- **Links:** SDS-112

**Decision.** Delete `data/tasks.json`, the task libraries and API, their test, and the `doc/task-order.html` rule. Linear is the only task tracker.

**Why.** The local board and the HTML work-order view duplicated Linear and drifted from it. Any future task view will be built separately and will read from Linear.

**Consequences.** The retired `/docs/project/tasks` route now redirects to the Spartan Design System initiative in Linear. Creating a Linear issue no longer requires editing a local file.

## PRO-002: Separate Figma and Code issues instead of track labels

- **Date:** 2026-12-07
- **Status:** Accepted
- **Links:** [Figma components](https://linear.app/wearehaux/project/figma-components-3a1bb9c90d02), [Code components](https://linear.app/wearehaux/project/code-components-3c640cc2d8f6)

**Decision.** A component gets one issue in **Figma components** and one in **Code components**, related to each other. The `Dev: ...` and `Figma: ...` label groups are no longer used.

**Why.** One issue with two track labels hid which side was blocked and made status hard to read. Separate issues have their own status, owner and evidence.

**Consequences.** A component is complete when both related issues are Done. Agent Done still means "agent finished, waiting for review", never Done.

## PRO-001: Restructure Linear around one initiative and three primary projects

- **Date:** 2026-12-07
- **Status:** Accepted
- **Links:** [Spartan Design System initiative](https://linear.app/wearehaux/initiative/spartan-design-system-b160f723f874)

**Decision.** The **Spartan Design System** initiative groups the work. Its primary projects are **Figma components**, **Code components** and **Docs site**. Supporting projects are **Token pipeline** and **Figma token sync plugin**. All open issues from before the restart were canceled; Done issues stay as history.

**Why.** The old single project mixed code, Figma, docs and infrastructure, and most open issues described a code-first plan that no longer applies.

**Consequences.** New work starts in the project it belongs to. The old "Component catalog / shadcn parity" project is canceled.
