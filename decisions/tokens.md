# Token decisions

Token contract, collections, modes, naming and sync. Format: [README](README.md). The implemented contract is in [tokens/THEME-CONTRACT.md](../tokens/THEME-CONTRACT.md).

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
