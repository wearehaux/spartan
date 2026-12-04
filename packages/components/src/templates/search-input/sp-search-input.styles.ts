import { css, unsafeCSS } from 'lit';
import { fieldStyles } from '../../components/shared/field.styles.js';
import { elevationShadow } from '../../components/shared/elevation.js';
import { motionDuration, motionEasing, pressScale } from '../../components/shared/motion.js';

// Search input. The field reuses the shared Field recipe (frame, fill, border, focus ring, hover, disabled)
// so it matches sp-input in every Style and Density. Chips reuse the Combobox chip roles (height, padding,
// radius, fill, border, type). The popup reuses the Select surface/menu shell and its highlighted row uses
// the Select active roles with the System focus color; the filter key is muted foreground and a matched
// substring is emphasized and underlined. Spacing is Density space; layout is logical.
//
// Motion. Popup: enters from the field with a fade, the overlay scale and a short nudge (base, emphasized),
// leaves with fade and scale (fast, standard). Chips: @starting-style fade and scale (fast, emphasized); a
// removed chip leaves at once. Icon swaps (search glyph and spinner, clear button in and out): deep scale
// 0.3, blur and opacity over the base duration on the emphasized curve. The shortcut hint fades (fast).
// Highlight and filtering never animate. Reduced motion keeps fades only.
const swapBlur = unsafeCSS('blur(3px)');
export const searchInputStyles = [fieldStyles, css`
  :host {
    --_target: var(--sp-size-min-target);
    --_chip-height: var(--sp-combobox-chip-height);
    --_chip-radius: var(--sp-combobox-chip-radius);
    --_border-width: var(--sp-select-border-width);
    --_popup-padding: var(--sp-select-popup-padding);
    --_row: var(--sp-select-item-min-height);
    --_scale-from: var(--sp-motion-overlay-scale-from);
    --_nudge: var(--sp-density-space-1);
    --_swap-blur: ${swapBlur};
    --_instant: ${motionDuration('instant')};
    --_fast: ${motionDuration('fast')};
    --_base: ${motionDuration('base')};
    --_enter: ${motionEasing('emphasized')};
    --_standard: ${motionEasing('standard')};
    display: block;
  }
  .root, ui-autocomplete-input { display: contents; }
  .search { display: block; min-inline-size: 0; }
  .field {
    --_pad-y: max(var(--sp-density-space-0), calc((var(--_height) - var(--_side) - var(--_bottom) - var(--_chip-height)) / 2));
    container: search / inline-size;
    cursor: text;
    padding-block: var(--_pad-y);
    padding-inline-end: var(--sp-density-space-1);
    align-items: center;
  }
  .field[data-disabled] { cursor: not-allowed; }

  /* Leading icon: the search glyph and the spinner share one cell and swap. */
  .lead { display: grid; place-items: center; color: var(--sp-color-foreground-muted); }
  .lead > * { grid-area: 1 / 1; transition: opacity var(--_base) var(--_enter), scale var(--_base) var(--_enter), filter var(--_base) var(--_enter); }
  .glyph { display: block; inline-size: var(--_icon); block-size: var(--_icon); }
  .spinner { opacity: 0; scale: 0.3; filter: var(--_swap-blur); }
  .field[data-loading] .search-glyph { opacity: 0; scale: 0.3; filter: var(--_swap-blur); }
  .field[data-loading] .spinner { opacity: 1; scale: 1; filter: none; }

  .chips { display: flex; flex: 1; flex-wrap: wrap; align-items: center; gap: var(--sp-combobox-chip-gap); min-inline-size: 0; }
  .control { flex: 1 0 calc(2 * var(--_target)); block-size: var(--_chip-height); min-inline-size: 0; text-overflow: ellipsis; }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: var(--sp-density-space-0-5);
    max-inline-size: 100%;
    block-size: var(--_chip-height);
    padding-inline-start: var(--sp-combobox-chip-padding-x);
    padding-inline-end: var(--sp-density-space-0-5);
    border: var(--_border-width) solid var(--sp-combobox-chip-border);
    border-radius: var(--_chip-radius);
    background: var(--sp-combobox-chip-background);
    color: var(--sp-color-foreground-default);
    font-size: var(--sp-combobox-chip-font-size);
    line-height: var(--sp-combobox-chip-line-height);
    font-weight: var(--sp-font-weight-emphasis);
    cursor: default;
    transition: opacity var(--_fast) var(--_enter), scale var(--_fast) var(--_enter);
  }
  @starting-style { .chip { opacity: 0; scale: var(--sp-combobox-chip-scale-from); } }
  .chip-text { min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .filter-key { color: var(--sp-color-foreground-muted); font-weight: var(--sp-font-weight-body); }
  .chip-remove, .clear {
    position: relative;
    flex: none;
    display: grid;
    place-items: center;
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--sp-color-foreground-muted);
    cursor: pointer;
    transition: scale var(--_instant) var(--_standard), color var(--_instant) var(--_standard), background-color var(--_instant) var(--_standard);
    -webkit-tap-highlight-color: transparent;
  }
  .chip-remove {
    --_remove: calc(var(--_chip-height) - 2 * var(--_border-width) - 2 * var(--sp-density-space-0-5));
    inline-size: var(--_remove);
    block-size: var(--_remove);
    border-radius: var(--_chip-radius);
  }
  .chip-remove .glyph { inline-size: var(--sp-field-icon-size-small); block-size: var(--sp-field-icon-size-small); }
  .chip-remove::after { content: ''; position: absolute; inset: min(0px, calc((var(--_remove) - var(--_target)) / 2)); }
  .clear {
    --_box: calc(var(--_height) - var(--_side) - var(--_bottom) - 2 * var(--sp-density-space-1));
    inline-size: var(--_box);
    block-size: var(--_box);
    border-radius: var(--_radius);
    opacity: 1;
    scale: 1;
    filter: none;
    transition: opacity var(--_base) var(--_enter), scale var(--_base) var(--_enter), filter var(--_base) var(--_enter), color var(--_instant) var(--_standard);
  }
  .clear::after { content: ''; position: absolute; inset: min(0px, calc((var(--_box) - var(--_target)) / 2)); }
  .field:not([data-filled]) .clear { opacity: 0; scale: 0.3; filter: var(--_swap-blur); pointer-events: none; visibility: hidden; transition: opacity var(--_fast) var(--_standard), scale var(--_fast) var(--_standard), filter var(--_fast) var(--_standard), visibility 0s linear var(--_fast); }
  @media (hover: hover) {
    .chip-remove:hover:not(:disabled), .clear:hover:not(:disabled) { color: var(--sp-color-foreground-default); background: var(--sp-field-background-hover); }
  }
  .chip-remove:active:not(:disabled), .clear:active:not(:disabled) { scale: ${pressScale}; }
  .chip-remove:focus-visible, .clear:focus-visible { outline: var(--sp-field-focus-width) solid var(--sp-field-focus-color); outline-offset: calc(-1 * var(--sp-field-focus-width)); }
  .chip-remove:disabled, .clear:disabled { cursor: not-allowed; color: var(--sp-color-foreground-disabled); }

  /* The shortcut hint and the clear button share the end cell: the hint shows while the field is idle and
     empty, the clear button once it holds text or a chip. */
  .trail { display: grid; flex: none; place-items: center end; }
  .trail > * { grid-area: 1 / 1; }
  .shortcut { margin-inline-end: var(--sp-density-space-1); transition: opacity var(--_fast) var(--_standard); }
  .field:has(.control:focus) .shortcut, .field[data-filled] .shortcut, .field[data-disabled] .shortcut { opacity: 0; }

  /* The popup. ui-sdk places it in the top layer and sets --anchor-width, --available-height and --transform-origin. */
  .popup {
    --_available: var(--available-height, 100vh);
    box-sizing: border-box;
    display: grid;
    inline-size: var(--anchor-width);
    max-inline-size: calc(100vw - 2 * var(--sp-select-popup-gap));
    margin: 0;
    padding: var(--_popup-padding);
    border: var(--_border-width) solid var(--sp-surface-border);
    border-radius: var(--sp-menu-radius);
    background: var(--sp-surface-background);
    color: var(--sp-color-foreground-default);
    font-family: var(--sp-font-family-body), sans-serif;
    font-size: var(--sp-select-font-size);
    line-height: var(--sp-select-line-height);
    box-shadow: ${elevationShadow('popover')};
    overflow: hidden;
    transform-origin: var(--transform-origin);
    transition: opacity var(--_base) var(--_enter), scale var(--_base) var(--_enter), translate var(--_base) var(--_enter);
  }
  .popup:focus { outline: none; }
  .popup[data-starting-style] { opacity: 0; scale: var(--_scale-from); }
  .popup[data-starting-style][data-side='bottom'] { translate: 0 calc(-1 * var(--_nudge)); }
  .popup[data-starting-style][data-side='top'] { translate: 0 var(--_nudge); }
  .popup[data-ending-style] { opacity: 0; scale: var(--_scale-from); transition-duration: var(--_fast); transition-timing-function: var(--_standard); }
  .popup:not(:has(.item)):not(:has(.status)):not(:has(.empty)) { display: none; }
  .viewport { overflow: auto; overscroll-behavior: contain; min-block-size: 0; max-block-size: min(var(--sp-select-viewport-max-height), calc(var(--_available) - var(--sp-density-space-16))); }
  ui-autocomplete-list, .group { display: block; }
  .group + .group { margin-block-start: var(--sp-density-space-1); padding-block-start: var(--sp-density-space-1); border-block-start: var(--_border-width) solid var(--sp-color-border-subtle); }
  .group-label { display: block; padding: var(--sp-select-item-padding-y) var(--sp-select-item-padding-x); color: var(--sp-color-foreground-muted); font-size: var(--sp-type-caption-size); line-height: var(--sp-type-caption-line-height); font-weight: var(--sp-font-weight-emphasis); }
  .item {
    display: flex;
    align-items: center;
    gap: var(--sp-select-item-gap);
    min-block-size: var(--_row);
    padding: var(--sp-select-item-padding-y) var(--sp-select-item-padding-x);
    border-radius: var(--sp-select-item-radius);
    color: var(--sp-color-foreground-default);
    cursor: default;
  }
  .item-icon { display: grid; flex: none; color: var(--sp-color-foreground-muted); }
  .item-icon .glyph { inline-size: var(--sp-select-icon-size); block-size: var(--sp-select-icon-size); }
  .item-text { display: grid; flex: 1; min-inline-size: 0; overflow-wrap: anywhere; }
  .item-text:has(.filter-key) { display: block; }
  .item-description { color: var(--sp-color-foreground-muted); font-size: var(--sp-type-caption-size); line-height: var(--sp-type-caption-line-height); }
  .item mark { background: transparent; color: inherit; font-weight: var(--sp-font-weight-emphasis); text-decoration: underline; text-underline-offset: var(--sp-density-space-0-5); }
  .item[data-highlighted] { background: var(--sp-select-item-active-background); color: var(--sp-select-item-active-foreground); }
  .popup[data-modality='keyboard'] .item[data-highlighted] { outline: var(--_border-width) solid var(--sp-field-focus-color); outline-offset: calc(-1 * var(--_border-width)); }
  .item[data-highlighted] .item-icon, .item[data-highlighted] .filter-key, .item[data-highlighted] .item-description { color: inherit; }
  .status, .empty { display: flex; align-items: center; gap: var(--sp-select-item-gap); min-block-size: var(--_row); padding: var(--sp-select-item-padding-y) var(--sp-select-item-padding-x); color: var(--sp-color-foreground-muted); }
  .footer {
    display: flex;
    flex-wrap: wrap;
    gap: var(--sp-density-space-1) var(--sp-density-space-4);
    margin-block-start: var(--sp-density-space-1);
    padding: var(--sp-density-space-2) var(--sp-select-item-padding-x) var(--sp-density-space-1);
    border-block-start: var(--_border-width) solid var(--sp-color-border-subtle);
    color: var(--sp-color-foreground-muted);
    font-size: var(--sp-type-caption-size);
    line-height: var(--sp-type-caption-line-height);
  }
  .footer span { display: inline-flex; align-items: center; gap: var(--sp-density-space-1); }
  [hidden] { display: none; }

  /* Narrow fields drop the shortcut hint. */
  @container search (inline-size < 15rem) { .shortcut { display: none; } }

  @media (prefers-reduced-motion: reduce) {
    .popup { transition-property: opacity; }
    .popup:is([data-starting-style], [data-ending-style]) { scale: none; translate: none; }
    .chip { transition-property: opacity; }
    @starting-style { .chip { scale: none; } }
    .lead > *, .clear, .field:not([data-filled]) .clear { transition-property: opacity, visibility, color; scale: none; filter: none; }
    .chip-remove:active:not(:disabled), .clear:active:not(:disabled) { scale: none; }
  }

  @media (forced-colors: active) {
    .popup { background: Canvas; color: CanvasText; border-color: CanvasText; box-shadow: none; }
    .field { forced-color-adjust: none; background: Canvas; color: CanvasText; border-color: CanvasText; box-shadow: none; }
    .control { color: CanvasText; }
    .chip { background: Canvas; color: CanvasText; border-color: CanvasText; }
    .chip-remove, .clear { color: ButtonText; }
    .item { color: CanvasText; }
    .item[data-highlighted] { forced-color-adjust: none; background: Highlight; color: HighlightText; outline-color: Highlight; }
    .item mark { color: inherit; }
  }
`];
