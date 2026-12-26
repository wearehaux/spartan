# Project instructions

This repository is the Spartan Design System. Its Lit components, Storybook, token pipeline, and Figma plugin live at the repository root. Do not restore the deleted React workspace. Track work in the Spartan Design System initiative in Linear; issues from before the 2026-12-07 restart are history. Keep project documentation in the Obsidian vault.

## Source of truth

- Project documentation: the Obsidian vault folder `~/Documents/brainer/02 Projects/Spartan/`, starting at `Spartan.md` ([PRO-005](decisions/process.md)). It has root notes (goal, overview, status, how we work, history) and folders `Dev`, `Figma`, `Decisions`, `Log` and `Research`. Write small notes in simple English. Record replaced approaches in `History - Spartan.md` and status changes in `Status - Spartan.md`. The Linear project documents are frozen history; do not update them.
- Work tracking: the [Spartan Design System initiative](https://linear.app/wearehaux/initiative/spartan-design-system-b160f723f874). Primary projects: [Figma components](https://linear.app/wearehaux/project/figma-components-3a1bb9c90d02), [Code components](https://linear.app/wearehaux/project/code-components-3c640cc2d8f6) and Docs site. Supporting projects: Token pipeline and Figma token sync plugin. Linear is the only task tracker and holds tasks only; do not keep a local board or work-order file.
- Decisions: [decisions/](decisions/README.md), one Markdown file per area (Figma, tokens, code, docs, process). Read the area file before changing that area. Record each decision in the same work session that applies it, as `Proposed` until Iroshan confirms. Add a dated, area-tagged line to [CHANGELOG.md](CHANGELOG.md) for accepted changes.
- Agent-facing guides: [.doc/project.md](.doc/project.md), [.doc/figma.md](.doc/figma.md) and [.doc/figma-workflow.md](.doc/figma-workflow.md). The vault folders `Dev` and `Figma` explain the same rules in plain words. The Linear guide documents are frozen history.
- Passing checks are the review for code, docs, token and infrastructure work ([PRO-007](decisions/process.md)). When the pull request's required `validate` check passes, squash merge it into `dev`, add the evidence to the issue (what changed, the checks that ran, remaining gaps) and set it to **Done**. If a check fails and you cannot fix it, leave the issue In Progress with a comment naming the blocker. Never skip, disable or weaken a check to merge. When a problem slips through, add a test or check that would have caught it. Iroshan reviews only whether a component matches Figma: run the design-code parity check, post its report with side-by-side Figma and Storybook screenshots on the component's Figma components issue, and set that issue to **Agent Done**. Figma issues stop at Agent Done for Iroshan's review. Record evidence every time, including when only part of an issue is complete. Keep the issue current as the work moves, not only at the end: when you start, set it In Progress; after every commit, push, or pull request, add the PR link to the issue and post a comment (or edit your evidence comment) so it never says work is uncommitted or missing a PR when it is not. Before you reply that the work is finished, check the issue's status, PR link, and latest comment against the repository.
- A component has one issue in Figma components and one related issue in Code components. It is complete when both are Done. The old `Dev:` and `Figma:` labels are retired. Track documentation, plugin, research, and infrastructure as separate issues in their projects.

## Delivery

- Figma restarts from foundations ([FIG-001](decisions/figma.md)): audit and file structure, foundations (variables and modes for Style, color scheme, high contrast, density and hue; text and effect styles), a documentation template, then components, starting with a Button pilot. Iroshan leads the Figma work; agents carry out one confirmed step at a time ([FIG-002](decisions/figma.md)). Follow [.doc/figma-workflow.md](.doc/figma-workflow.md) and use the `figma-*` agents in `.claude/agents/`.
- Follow the implemented [theme and component token contract](tokens/THEME-CONTRACT.md). Primary retains its four hue modes through dedicated Brand primitive ramps; selected controls follow Primary while the System focus role stays brand-independent ([TOK-005](decisions/tokens.md)). Default Appearance inherits the family Style recipe, while local overrides respect semantic states and contrast. Preserve existing density typography/icons and approved Card padding. Use named family density roles and keep Component dependencies out of Style. The HTML reports in `doc/` are planning context; a proposal in them is binding only once it is recorded in `decisions/`.
- `tokens/source.json` (`spartan.tokens.v2`) is the canonical Git authoring source. Edit it through reviewed changes; `pnpm tokens:build` reads it and generates `packages/tokens/tokens.css` without importing Figma. `pnpm tokens:check` validates the authored contract and CSS. Use `pnpm tokens:drift [export-path]` separately to inspect Figma differences, and `pnpm tokens:import [export-path] [--out candidate-path]` only to create a review candidate. Never replace the authored source automatically or invent Figma identities for new code-authored tokens. Follow [the token authoring guide](tokens/README.md).
- Figma or code can lead a component ([PRO-006](decisions/process.md)): start on either side, refine on the other, and come back as needed. Work is finished only when a design-code parity check shows Figma and code match. Token changes made in Figma still end in `tokens/source.json` through a reviewed change. If the two sides cannot map cleanly, record the mismatch as a decision; do not silently patch either side.
- Use shadcn names, anatomy, states, and APIs as references, then adapt their behavior to Lit. Finalize visuals, density, styles, component composition, and applicable interactions in actual components and Storybook using Spartan tokens.
- Figma access limits and importer runtime verification gate Figma writes only. They do not block code progress or a verified code release.
- When a Figma step pauses, leave a resume checkpoint on its issue: code revision, node IDs, what is done, what remains and the next operation. Resume by rechecking those nodes, not by restarting a whole-library audit.
- Preserve Figma pages marked 🟢. Only Iroshan marks a page 🟣, after structural and visual verification.

## Branches and releases

- `main` only receives releases. Open every feature pull request against `dev`, the default branch; `validate` rejects pull requests into `main` that do not come from `dev`.
- Feature work: branch from `dev`, open a pull request into `dev`, and squash merge after the required checks pass. The current `validate` workflow runs on pull requests and pushes to both `dev` and `main`; run the applicable checks locally as well.
- Add a changeset (`pnpm changeset`) to every pull request that changes a published package for its users. Follow [RELEASING.md](RELEASING.md) for the size.
- Release: squash merge the **Version packages** pull request into `dev`, then open a pull request from `dev` into `main` and merge it with a **merge commit**. GitHub then publishes to npm ([PRO-011](decisions/process.md)). Release only when Iroshan asks. Never publish from a computer.
- The docs site is on Cloudflare ([DOC-003](decisions/docs.md)). Deploy it with `pnpm docs:build` then `pnpm docs:deploy`; see `README.md`. The older Vercel projects stay online until Iroshan retires them.

## Components

- In Figma, inspect the existing component and variables first. Reuse library components and token bindings. Preserve instance links, properties, slots, and relevant variants. Create only the component work requested. Follow [the Figma guide](.doc/figma.md).
- `packages/tokens` (`@iroshandezilva/spartan-tokens`) ships the CSS, token data and theme API, and `packages/components` depends on it. Neither may use a path that leaves its package; import a workspace package instead. Token contracts and generators live in the private `packages/token-tools` ([CODE-003](decisions/code.md)).
- In code, build reusable Lit Web Components with TypeScript. Use Lit `static styles` for component CSS and consume generated `--sp-*` tokens. Keep Storybook as the interactive playground. Verify behavior, keyboard access, and applicable states with tests (stories with `play` functions and e2e) before opening the pull request. Run `pnpm test`, `pnpm typecheck`, `pnpm test:e2e`, and `pnpm test:stories` before opening a pull request; the current `validate` workflow includes the e2e suite.
- Code-owned production v2 tokens feed generated CSS. The custom Figma plugin still accepts only v1; its production v2 upgrade is tracked in HAUX-85. Preserve existing variable IDs and aliases, preview imports, and verify changes in a disposable Figma file before applying them to the library. This Figma gate does not block code validation. Follow [the project guide](.doc/project.md).

## ui-sdk

`@ui-sdk/web` and `@ui-sdk/core` are installed in `packages/components`. Each component registers its tags when you import its entry, for example `@ui-sdk/web/dialog`. The default styles load once in `packages/components/.storybook/preview.ts` (`@ui-sdk/core/web.css`).

- Before using ui-sdk, follow the `ui-sdk` skill if it is installed, and read `packages/components/node_modules/@ui-sdk/web/docs/llms.txt`.
- To build a new component, also search `node_modules/@ui-sdk/web/docs/core.md` by heading, and read `rendering.md` in the same folder.

## Detailed guidance

For Figma, use Figma Console MCP (`figma-console`) first and the official Figma MCP as the fallback ([PRO-008](decisions/process.md), [.doc/figma-workflow.md](.doc/figma-workflow.md#which-figma-mcp)). Use the relevant installed skill when a task needs more detail: `figma:figma-use` before any official `use_figma` call, the Southleft Figma skills in `.claude/skills/` (`*-figma`, for tokens, component analysis, parity, linting and accessibility through `use_figma`), `design:design-system` for system audits or documentation, and `better-accessibility` for component behavior. Adapt framework-specific examples to Lit. The linked project guides contain the local conventions.

Do not use em dashes. If asked for `design.html`, make a browser-viewable design guideline with real swatches and component samples, not a Markdown file or website mockup.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
