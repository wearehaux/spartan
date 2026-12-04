import { css, unsafeCSS } from 'lit';
import { fieldStyles } from '../shared/field.styles.js';
import { elevationShadow } from '../shared/elevation.js';
import { motionDuration, motionEasing, pressScale } from '../shared/motion.js';

const chevron = unsafeCSS(`url("${new URL('../select/assets/chevron-down.svg', import.meta.url).href}")`);
const clear = unsafeCSS(`url("${new URL('../select/assets/clear.svg', import.meta.url).href}")`);
const check = unsafeCSS(`url("${new URL('../checkbox/assets/check.svg', import.meta.url).href}")`);

// Combobox. One shadow root holds the field, the chips, the input, the popup and every option, because
// ui-sdk parts bind to their owner through DOM ancestry. The field reuses the shared Field recipe; the
// popup reuses the Select Surface/Menu shell (Select Component aliases, Selection System states, Surface
// border and Density spacing). Chips use the Select tag height and the Density chip type, with the Style
// row radius, so Ares chips are square and Helios chips are round.
//
// Motion. The popup enters from the input (fade, overlay scale and a short nudge away from the field,
// read from data-side) with the base duration and emphasized curve, and leaves faster and quieter (fade
// and scale, fast and standard). A new chip enters with a fade and a short scale from its center (fast,
// emphasized); a removed chip leaves at once so focus and the caret never wait on it. Option highlight and
// filtering never animate: keyboard travel and each keystroke must feel instant. The chevron turns with
// the fast standard curve, and pressed buttons use the shared press scale. Reduced motion keeps the popup
// and chip fades and drops every scale, nudge and turn.
//
// The local --_chip-* and --_popup-* aliases read existing Select, Density and Motion roles until the
// combobox Component aliases land; see the token request for the planned names.
export const comboboxStyles = [fieldStyles, css`
  :host {
    --_popup-padding: var(--sp-combobox-popup-padding);
    --_border-width: var(--sp-combobox-border-width);
    --_row: var(--sp-combobox-item-min-height);
    --_icon: var(--sp-combobox-icon-size);
    --_chip-height: var(--sp-combobox-chip-height);
    --_chip-padding-x: var(--sp-combobox-chip-padding-x);
    --_chip-gap: var(--sp-combobox-chip-gap);
    --_chip-radius: var(--sp-combobox-chip-radius);
    --_chip-font: var(--sp-combobox-chip-font-size);
    --_chip-line: var(--sp-combobox-chip-line-height);
    --_chip-background: var(--sp-combobox-chip-background);
    --_chip-border: var(--sp-combobox-chip-border);
    --_chip-scale-from: var(--sp-combobox-chip-scale-from);
    --_target: var(--sp-combobox-target-size);
    --_scale-from: var(--sp-motion-overlay-scale-from);
    --_nudge: var(--sp-prim-space-1);
    --_enter: ${motionDuration('base')};
    --_enter-ease: ${motionEasing('emphasized')};
    --_exit: ${motionDuration('fast')};
    --_exit-ease: ${motionEasing('standard')};
    --_quick: ${motionDuration('fast')};
    --_press: ${motionDuration('instant')};
  }
  .root { display: contents; }
  .label { cursor: default; }
  ui-combobox-input, ui-combobox-trigger, ui-combobox-clear, ui-combobox-chip-remove { display: contents; }
  .field {
    --_pad-y: min(var(--sp-field-padding-y), max(var(--sp-prim-space-0), calc((var(--_height) - var(--_line) - var(--_side) - var(--_bottom)) / 2)));
    cursor: text; padding-block: var(--_pad-y); padding-inline-end: var(--sp-prim-space-0);
  }
  .field[data-disabled] { cursor: not-allowed; }
  .control { min-inline-size: 0; text-overflow: ellipsis; }
  .control:read-only { cursor: default; }
  .start { color: var(--sp-color-foreground-muted); }
  .control ::slotted([slot='start']) { inline-size: var(--_icon); block-size: var(--_icon); }

  /* Square buttons inside the field: the toggle and clear. They fill the field height minus its frame. */
  .toggle, .clear {
    flex: none; display: flex; align-items: center; justify-content: center; position: relative;
    inline-size: calc(var(--_height) - var(--_side) - var(--_bottom)); block-size: calc(var(--_height) - var(--_side) - var(--_bottom));
    margin: calc(-1 * var(--_pad-y)) 0; padding: 0; border: 0; border-radius: var(--_radius); background: transparent; color: var(--sp-color-foreground-muted); font: inherit; cursor: pointer;
    transition: scale var(--_press) var(--_exit-ease), color var(--_press) var(--_exit-ease);
    -webkit-tap-highlight-color: transparent;
  }
  .field[data-multiple] .toggle, .field[data-multiple] .clear { align-self: flex-start; }
  .toggle:disabled, .clear:disabled { cursor: not-allowed; color: var(--sp-color-foreground-disabled); }
  .toggle:active:not(:disabled), .clear:active:not(:disabled) { scale: ${pressScale}; }
  @media (hover: hover) { .toggle:hover:not(:disabled), .clear:hover:not(:disabled) { color: var(--sp-color-foreground-default); } }
  .toggle:focus-visible, .clear:focus-visible { outline: var(--sp-field-focus-width) solid var(--sp-field-focus-color); outline-offset: calc(-1 * var(--sp-field-focus-width)); }
  /* Hit area: the field is shorter than the 44px target in every density, so each button grows a transparent layer. */
  .toggle::after, .clear::after { content: ''; position: absolute; inset: min(0px, calc((var(--_height) - var(--_side) - var(--_bottom) - var(--_target)) / 2)); }
  .glyph { display: block; inline-size: var(--_icon); block-size: var(--_icon); background: currentColor; mask-size: contain; mask-position: center; mask-repeat: no-repeat; }
  .arrow { mask-image: ${chevron}; transition: rotate var(--_quick) var(--_exit-ease); }
  .toggle[data-open] .arrow { rotate: 180deg; }
  .clear-icon, .remove-icon { mask-image: ${clear}; }
  ui-combobox-clear[hidden] { display: none; }

  /* Multiple: chips wrap inside the field, and one row of chips keeps the field height. */
  .field[data-multiple] {
    --_pad-y: max(var(--sp-prim-space-0), calc((var(--_height) - var(--_side) - var(--_bottom) - var(--_chip-height)) / 2));
    align-items: flex-start;
  }
  .field[data-multiple] .start { align-self: center; }
  .chips { display: flex; flex: 1; flex-wrap: wrap; align-items: center; gap: var(--_chip-gap); min-inline-size: 0; }
  .chips .control { flex: 1 0 calc(2 * var(--_target)); block-size: var(--_chip-height); }
  .chip {
    display: inline-flex; align-items: center; gap: var(--sp-prim-space-0-5); box-sizing: border-box; max-inline-size: 100%;
    block-size: var(--_chip-height); padding-inline-start: var(--_chip-padding-x); padding-inline-end: var(--sp-prim-space-0-5);
    border: var(--_border-width) solid var(--_chip-border); border-radius: var(--_chip-radius);
    background: var(--_chip-background); color: var(--sp-color-foreground-default);
    font-size: var(--_chip-font); line-height: var(--_chip-line); font-weight: var(--sp-font-weight-emphasis);
    overflow-wrap: anywhere; cursor: default;
    transition: opacity var(--_quick) var(--_enter-ease), scale var(--_quick) var(--_enter-ease);
  }
  @starting-style { .chip { opacity: 0; scale: var(--_chip-scale-from); } }
  .chip[data-disabled] { color: var(--sp-color-foreground-disabled); background: var(--sp-color-surface-disabled); }
  .chip-remove {
    flex: none; display: flex; align-items: center; justify-content: center; position: relative;
    --_remove: calc(var(--_chip-height) - 2 * var(--_border-width) - 2 * var(--sp-prim-space-0-5));
    inline-size: var(--_remove); block-size: var(--_remove);
    margin: 0; padding: 0; border: 0; border-radius: var(--_chip-radius); background: transparent; color: var(--sp-color-foreground-muted); cursor: pointer;
    transition: scale var(--_press) var(--_exit-ease), color var(--_press) var(--_exit-ease), background-color var(--_press) var(--_exit-ease);
    -webkit-tap-highlight-color: transparent;
  }
  .chip-remove .glyph { inline-size: var(--sp-field-icon-size-small); block-size: var(--sp-field-icon-size-small); }
  .chip-remove::after { content: ''; position: absolute; inset: min(0px, calc((var(--_remove) - var(--_target)) / 2)); }
  @media (hover: hover) { .chip-remove:hover:not(:disabled) { color: var(--sp-color-foreground-default); background: var(--sp-field-background-hover); } }
  .chip-remove:active:not(:disabled) { scale: ${pressScale}; }
  .chip-remove:focus-visible { outline: var(--sp-field-focus-width) solid var(--sp-field-focus-color); outline-offset: calc(-1 * var(--sp-field-focus-width)); }
  .chip-remove:disabled { cursor: not-allowed; }
  .chip:focus-visible, .chip[data-highlighted] { outline: var(--sp-field-focus-width) solid var(--sp-field-focus-color); outline-offset: calc(-1 * var(--_border-width)); }

  /* The popup. ui-sdk places it in the top layer and sets --anchor-width, --available-height and --transform-origin. */
  .popup {
    --_available: var(--available-height, 100vh);
    --_chrome: calc(2 * (var(--_popup-padding) + var(--_border-width)));
    box-sizing: border-box;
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
    font-weight: var(--sp-prim-font-weight-regular);
    line-height: var(--sp-select-line-height);
    box-shadow: ${elevationShadow('popover')};
    overflow: hidden;
    transform-origin: var(--transform-origin);
    transition: opacity var(--_enter) var(--_enter-ease), scale var(--_enter) var(--_enter-ease), translate var(--_enter) var(--_enter-ease);
  }
  .popup:focus { outline: none; }
  .popup[data-starting-style] { opacity: 0; scale: var(--_scale-from); }
  .popup[data-starting-style][data-side='bottom'] { translate: 0 calc(-1 * var(--_nudge)); }
  .popup[data-starting-style][data-side='top'] { translate: 0 var(--_nudge); }
  .popup[data-ending-style] { opacity: 0; scale: var(--_scale-from); transition-duration: var(--_exit); transition-timing-function: var(--_exit-ease); }
  .viewport {
    overflow: auto; overscroll-behavior: contain; min-block-size: 0; scroll-behavior: auto;
    max-block-size: min(var(--sp-select-viewport-max-height), calc(var(--_available) - var(--_chrome)));
  }
  .empty, .status { display: flex; align-items: center; gap: var(--sp-select-item-gap); min-block-size: var(--_row); padding: var(--sp-select-item-padding-y) var(--sp-select-item-padding-x); color: var(--sp-color-foreground-muted); }
  .empty:not([data-empty]), .empty[hidden], .empty[data-loading] { display: none; }

  /* Options, groups and separators. ui-sdk marks the highlighted option with data-highlighted. */
  ui-combobox-list { display: block; }
  ui-combobox-group { display: block; }
  ui-combobox-group[hidden], ui-combobox-separator[hidden], .item[hidden] { display: none; }
  .group-label { display: block; padding: var(--sp-select-item-padding-y) var(--sp-select-item-padding-x); font-weight: var(--sp-font-weight-emphasis); color: var(--sp-color-foreground-muted); }
  .separator { display: block; padding-block: var(--_popup-padding); }
  .separator::before { content: ''; display: block; border-block-start: var(--_border-width) solid var(--sp-color-border-subtle); }
  .item {
    display: flex; align-items: center; gap: var(--sp-select-item-gap); box-sizing: border-box;
    min-block-size: var(--_row); padding: var(--sp-select-item-padding-y) var(--sp-select-item-padding-x);
    border-radius: var(--sp-select-item-radius); color: var(--sp-color-foreground-default); font: inherit; cursor: default;
  }
  .item-start { display: flex; flex: none; }
  .item-start ::slotted(*), .item-start > * { inline-size: var(--_icon); block-size: var(--_icon); }
  .item-content { flex: 1; min-inline-size: 0; overflow-wrap: anywhere; }
  .item-label { display: block; }
  .item-label mark { background: transparent; color: inherit; font-weight: var(--sp-font-weight-emphasis); text-decoration: underline; text-underline-offset: var(--sp-prim-space-0-5); }
  .item-description { display: block; font-size: var(--sp-font-size-body-small); color: var(--sp-color-foreground-muted); }
  .check { flex: none; display: block; inline-size: var(--_icon); block-size: var(--_icon); background: currentColor; mask-image: ${check}; mask-size: contain; mask-position: center; mask-repeat: no-repeat; visibility: hidden; }
  .item[data-selected] .check { visibility: visible; }
  .item[data-selected]:not([data-highlighted]) { color: var(--sp-color-system-text); }
  .item[data-highlighted] {
    background: var(--sp-select-item-active-background); color: var(--sp-select-item-active-foreground);
    outline: var(--_border-width) solid var(--sp-field-focus-color); outline-offset: calc(-1 * var(--_border-width));
  }
  .item[data-highlighted] .item-description { color: inherit; }
  .item[data-disabled] { color: var(--sp-color-foreground-disabled); }
  .item[data-disabled] .item-description { color: inherit; }
  [hidden] { display: none; }

  @media (prefers-reduced-motion: reduce) {
    .popup { transition-property: opacity; }
    .popup:is([data-starting-style], [data-ending-style]) { scale: none; translate: none; }
    .chip { transition-property: opacity; }
    @starting-style { .chip { scale: none; } }
    .arrow { transition: none; }
    .toggle, .clear, .chip-remove { transition-property: color, background-color; }
    .toggle:active:not(:disabled), .clear:active:not(:disabled), .chip-remove:active:not(:disabled) { scale: none; }
  }

  @media (forced-colors: active) {
    .popup { background: Canvas; color: CanvasText; border-color: CanvasText; box-shadow: none; }
    .field { forced-color-adjust: none; background: Canvas; color: CanvasText; border-color: CanvasText; box-shadow: none; }
    .field[data-disabled] { color: GrayText; border-color: GrayText; }
    .control { color: CanvasText; }
    .control:disabled { color: GrayText; }
    .field[data-invalid] { border-color: CanvasText; }
    .toggle, .clear, .chip-remove { color: ButtonText; }
    .toggle:disabled, .clear:disabled, .chip-remove:disabled { color: GrayText; }
    .chip { background: Canvas; color: CanvasText; border-color: CanvasText; }
    .chip[data-disabled] { color: GrayText; border-color: GrayText; }
    .glyph { forced-color-adjust: none; background: currentColor; }
    .item { color: CanvasText; }
    .item[data-highlighted] { forced-color-adjust: none; background: Highlight; color: HighlightText; outline-color: Highlight; }
    .item[data-selected]:not([data-highlighted]) { color: CanvasText; }
    .item[data-disabled] { color: GrayText; }
    .item-label mark { color: inherit; }
    .check { forced-color-adjust: none; background: currentColor; }
  }
`];
