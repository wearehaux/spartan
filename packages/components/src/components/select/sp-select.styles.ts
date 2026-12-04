import { css, unsafeCSS } from 'lit';
import { fieldStyles } from '../shared/field.styles.js';
import { elevationShadow } from '../shared/elevation.js';
import { motionDuration, motionEasing } from '../shared/motion.js';

const chevron = unsafeCSS(`url("${new URL('./assets/chevron-down.svg', import.meta.url).href}")`);
const clear = unsafeCSS(`url("${new URL('./assets/clear.svg', import.meta.url).href}")`);
const check = unsafeCSS(`url("${new URL('../checkbox/assets/check.svg', import.meta.url).href}")`);

// Select. One shadow root holds the field, the trigger, the popup and every option, because ui-sdk parts
// bind to their owner through DOM ancestry. The trigger reuses the shared Field recipe. The popup is a
// Surface/Menu shell: it consumes the Select Component aliases (Menu item rows, Selection System
// states, Surface border and Density spacing). ui-sdk places the popup in the top layer and sets
// --anchor-width and --available-height on it; the popup keeps the browser popover chrome, so the
// surface is drawn here. The popup enters from the trigger (fade, overlay scale and a short nudge away from
// the trigger) with the Motion base duration and emphasized curve, and leaves faster and quieter (fade and
// scale, fast and standard). The chevron turns with the fast duration. Highlight changes never animate,
// because keyboard and pointer highlight share one attribute. Reduced motion keeps the fade only.
export const selectStyles = [fieldStyles, css`
  :host {
    --_popup-padding: var(--sp-select-popup-padding);
    --_border-width: var(--sp-select-border-width);
    --_row: var(--sp-select-item-min-height);
    --_icon: var(--sp-select-icon-size);
    --_scale-from: var(--sp-motion-overlay-scale-from);
    --_nudge: var(--sp-prim-space-1);
    --_enter: ${motionDuration('base')};
    --_enter-ease: ${motionEasing('emphasized')};
    --_exit: ${motionDuration('fast')};
    --_exit-ease: ${motionEasing('standard')};
  }
  .root { display: contents; }
  .label { cursor: default; }
  .field { padding: 0; position: relative; }
  .trigger { display: contents; }
  .control {
    display: flex; align-items: center; gap: var(--sp-field-gap); text-align: start; cursor: pointer;
    min-block-size: calc(var(--_height) - var(--_side) - var(--_bottom));
    padding-inline: var(--_padding-x);
    padding-block: min(var(--sp-field-padding-y), max(var(--sp-prim-space-0), calc((var(--_height) - var(--_line) - var(--_side) - var(--_bottom)) / 2)));
  }
  .value { flex: 1; min-inline-size: 0; overflow-wrap: anywhere; }
  .value[data-placeholder] { color: var(--sp-color-foreground-muted); }
  .control .arrow { flex: none; display: block; inline-size: var(--sp-field-icon-size); block-size: var(--sp-field-icon-size); background: currentColor; mask-image: ${chevron}; mask-size: contain; mask-position: center; mask-repeat: no-repeat; }
  .control .arrow { transition: rotate var(--_exit) var(--_exit-ease); }
  :is(.trigger[data-open], .control[data-open]) .arrow { rotate: 180deg; }
  .field[data-readonly] .control { cursor: default; }
  .field[data-disabled] .control { cursor: not-allowed; }
  .clear {
    flex: none; margin-inline-end: var(--_padding-x); border: 0; background: transparent; color: inherit; font: inherit; cursor: pointer;
    min-inline-size: var(--sp-field-height-small); min-block-size: var(--sp-field-height-small);
  }
  .clear-icon { display: block; inline-size: var(--_icon); block-size: var(--_icon); background: currentColor; mask-image: ${clear}; mask-size: contain; mask-repeat: no-repeat; mask-position: center; margin-inline: auto; }
  .control ::slotted([slot='start']) { inline-size: var(--sp-field-icon-size); block-size: var(--sp-field-icon-size); }

  /* The popup. Its content cannot grow past the room ui-sdk reports, and the scroll rows take their share. */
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
  /* The first frame snaps to the start state, so data-side arriving during it never plays a reverse nudge. */
  .popup[data-starting-style] { opacity: 0; scale: var(--_scale-from); transition: none; }
  .popup[data-starting-style][data-side='bottom'] { translate: 0 calc(-1 * var(--_nudge)); }
  .popup[data-starting-style][data-side='top'] { translate: 0 var(--_nudge); }
  .popup[data-starting-style][data-side='left'] { translate: var(--_nudge) 0; }
  .popup[data-starting-style][data-side='right'] { translate: calc(-1 * var(--_nudge)) 0; }
  .popup[data-ending-style] { opacity: 0; scale: var(--_scale-from); transition-duration: var(--_exit); transition-timing-function: var(--_exit-ease); }
  .viewport {
    overflow: auto; overscroll-behavior: contain; min-block-size: 0; scroll-behavior: auto;
    max-block-size: min(var(--sp-select-viewport-max-height), calc(var(--_available) - var(--_chrome)));
  }
  .popup[data-overflow] .viewport {
    max-block-size: min(var(--sp-select-viewport-max-height), calc(var(--_available) - var(--_chrome) - 2 * var(--_row)));
  }
  .scroll { display: flex; align-items: center; justify-content: center; inline-size: 100%; block-size: var(--_row); padding: 0; border: 0; background: transparent; color: inherit; cursor: pointer; }
  .scroll:disabled { color: var(--sp-color-foreground-disabled); cursor: default; }
  .scroll .arrow { display: block; inline-size: var(--_icon); block-size: var(--_icon); background: currentColor; mask-image: ${chevron}; mask-size: contain; mask-position: center; mask-repeat: no-repeat; }
  .scroll.up .arrow { transform: rotate(180deg); }
  .empty { padding: var(--sp-select-item-padding-y) var(--sp-select-item-padding-x); color: var(--sp-color-foreground-muted); }

  /* Options, groups and separators. ui-sdk marks the highlighted option with data-highlighted. */
  ui-select-list { display: block; }
  ui-select-group { display: block; }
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
    .popup[data-starting-style], .popup[data-ending-style] { scale: none; translate: none; }
    .control .arrow { transition: none; }
  }
  @media (forced-colors: active) {
    .popup { background: Canvas; color: CanvasText; border-color: CanvasText; box-shadow: none; }
    .control { forced-color-adjust: none; color: CanvasText; }
    .field { forced-color-adjust: none; background: Canvas; border-color: CanvasText; box-shadow: none; }
    .field[data-disabled] { color: GrayText; border-color: GrayText; }
    .control:disabled { color: GrayText; }
    .field[data-invalid] { border-color: CanvasText; }
    .clear, .scroll { color: ButtonText; background: ButtonFace; }
    .scroll:disabled { color: GrayText; }
    .item { color: CanvasText; }
    .item[data-highlighted] { forced-color-adjust: none; background: Highlight; color: HighlightText; outline-color: Highlight; }
    .item[data-selected]:not([data-highlighted]) { color: CanvasText; }
    .item[data-disabled] { color: GrayText; }
    .check { forced-color-adjust: none; background: currentColor; }
  }
`];
