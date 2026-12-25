Checkbox selection marks from [Lucide](https://lucide.dev) (ISC license, see `THIRD_PARTY_NOTICES.md` in the package root).

- `check.svg`: Lucide `check`, viewBox widened to 28 units.
- `mixed.svg`: Lucide `minus`, the original 24 unit viewBox.

The path data is Lucide's, unchanged. Only the viewBox and stroke width are set, so the drawn stroke is 1.5px in the 16px slot (`stroke-width = 1.5 * viewBox / 16`). Checkbox uses the files as masks so semantic foreground colors resolve across themes and forced colors, and Select and Combobox reuse `check.svg` for the selected item. `scripts/copy-assets.mjs` copies the SVG files beside the emitted styles.

Every SVG in an `assets` folder ships to npm, so add only artwork whose license allows redistribution, and update `tests/publishable.test.ts`. The Figma masters still use Central Icons, which may not be redistributed; do not export them here.
