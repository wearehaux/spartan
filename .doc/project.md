# Spartan project workflow

Plain-language copy: the Obsidian vault folder `~/Documents/brainer/02 Projects/Spartan/`. The old Linear agent workflow document is frozen history.

The user selected Lit, Storybook as the component playground, and a custom code-to-Figma token plugin without MCP. Task tracking belongs in Linear; project documentation belongs in the Obsidian vault. These choices apply to the code at the repository root. Preserve the previous React implementation's pending deletions.

## Agreed delivery order

Work restarted on 2026-12-07 with Figma foundations first ([FIG-001](../decisions/figma.md)). The Lit components already on `dev` stay. Since [PRO-006](../decisions/process.md) a component can start in Figma or in code; it is finished only when a design-code parity check shows both match.

1. Figma: audit the file, define its structure, lay down foundations (variables, modes, text and effect styles), build a documentation template, then bring components across in batches. Follow [figma-workflow.md](figma-workflow.md).
2. Code: keep components working in Storybook. Code changes that a Figma step uncovers go through a Code components issue and, where they change a contract, a decision in `decisions/`.
3. Docs site: each component gets its usage page in [spartan-docs](https://github.com/iroshandezilva/spartan-docs), after the release that contains it.

Figma and code must end in the same contract, whichever side a change started on. If a pattern cannot map into maintainable Figma variables or components, record the mismatch and resolve it explicitly. Do not silently patch either side or invent a second token contract. Figma access limits gate Figma writes only, not code work or a verified code release.

The HTML reports in `doc/` ([code-first implementation plan](../doc/code-first-implementation-plan.html), [theme architecture report](../doc/theme-system-report.html)) are planning context. A proposal in them is binding only once it is recorded in `decisions/`.

## Canonical records

The [Spartan Design System initiative](https://linear.app/wearehaux/initiative/spartan-design-system-b160f723f874) groups the work ([PRO-001](../decisions/process.md)):

- [Figma components](https://linear.app/wearehaux/project/figma-components-3a1bb9c90d02): primary, Figma foundations, documentation and components.
- [Code components](https://linear.app/wearehaux/project/code-components-3c640cc2d8f6): primary, Lit components and Storybook.
- Docs site: primary, the published usage docs.
- Token pipeline and Figma token sync plugin: supporting projects.

Issues created before the restart are canceled or Done and are history only. Linear is the only task tracker and holds tasks only ([PRO-003](../decisions/process.md)); there is no local board or work-order file.

Project documentation, status and history live in the vault folder `~/Documents/brainer/02 Projects/Spartan/` (hub `Spartan.md`, [PRO-005](../decisions/process.md)). The Linear project documents are frozen history.

## Task contract

- Put each issue in the project it belongs to. Search the project before creating an issue.
- A component has one issue in Figma components and one in Code components, related to each other ([PRO-002](../decisions/process.md)). It is complete when both are Done. Do not use the old `Dev:` and `Figma:` labels.
- Passing checks are the review for code, docs, token and infrastructure work ([PRO-007](../decisions/process.md)). When the pull request's required `validate` check passes, squash merge it into `dev`, record the evidence in the issue (what changed, the checks that ran, remaining gaps) and set it to **Done**. If a check fails and you cannot fix it, leave the issue In Progress with a comment naming the blocker. Never skip, disable or weaken a check to merge. Record evidence also when only part of an issue is complete. Keep the issue current as the work moves, not only at the end: when you start, set it In Progress; after every commit, push, or pull request, add the PR link to the issue and post a comment (or edit your evidence comment) so it never says work is uncommitted or missing a PR when it is not. Before you reply that the work is finished, check the issue's status, PR link, and latest comment against the repository.
- Figma issues are the exception: they stop at **Agent Done**, and Iroshan moves them to Done after review ([.doc/figma-workflow.md](figma-workflow.md)).
- Record decisions made during the work in the matching `decisions/` file and add a `CHANGELOG.md` line for accepted changes.
- Preserve unverified work as Needs verification, with evidence and remaining acceptance gates in the task body.
- Do not infer current completion from old screenshots, canceled issues or the historical Notion state.

### Pausing a Figma step

When a Figma step stops before it is finished, leave a resume checkpoint on its issue: the code revision used, node IDs touched, what is complete, what remains, and the next operation. A later session rechecks those nodes and continues; it does not restart discovery.

## Documentation

Maintain the vault notes for setup, architecture, tokens, plugin workflow, component development, Storybook, validation, status and history (folders `Dev`, `Figma`, `Decisions`, `Log`, `Research`). Keep notes small and in simple English. Decisions and the changelog live in Git: `decisions/` and `CHANGELOG.md`. Distinguish implemented behavior from planned capabilities. The Fumadocs site ([spartan-docs](https://github.com/iroshandezilva/spartan-docs), published at https://spartan-docs.iroshandezilva.workers.dev) is the design-system usage documentation: getting started, tokens, theming, and component references linked to Storybook and Figma. It is not the project documentation source. Authoring steps and deployment are in that repository.

## Token sync

The shared theme architecture is implemented in [THEME-CONTRACT.md](../tokens/THEME-CONTRACT.md), with exact additions and alias changes in `tokens/theme-contract-migration.json`. Retain the five-setting API and seven collections. Dedicated Brand primitives feed Primary; semantic System roles own selection and focus. Component family aliases consume the agreed Style and Density roles. Appearance is a local treatment override with per-property state/contrast precedence. Current typography/icon density differences and approved Card padding are preserved. Review **Foundations / Theme contract** in Storybook; its native fields, selection, table and menu are infrastructure fixtures, not production-component completion evidence.

`tokens/source.json` (`spartan.tokens.v2`) is the canonical Git authoring source, seeded from the verified Figma snapshot with all existing values, aliases, modes, and identities preserved. Edit it through reviewed changes. `packages/tokens/tokens.css` is generated and must not be edited by hand. It ships in `@iroshandezilva/spartan-tokens`, together with token data built from the same source without Figma provenance and the theme API; `@iroshandezilva/spartan-components` depends on that package. The contracts and generators are in the private `packages/token-tools`. `pnpm tokens:build` reads only the authored source; `pnpm tokens:check` validates the contract and verifies CSS generation without consulting Figma.

Keep `tokens/figma/spartan-ds.export.json` as read-only migration provenance and a comparison snapshot. `pnpm tokens:drift [export-path]` compares the authored source with the saved or supplied export without writing either file. It reports additions, removals, renames, value, mode, and identity differences and exits 1 for drift. Drift does not block code CI or release.

`pnpm tokens:import [export-path] [--out candidate-path]` creates a review candidate, defaulting to `tokens/figma/import-candidate.json`; it refuses the canonical source path and existing output files. Review that candidate and the drift report, then manually merge only accepted changes into `tokens/source.json`. Regenerate CSS and validate before committing the authored source and generated output together. Never use a Figma export to replace authored decisions automatically. Figma provenance and bindings are optional for new code-authored entries; preserve existing IDs, keys, and mode IDs, and never invent them. See [the token authoring guide](../tokens/README.md).

The production token contract is v2, while the current custom Figma plugin accepts v1 and rejects cross-collection aliases. Its production v2 upgrade is tracked in [HAUX-85](https://linear.app/wearehaux/issue/HAUX-85). Upgrade and verify the importer before using it to apply production token changes. Code development and release can continue with verified generated CSS while that Figma integration remains pending.

For Figma imports, preserve variable identities, aliases, and mode values. Preview before applying. Do not delete variables merely because they are absent from an input file. Test in a disposable Figma file first. A passing build or mocked Plugin API test is not proof of real Figma runtime behavior. Runtime verification and available MCP access gate the relevant Figma writes, not unrelated code work.

## Validation

From the repository root, run `pnpm test`, `pnpm build`, and `pnpm typecheck` as relevant. Any change to a component, its styles, its stories, or the theme or token CSS also needs `pnpm test:e2e` (it builds Storybook and runs the real-browser Playwright suite in `e2e/`) and, from `packages/components`, `pnpm test:stories`. CI runs the e2e suite in the `validate` check, and `pnpm test` alone does not cover it. When behavior changes on purpose, update the e2e assertions in the same commit and say so in the Linear evidence. Keep evidence in the corresponding Linear issue after validation. Linear issue state is not synchronized back to Git.
