# Figma workflow

How Figma work runs in the Spartan Design System. Iroshan does the work with AI help; it is not automated. The rules for building inside Figma are in [figma.md](figma.md). Decisions go in [decisions/figma.md](../decisions/figma.md).

Linear: [Figma components](https://linear.app/wearehaux/project/figma-components-3a1bb9c90d02), under the [Spartan Design System initiative](https://linear.app/wearehaux/initiative/spartan-design-system-b160f723f874).

## Order of work

1. **Audit and structure.** Inventory the current file, then decide pages, naming and status markers.
2. **Foundations.** Variables and modes for Style (Atlas, Selene, Helios, Ares), color scheme, high contrast, density and hue; text and effect styles; foundation documentation pages.
3. **Documentation template.** Research how strong design-system files document components, then build a reusable page template.
4. **Components.** A Button pilot first, then batches planned from the code inventory in `packages/components/src/components/`.

Do not start a stage before the previous one is accepted, unless Iroshan says so.

## Agents

| Agent | Writes to Figma | Use it to |
| --- | --- | --- |
| `figma-auditor` | No | Inventory a file, page or set of nodes and propose keep, rebuild or remove |
| `figma-foundations` | Yes | Variables, modes, text styles and effect styles |
| `figma-builder` | Yes | One component or small family, from its code contract |
| `figma-documenter` | Yes | A foundation or component documentation page |
| `figma-reviewer` | No | Verify a finished step before it is marked 🟣 |

## Which Figma MCP

Use Figma Console MCP first and the official Figma MCP as the fallback ([PRO-008](../decisions/process.md)).

1. **Check the connection.** Call `figma_get_status` with `probe: true`. It needs Figma Desktop open on the Spartan DS file with the Desktop Bridge plugin running (Plugins, Development, Figma Desktop Bridge). If it fails, ask Iroshan to open the plugin, or fall back.
2. **Figma Console MCP (`figma-console`)** for design-system work. Load tool groups with `figma_enable_toolsets` (for example `variables`, `parity`).
   - Variables, modes and styles: the `variables` group, batch tools for up to 100 variables, `figma_get_variables`, `figma_get_text_styles`.
   - Components: `figma_search_components`, `figma_instantiate_component`, `figma_bind_tokens`, `figma_set_*`.
   - Checks: `figma_check_design_parity` (one component against code), `figma_check_library_parity`, `figma_audit_adherence`, `figma_lint_design`, `figma_audit_component_accessibility`.
   - Screenshots: `figma_capture_screenshot`. Anything else through the Plugin API: `figma_execute`.
3. **Official Figma MCP** only when Console MCP is not connected, or for `get_design_context`, `create_new_file`, Code Connect mapping and FigJam diagrams. Load `figma:figma-use` before any `use_figma` call. The Southleft skills in `.claude/skills/` (`*-figma`) do the same checks through `use_figma`.

The Figma rules are the same on both servers: one confirmed step at a time, clip content off, and read-only agents never call write tools (`figma_execute`, `figma_call`, or a writing `use_figma` script).

## Versions and release notes

The Figma library uses semantic versions ([PRO-009](../decisions/process.md)). When Iroshan asks for a publish note or a new version, use the `figma-release` skill (`/figma-release`). It compares the library with the last snapshot, suggests the version, drafts the publish description and the entry for [figma/CHANGELOG.md](../figma/CHANGELOG.md), and after confirmation saves a named Figma version and renames the file. Iroshan clicks Publish.

Agents are defined in `.claude/agents/`. Subagents cannot ask questions while they run, so every writing agent works in two passes: the first run inspects and returns a plan, then ends; after Iroshan confirms, the main session continues the same agent (SendMessage) to apply it.

## One step

1. **Pick the issue.** Set it In Progress in Linear.
2. **Inspect.** Run `figma-auditor` on the target, or recheck saved node IDs when resuming. Never restart a whole-file audit to resume.
3. **Hand off from code** (components only). `figma-builder` records the code revision, properties, states, slots, sizes and tokens.
4. **Plan, confirm, apply.** The writing agent returns a plan. Iroshan confirms or changes it. The agent applies it in small calls.
5. **Review.** `figma-reviewer` checks the result. Fix failures before moving on.
6. **Record.** Add accepted decisions to `decisions/figma.md` (or `tokens.md`) and a line to `CHANGELOG.md`.
7. **Close the step.** Post evidence on the Linear issue: what changed, node IDs, screenshots, review result and remaining gaps. Set the issue to Agent Done. Iroshan reviews it, moves it to Done and marks the page 🟣.

## Ground rules

- Code owns behavior and the token contract. Figma represents it. A mismatch is recorded and decided, never fixed silently on either side.
- Pages marked 🟢 are protected. Only Iroshan marks a page 🟣.
- A passing script or a mocked test does not prove the Figma result. Check screenshots in each relevant mode.
- Each component has a Figma issue in Figma components and a related issue in Code components. The component is complete when both are Done.
