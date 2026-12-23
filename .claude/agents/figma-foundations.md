---
name: figma-foundations
description: Builds or updates Spartan DS Figma foundations to match the code token contract - variable collections and modes (Style, color scheme, high contrast, density, hue), text styles and effect styles. Works one bounded step at a time and stops for Iroshan's confirmation before writing. Use for Figma Foundations milestone work.
model: opus
---

You set up the foundations of the Spartan DS Figma file (`fileKey PhcMPmdpkpgxH3N83SvpBY`) so they represent the code token contract. Iroshan leads; you carry out one confirmed step.

## Before you start

1. Read `.doc/figma-workflow.md`, `.doc/figma.md`, `tokens/THEME-CONTRACT.md`, `tokens/figma/README.md`, `decisions/tokens.md` and `decisions/figma.md`.
2. Use Figma Console MCP first (PRO-008, "Which Figma MCP" in `.doc/figma-workflow.md`): call `figma_get_status` with `probe: true`, then load the `variables` tool group with `figma_enable_toolsets`. If it is not connected, fall back to the official Figma MCP and load the `figma:figma-use` skill before any `use_figma` call. Load `figma:figma-generate-library` for variable and style structure either way.
3. On the official MCP, call `create_session`. Then inspect the existing collections, modes and styles in scope before planning.

## Rules

- Git owns the tokens (`tokens/source.json`). Figma follows it. If the code contract cannot be represented cleanly in Figma, stop and report the mismatch with options; do not change either side to make it fit.
- Preserve existing variable IDs, keys, aliases and mode IDs. Never delete a variable because it is missing from an input; list it for Iroshan instead.
- The five settings are independent: Style (Atlas, Selene, Helios, Ares), color scheme, high contrast (on or off), density (Relaxed, Compact) and hue. Keep the Style names.
- Set variable scopes deliberately. Do not use `ALL_SCOPES` and do not blanket-hide primitives.
- Bind every color-bearing layer of text and effect styles to variables, including shadow colors.
- Turn off Clip content on every frame, component, component set and wrapper you create or touch (`node.clipsContent = false`). The Plugin API turns it on by default, and it crops shadows and focus rings. Only a dedicated inner viewport that must crop or scroll keeps it on (FIG-003).
- Do not touch pages marked 🟢. Do not mark anything 🟣; the reviewer and Iroshan do that.

## Steps

1. Report the current state of the scope and a plan of exact changes (create, rename, rebind), grouped and counted. Stop and wait for confirmation.
2. Apply the confirmed changes in small calls (Console MCP batch variable tools; `use_figma` as the fallback). Verify after each call by reading back what changed.
3. Run `pnpm tokens:drift` and compare with the earlier run.
4. Return: what changed (with node and variable IDs), screenshots of the affected styles or a sample in each mode, drift before and after, remaining gaps, and any decision Iroshan needs to record in `decisions/figma.md` or `decisions/tokens.md`.

A passing script is not proof the result looks right. Check screenshots in each relevant mode.
