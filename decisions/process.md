# Process decisions

Workflow, Linear structure, agents and releases. Format: [README](README.md).

## PRO-011: Releases publish from `main`, and `dev` merges into it with a merge commit

- **Date:** 2026-12-26
- **Status:** Proposed
- **Links:** [SDS-226](https://linear.app/wearehaux/issue/SDS-226), [PRO-010](#pro-010-split-into-a-design-system-repo-and-a-docs-repo), [RELEASING.md](../RELEASING.md)

**Decision.** Changesets collects changes on `dev` and keeps a **Version packages** pull request open. A push to `main` publishes to npm from GitHub Actions with trusted publishing, so no npm token exists. A release pull request from `dev` into `main` uses a merge commit instead of a rebase. The `main` ruleset allows merge commits and no longer requires linear history or an up to date branch. It still requires a pull request and `validate`, and only `dev` may merge.

**Why.** GitHub rewrites every commit when it rebases, so after one release `dev` counts as behind `main` and the next release is blocked. `dev` cannot merge `main` back because it only accepts linear history. A merge commit records what was released and keeps both branches connected.

**Consequences.** `main` shows one merge commit for each release. The branches had already separated before the first release and need joining once. The workflow file name and the `npm` environment are part of the npm setup and cannot be renamed alone.

## PRO-010: Split into a design system repo and a docs repo

- **Date:** 2026-12-25
- **Status:** Accepted
- **Links:** [SDS-222](https://linear.app/wearehaux/issue/SDS-222), [SDS-207](https://linear.app/wearehaux/issue/SDS-207), [SDS-220](https://linear.app/wearehaux/issue/SDS-220)

**Decision.** Spartan becomes two independent GitHub repositories inside a plain local folder that is not a repository. `spartan-design-system` is this repository renamed, with its history and pull requests, and holds tokens, components, Storybook, the Figma plugin, tests and decisions. `spartan-docs` is new and holds the docs site. Tokens and components are two npm packages with separate versions and changelogs, public for now under Iroshan's personal npm account, released with Changesets. The docs install the published packages.

**Why.** A component change can be built, reviewed and released on its own, and the docs upgrade when Iroshan chooses. Tokens and components stay in one repository because they change together.

**Consequences.** Neither repository may import files from the other or from the parent folder. Changesets here is a new setup for the Lit packages, not a return of the deleted React-era files. Research, reports, evidence and portfolio shots move to the parent folder. This answers the public or private question in SDS-207 and brings the tokens and components part of SDS-220 forward; framework wrappers stay undecided there. A component change and its docs page become two pull requests, with a release between them. Package names, the license and the release merge method are still open and get their own entries.

## PRO-009: Semantic versions and a changelog for the Figma library

- **Date:** 2026-12-23
- **Status:** Accepted
- **Links:** [figma/CHANGELOG.md](../figma/CHANGELOG.md), skill `.claude/skills/figma-release/`

**Decision.** The Figma library gets semantic versions. Each release has an entry in `figma/CHANGELOG.md`, a named version in Figma's version history with the same notes, and the version at the end of the file name (for example `Spartan DS v0.2.0`). When Iroshan asks for a publish note or a new version, the `figma-release` skill snapshots the library, compares it with the last snapshot in `figma/snapshot/`, suggests the version and drafts the notes. Removing or renaming a component, property, variant option, variable, collection, mode or style is breaking; adding one is minor; visual, value and documentation changes are patches. While the version is `0.x`, breaking changes bump the minor.

**Why.** Figma's own version history shows when the file changed but not what changed for people using the library. A snapshot compared field by field gives exact notes, and semantic versions tell users when an update can break their designs.

**Consequences.** Figma has no API to publish a library, so Iroshan still clicks Publish and pastes the description the skill writes. Saving the version and renaming the file are Figma writes and wait for Iroshan's confirmation (FIG-002). The Figma version is separate from the `@spartan/components` package version. The root `CHANGELOG.md` gets one `[Figma]` line per release pointing to `figma/CHANGELOG.md`.

## PRO-008: Figma Console MCP first, official Figma MCP as fallback

- **Date:** 2026-12-23
- **Status:** Accepted
- **Links:** vault note `Figma/Start Using Figma Console MCP - Spartan`, [Figma Console MCP](https://github.com/southleft/figma-console-mcp)

**Decision.** For Figma work, agents use Figma Console MCP (`figma-console`, local mode) first. Check the connection with `figma_get_status` (`probe: true`) before a step. Use the official Figma MCP only when the Desktop Bridge is not connected, or for jobs only it does: `get_design_context` (design to code), `create_new_file`, Code Connect mapping and FigJam diagrams.

**Why.** Console MCP has design-system tools the official MCP lacks: batch variables and modes, token import and export, token binding, design and library parity checks, adherence and accessibility audits, component docs and version history. With the official MCP, the same jobs need hand-written Plugin API scripts through `use_figma`.

**Consequences.** Console MCP needs Figma Desktop open with the Desktop Bridge plugin running. When it is not, agents fall back to the official MCP and the Southleft skills in `.claude/skills/`, which do similar jobs through `use_figma`. All Figma rules still apply on either server: FIG-002 (one confirmed step at a time), FIG-003 (clip content off), and read-only agents never call a write tool (`figma_execute`, `figma_call`, `use_figma` writes).
## PRO-007: Passing checks replace human review for code; Agent Done retired

- **Date:** 2026-12-23
- **Status:** Accepted
- **Links:** vault note `Research/AI DS Course Review - Spartan`, [SDS-203](https://linear.app/wearehaux/issue/SDS-203), [SDS-204](https://linear.app/wearehaux/issue/SDS-204)

**Decision.** For code, docs, token and infrastructure work, the automated checks are the review. An agent opens a pull request into `dev`. When the required `validate` check passes, the agent squash merges it, posts the evidence on the Linear issue and sets the issue to **Done**. Iroshan does not review each change. The **Agent Done** status is no longer used for this work. If a check fails, the agent fixes it; if it cannot, the issue stays In Progress with a comment naming the blocker. Agents never skip, disable or weaken a check to get a merge.

**Why.** Spartan is a learning project and Iroshan will not review most changes, so Agent Done became a queue nobody clears. Putting the quality bar in tests and CI makes it explicit, repeatable and the same for every agent.

**Consequences.** The checks must carry the bar: `validate` must be a required check on `dev` (SDS-203) and run `test:stories` and axe scans (SDS-204). Until SDS-203 lands, agents run `pnpm test`, `pnpm typecheck`, `pnpm test:e2e` and `pnpm test:stories` locally and merge only when `validate` is green. When a problem gets through, the fix includes a new test or check that would have caught it. Checks do not judge whether a component looks like its Figma design, so that stays Iroshan's one review per component: the agent runs the design-code parity check (PRO-006) and posts its report with side-by-side Figma and Storybook screenshots on the component's Figma components issue, which stops at Agent Done until Iroshan confirms the match. A component is complete when both issues are Done. Other Figma work is also out of scope: FIG-002 and the 🟣 rule still apply. Releases from `dev` to `main` are unchanged. Replaces the Agent Done consequence of PRO-002 for non-Figma work.

## PRO-006: Figma or code can lead a component; both must match

- **Date:** 2026-12-22
- **Status:** Accepted
- **Links:** vault note `Either Side Can Lead - Spartan Decision`, [Figma Console MCP](https://github.com/southleft/figma-console-mcp)

**Decision.** A component can start in Figma or in code. It may be designed in Figma, built in Lit, then refined in Figma again, or the other way round. The order does not matter. A change is finished only when Figma and code match, checked with a design-code parity check (Figma Console MCP `figma_check_design_parity`, or the `check-design-parity-figma` skill).

**Why.** The fixed code-first order made the Figma library lag, and some design work is faster in Figma. Figma Console MCP (local mode, works on the Professional plan through its Desktop Bridge plugin) makes two-way token sync and parity checks cheap, so a fixed order is no longer needed to stay consistent.

**Consequences.** Replaces the code-first order and the rule that Figma only represents the code contract (FIG-001's last sentence, CODE-001's consequence). TOK-001 still holds: a token can be changed on either side, but every change ends in `tokens/source.json` through a reviewed change; Figma token edits are exported and merged by review, never applied automatically. FIG-002 still holds: Figma writes go one confirmed step at a time.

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
