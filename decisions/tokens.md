# Token decisions

Token contract, collections, modes, naming and sync. Format: [README](README.md). The implemented contract is in [tokens/THEME-CONTRACT.md](../tokens/THEME-CONTRACT.md).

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

**Decision.** `tokens/source.json` (`spartan.tokens.v2`) is the canonical source. `public/tokens.css` is generated from it. Figma exports are compared with `pnpm tokens:drift` and only merged by hand through a review candidate.

**Why.** One authored source avoids two contracts drifting apart, and Git gives review and history.

**Consequences.** Figma follows the code contract. A mismatch found while building Figma foundations is recorded here as a decision before either side changes.
