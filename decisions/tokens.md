# Token decisions

Token contract, collections, modes, naming and sync. Format: [README](README.md). The implemented contract is in [tokens/THEME-CONTRACT.md](../tokens/THEME-CONTRACT.md).

## TOK-005: Selected controls follow Primary

- **Date:** 2026-12-23
- **Status:** Accepted
- **Links:** [theme contract](../tokens/THEME-CONTRACT.md), HAUX-152

**Decision.** Selected controls (checkbox, radio, switch, selected day, current step, selected card ring, highlighted and selected list rows) and selection text use the Primary hue. `color/system/control/default`, `hover`, `active`, `foreground` and `color/system/text` alias the matching `color/primary/*` roles. The focus ring stays System blue, and the unselected track stays neutral.

**Why.** A fixed blue selection beside a Primary button looks wrong, most of all with the Purple, Orange and Sky hues, and even with Blue the two tones differ.

**Consequences.** Replaces the brand-independent selection part of the theme contract. Token names keep `system` so existing identities and consumers do not change. Field hover borders in Helios and Ares follow Primary too, because they use System text. In Dark, the selected fill against the elevated surface is 2.78:1 with Purple and 2.99:1 with Orange, just under 3:1; the foreground on the fill passes 4.9:1 or better in all 16 combinations. Figma names these roles `color/control/default`, `hover`, `active` and `foreground`; on 2026-12-23 they were re-aliased from blue primitives to `color/primary/*`, and the calendar Range middle and Range preview day text moved to `color/primary/text`. The Figma focus ring still follows Primary while code keeps it System blue; that mismatch is open.
## TOK-004: Figma code names match the generated CSS

- **Date:** 2026-12-23
- **Status:** Accepted
- **Links:** [figma-tokens.ts](../packages/token-tools/src/figma-tokens.ts) (`tokenCssName`)

**Decision.** The Web code syntax of every Figma variable that has a token in `tokens/source.json` is the exact name in `packages/tokens/tokens.css`, for example `var(--sp-button-height-base)`. The rule in `tokenCssName` decides the name.

**Why.** Figma shows this name to developers and AI tools. Of 547 linked variables, 460 had an old name (mostly `--spartant-*`) or none, so generated code pointed at variables that do not exist.

**Consequences.** Set the code syntax when a variable is created or renamed. All 547 were corrected on 2026-12-23 with no change to values, names or scopes. `selection/box/small` has no token in code, so it has no code syntax until that is decided. The `codeSyntax` fields in `tokens/source.json` and the saved Figma export still hold the old names.

## TOK-003: Empty Component tokens

- **Date:** 2026-12-21
- **Status:** Proposed
- **Links:** [SDS-145](https://linear.app/wearehaux/issue/SDS-145), [THEME-CONTRACT.md](../tokens/THEME-CONTRACT.md#empty-component-tokens)

**Decision.** Add 19 `empty/*` Component tokens (1495 to 1514), all aliases except `content-max-inline-size` (384 px, shadcn `max-w-sm`): padding and gap Density space 6, header gap space 2, content gap space 4, Surface radius, default border width and Border color, the media tile at the Density base control height, large control icon and large control radius over the muted surface, the subheading type for the title and body small in the muted foreground for the description.

**Why.** Every component reads its own `--sp-<component>-*` roles, so the Figma Empty component can bind the same variables and Density changes both together.

**Consequences.** New code-authored tokens carry no Figma identities until SDS-143 creates them. No existing token, value, alias, mode or identity changes.

## TOK-002: Five independent theme settings

- **Date:** 2026-12-07 (recorded; adopted earlier)
- **Status:** Accepted
- **Links:** [tokens/figma/README.md](../tokens/figma/README.md)

**Decision.** Theming has five independent settings: Style (Atlas, Selene, Helios, Ares), color scheme (light, dark), high contrast (a boolean, never a theme value), hue, and density (Relaxed, Compact).

**Why.** Each setting changes a different part of the system, and combining them as named themes would multiply modes.

**Consequences.** Figma variables and modes must represent the same five settings (see FIG-001 and SDS-115). Style names stay as they are.

## TOK-001: Git owns the tokens

- **Date:** 2026-12-07 (recorded; adopted earlier)
- **Status:** Accepted
- **Links:** [tokens/README.md](../tokens/README.md)

**Decision.** `tokens/source.json` (`spartan.tokens.v2`) is the canonical source. `packages/tokens/tokens.css` is generated from it. Figma exports are compared with `pnpm tokens:drift` and only merged by hand through a review candidate.

**Why.** One authored source avoids two contracts drifting apart, and Git gives review and history.

**Consequences.** Figma follows the code contract. A mismatch found while building Figma foundations is recorded here as a decision before either side changes.
