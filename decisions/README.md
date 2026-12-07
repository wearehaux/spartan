# Decision log

Decisions about the Spartan Design System, kept in Git next to the work they affect. Linear tracks tasks; this folder records why things are the way they are.

## Files

| File | Area | ID prefix |
| --- | --- | --- |
| [figma.md](figma.md) | Figma file structure, variables, components, documentation pages | `FIG` |
| [tokens.md](tokens.md) | Token contract, collections, modes, naming, sync | `TOK` |
| [code.md](code.md) | Lit components, APIs, Storybook, testing | `CODE` |
| [docs.md](docs.md) | The published docs site | `DOC` |
| [process.md](process.md) | Workflow, Linear structure, agents, releases | `PRO` |

A decision that spans areas lives in the area it changes most, and the others link to it.

## Entry format

Add new entries at the top of the file. Number IDs in order and never reuse one.

```md
## FIG-002: Short decision title

- **Date:** 2026-12-07
- **Status:** Accepted
- **Links:** SDS-114, PR #37

**Decision.** One or two sentences: what was decided.

**Why.** The reason, including the options that were rejected.

**Consequences.** What changes, what is now off limits, what follow-up work it creates.
```

Status is one of `Proposed`, `Accepted`, `Superseded by <ID>` or `Rejected`. Do not delete or rewrite an accepted decision; add a new one that supersedes it and update the old status line.

## Rules

- Iroshan makes the decisions. Agents may add entries as `Proposed` and change them to `Accepted` only after Iroshan confirms.
- Record a decision in the same pull request or work session that applies it.
- Add a line to [CHANGELOG.md](../CHANGELOG.md) for each accepted decision that changes shipped behavior, the token contract or the Figma library.
- Planning reports in `doc/` are context, not decisions. A proposal becomes binding only once it has an entry here.
