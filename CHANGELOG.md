# Changelog

What changed in the Spartan Design System, newest first. Tag each entry with its area: `[Figma]`, `[Tokens]`, `[Code]`, `[Docs]` or `[Process]`. Link the decision ID, issue or pull request when there is one. Decisions and their reasons live in [decisions/](decisions/README.md).

## 2026-12-22

- [Process] Figma or code can lead a component; both must match, checked with a design-code parity check. Replaces the code-first order. (PRO-006)
- [Process] Southleft Skills for Figma (18 skills) added to `.claude/skills/`.
- [Figma] `.mcp.json` adds Figma Console MCP in local mode; the token comes from `FIGMA_ACCESS_TOKEN` in your environment.

## 2026-12-21

- [Process] Project documentation moved from Linear documents to the Obsidian vault folder `02 Projects/Spartan`; Linear holds tasks only. (PRO-005)

## 2026-12-08

- [Figma] Clip content is off by default on library frames, components and wrappers, so shadows and focus rings are never cropped. The Figma agents set it on every node they create and the reviewer checks it. (FIG-003)

## 2026-12-07

- [Process] Linear restructured: the Spartan Design System initiative with Figma components, Code components and Docs site as primary projects, plus Token pipeline and Figma token sync plugin. Old open issues canceled. (PRO-001)
- [Process] Figma and Code work tracked as separate related issues; `Dev:` and `Figma:` track labels retired. (PRO-002)
- [Process] Local task tracker, task API and `doc/task-order.html` rule removed; `/docs/project/tasks` redirects to the Linear initiative. (PRO-003)
- [Process] Decision log (`decisions/`) and this changelog added. (PRO-004)
- [Figma] Figma-first restart: audit, file structure, foundations, documentation template, then components. Figma agents and `.doc/figma-workflow.md` added. (FIG-001, FIG-002)
