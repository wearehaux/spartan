---
name: spartan-component
description: Build, change or review a Spartan Lit component (sp-*) in packages/components. Use for any HAUX component issue, for a new component family, for changes to component styles, stories or tokens, and when reviewing a component pull request. Gives the file checklist, the token rules, the shadcn reference rules and the verification gate.
---

# Spartan component

Every component in this repo ships as one commit that touches the same set of files. The steps below repeat that pattern. The theme contract is `tokens/THEME-CONTRACT.md`. Read its family row for the component before you write code.

## 1. Before you write code

1. Read the Linear issue. Read its "Source and prerequisites" section. If a Development prerequisite is not Done, stop and report it in prose. A Figma prerequisite that is not Done does not block code.
2. Inspect the official shadcn page for the component and the Figma master that the issue links. List every variant, state, slot and example in the issue before you implement.
   *Why: earlier components missed states that the upstream page showed. The inventory is the scope.*
3. Look in `packages/components/src/components/shared/` for a base you can extend:

```
Is it a button-like action?              → sp-action-base.ts + action.styles.ts
Is it a single-line or multiline field?  → text-control.ts + field.styles.ts
Is it a binary choice (check / switch)?  → binary-selection.ts
Does it need a label from outside?       → accessible-label.ts
None of these                            → new class. If a second component would copy it, move it to shared/
```

*Why: Switch moved 160 lines out of Checkbox into `binary-selection.ts`. Copying logic between components causes the two copies to drift apart.*

## 2. shadcn is a reference, never a dependency

- Use shadcn for names, anatomy, states and API concepts only.
- Never add React, Radix, Base UI or a shadcn runtime package to `@spartan/components`.
- Implement the behavior in Lit, and verify it in a real browser. React behavior does not prove Lit behavior.
- When you deliberately differ from shadcn, write the difference and the reason in the issue evidence. Example: Switch has no mixed state, because the APG switch pattern is binary.

Reject these three defects. They came from copied upstream code:
1. A declared dependency that nothing uses.
2. An internal primitive that leaks into the public API.
3. An interactive target smaller than 44 × 44 px.

## 3. Files for one component

Use `switch` and `HAUX-100` as the reference commit (`ba6dc21`). Touch all of these files, or record in the issue why one does not apply.

| File | Change |
|---|---|
| `src/components/<name>/sp-<name>.ts` | Class. Declare properties in `static properties` with `reflect: true` for styling hooks. Add the `HTMLElementTagNameMap` entry. |
| `src/components/<name>/sp-<name>.styles.ts` | Lit `css` only. |
| `src/components/<name>/define.ts` | Guarded `customElements.define`. Re-export the class and public types. |
| `src/components/<name>/sp-<name>.stories.ts` | Stories (see section 5). |
| `src/components/<name>/assets/` | Only if the component ships fixed icons. |
| `packages/components/src/index.ts` | Export. |
| `packages/components/package.json` | `./<name>` and `./<name>/class` exports. Add to `sideEffects` only through the existing globs. |
| `tokens/source.json` + `packages/tokens/tokens.css` | New aliases only. Run `pnpm tokens:build`. Never edit the CSS by hand. |
| `tokens/THEME-CONTRACT.md` | An "<Name> adoption (HAUX-n)" section: alias count before and after, metrics, decisions. |
| `tests/components.test.ts` | Add the element and the styles file to the existing lists. |
| `e2e/<name>.e2e.ts` | Real-keyboard Playwright cases. |

The usage page is a separate pull request in the [spartan-docs](https://github.com/iroshandezilva/spartan-docs) repository, after the release that contains the component. There, add `content/docs/components/<name>.mdx`, list it in `meta.json`, and update the total token count in `content/docs/foundations/index.mdx` and `content/docs/theming/contract.mdx`.

## 4. Token rules

- Consume only generated `--sp-*` variables. Never write a raw color, size, radius or font value in a styles file. The exception is system colors inside `@media (forced-colors: active)`.
  *Why: a raw value ignores Style, density, scheme and contrast, and the theme tests do not catch it.*
- Map size variants to local custom properties on `:host` (`--_height`, `--_radius`), then use the locals. See `sp-switch.styles.ts`.
- Choose the color owner with this tree:

```
Is it selection, checked, or focus?  → System roles (--sp-selection-*, --sp-color-system-*, focus ring)
Is it a primary action fill?         → Brand / Primary roles
Is it a status (danger, warning)?    → Semantic status roles
Otherwise                            → Semantic surface, border and foreground roles
```

  *Why: System colors stay blue when the user picks Purple Brand. A checked control that uses Brand breaks the contract.*
- Add new tokens as Component aliases to existing Density or Style roles. Never scale the primitive spacing ramp. Never alias from Style back to Component.
- Do not add Figma IDs, keys or bindings to new tokens. Do not change any existing value, alias, mode or identity.
- After a token change, run `pnpm tokens:check` and `pnpm tokens:drift`. Drift is expected. Record the new difference count in the issue.

## 5. Required states and stories

Implement and show each item that applies. If an item does not apply, say so in the issue. Do not add artificial interaction states to a static primitive.

- Sizes, shapes and appearances from the inventory.
- Default, hover, active, focus-visible, disabled, invalid, readonly, checked.
- Precedence: disabled wins over invalid. Invalid keeps a Danger border and a separate System focus ring.
- Native form behavior if it holds a value: `name`, `value`, `required`, reset, restore, one `input` and one `change` per user action.
- Label, description and error slots, plus `aria-label` and `labelledby`.
- RTL, a 320 px viewport, and `forced-colors`.
- No motion unless the issue asks for it. If there is motion, support `prefers-reduced-motion`.

Stories: `Playground` with a `play` test, `Sizes`, `States`, `Styles` (Atlas, Selene, Helios, Ares), `Density` (Relaxed, Compact), `Composition`, `InForm` if it holds a value, and `ThemeContract` (nested modes with `dir="rtl"`). Set `parameters.design` to the Figma master URL from the issue.

## 6. Verification gate

Run all of these from the repository root. A pull request is not ready until every command passes.

```sh
pnpm test
pnpm typecheck
pnpm build
pnpm tokens:check
pnpm test:e2e
pnpm test:stories
git diff --check
```

- If an assertion changes because the behavior changed on purpose, update it in the same commit and say so in the evidence.
- Open Storybook and change the real Controls once. Record what you changed.
- Automated tests do not replace screen reader, Safari, Firefox or manual QA. List those checks as remaining work. Never claim them as done.
- Branch from `dev` and open the pull request into `dev`. Then follow the Linear rules in `AGENTS.md`.

## 7. Review checklist (for reviewers)

Reject the change if any line is true:
- A styles file has a raw value outside `forced-colors`.
- A selected or focus color uses Brand.
- A new runtime dependency appears in `packages/components/package.json`.
- A file in `packages/components` or `packages/tokens` uses a path that leaves its package. `tests/package-boundaries.test.ts` fails. Import a workspace package instead.
- A file from section 3 is missing and the issue does not say why.
- `packages/tokens/tokens.css` changed but `tokens/source.json` did not.
- An existing token value, alias, mode or Figma ID changed.
- A target is smaller than 44 × 44 px.
- The text has an em dash.
