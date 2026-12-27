Checkbox selection marks from [Phosphor](https://phosphoricons.com) (MIT license, see `THIRD_PARTY_NOTICES.md` in the package root).

- `check.svg`: Phosphor `check`, Bold, in a 304 unit viewBox.
- `mixed.svg`: Phosphor `minus`, Bold, in a 296 unit viewBox.

The path data is Phosphor's, unchanged. Only the viewBox is set, so each mark covers about two thirds of the 16px slot. Checkbox uses the files as masks so semantic foreground colors resolve across themes and forced colors, and Select and Combobox reuse `check.svg` for the selected item. `scripts/copy-assets.mjs` copies the SVG files beside the emitted styles.

Every SVG in an `assets` folder ships to npm, so add only Phosphor artwork, and update `tests/publishable.test.ts`. The Figma masters still use Central Icons, which may not be redistributed; do not export them here.
