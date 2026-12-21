# Changelog

What changed in the Spartan Design System, newest first. Tag each entry with its area: `[Figma]`, `[Tokens]`, `[Code]`, `[Docs]` or `[Process]`. Link the decision ID, issue or pull request when there is one. Decisions and their reasons live in [decisions/](decisions/README.md).

## 2026-12-21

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
