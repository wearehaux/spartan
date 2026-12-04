import { css } from 'lit';
import { fieldStyles } from '../shared/field.styles.js';
import { elevationShadow } from '../shared/elevation.js';
import { motionDuration, motionEasing } from '../shared/motion.js';
import { calendarPartStyles } from '../calendar/calendar-parts.styles.js';

// Date Picker. One shadow root holds the field, the inputs, the trigger, the popup and the calendar,
// because ui-sdk parts bind to their root through DOM ancestry. The field reuses the shared Field recipe
// and the calendar reuses the Calendar anatomy. The popup is a Surface: Surface border and fill, the
// Menu radius, the popover Elevation and the Select popup padding.
// Motion: the popup enters from the field (fade, overlay scale and a short nudge away from the field, from
// var(--transform-origin)) with the base duration and emphasized curve, and leaves with the fast duration
// and standard curve. Month turns follow the Calendar rules. Reduced motion keeps the fade only.
// Locals that switch to Date Picker Component tokens once the lead folds them in (token request b5):
// --_popup-padding (date-picker/popup-padding), --_preset-* (date-picker/preset-*), --_trigger (date-picker/trigger-size).
export const datePickerStyles = [fieldStyles, calendarPartStyles, css`
  :host {
    --_popup-padding: var(--sp-date-picker-popup-padding);
    --_border-width: var(--sp-surface-border-width);
    --_scale-from: var(--sp-motion-overlay-scale-from);
    --_nudge: var(--sp-prim-space-1);
    --_enter: ${motionDuration('base')};
    --_enter-ease: ${motionEasing('emphasized')};
    --_exit: ${motionDuration('fast')};
    --_exit-ease: ${motionEasing('standard')};
    --_preset-row: var(--sp-date-picker-preset-height);
    --_preset-background: var(--sp-date-picker-preset-selected-background);
    --_preset-foreground: var(--sp-date-picker-preset-selected-foreground);
  }
  .root { display: contents; }
  .label { cursor: default; }
  .field { padding-inline-end: 0; }
  .input { display: contents; }
  .control { text-overflow: ellipsis; }
  .control:read-only { cursor: default; }
  .field[data-mode='range'] .control { flex: 0 1 auto; field-sizing: content; min-inline-size: 0; }
  .field[data-mode='range'] .end { margin-inline-start: auto; }
  .separator { flex: none; color: var(--sp-color-foreground-muted); }
  .end { display: flex; flex: none; align-items: center; align-self: stretch; }
  .end > ui-date-picker-clear, .end > ui-date-picker-trigger { display: contents; }
  .trigger, .clear {
    display: inline-flex; align-items: center; justify-content: center; flex: none; box-sizing: border-box;
    inline-size: calc(var(--_height) - var(--_side) - var(--_bottom)); block-size: 100%; padding: 0; margin: 0;
    border: 0; border-radius: var(--_radius); background: transparent; color: var(--sp-color-foreground-muted); font: inherit; cursor: pointer;
  }
  .trigger .glyph, .clear .glyph { inline-size: var(--_icon); block-size: var(--_icon); display: block; }
  .clear[data-empty], ui-date-picker-clear[data-empty] .clear { display: none; }
  @media (hover: hover) { .trigger:hover:not(:disabled), .clear:hover:not(:disabled) { color: var(--sp-color-foreground-default); } }
  .trigger:focus-visible, .clear:focus-visible { outline: var(--sp-field-focus-width) solid var(--sp-field-focus-color); outline-offset: calc(-1 * var(--sp-field-focus-width)); }
  .trigger:disabled, .clear:disabled { color: var(--sp-color-foreground-disabled); cursor: not-allowed; }
  .field[data-readonly] .trigger { cursor: default; }
  .hint { position: absolute; inline-size: 2px; block-size: 2px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

  .popup {
    box-sizing: border-box;
    max-inline-size: calc(100vw - 2 * var(--sp-select-popup-gap));
    max-block-size: var(--available-height, 100vh);
    margin: 0;
    padding: var(--_popup-padding);
    border: var(--_border-width) solid var(--sp-surface-border);
    border-radius: var(--sp-menu-radius);
    background: var(--sp-surface-background);
    color: var(--sp-color-foreground-default);
    box-shadow: ${elevationShadow('popover')};
    overflow: auto;
    overscroll-behavior: contain;
    transform-origin: var(--transform-origin);
    transition: opacity var(--_enter) var(--_enter-ease), scale var(--_enter) var(--_enter-ease), translate var(--_enter) var(--_enter-ease);
  }
  .popup:focus { outline: none; }
  .popup[data-starting-style] { opacity: 0; scale: var(--_scale-from); }
  .popup[data-starting-style][data-side='bottom'] { translate: 0 calc(-1 * var(--_nudge)); }
  .popup[data-starting-style][data-side='top'] { translate: 0 var(--_nudge); }
  .popup[data-starting-style][data-side='left'] { translate: var(--_nudge) 0; }
  .popup[data-starting-style][data-side='right'] { translate: calc(-1 * var(--_nudge)) 0; }
  .popup[data-ending-style] { opacity: 0; scale: var(--_scale-from); transition-duration: var(--_exit); transition-timing-function: var(--_exit-ease); }
  .panel { display: flex; flex-wrap: wrap; align-items: flex-start; gap: var(--sp-density-space-3); }
  .presets { display: grid; align-content: start; gap: var(--sp-prim-space-0-5); min-inline-size: 0; flex: 1 1 auto; max-inline-size: 100%; }
  .presets[hidden] { display: none; }
  .preset-part { display: contents; }
  .preset {
    display: flex; align-items: center; box-sizing: border-box; inline-size: 100%; min-block-size: var(--_preset-row);
    padding: 0 var(--sp-density-control-padding-x-small); margin: 0; border: 0; border-radius: var(--sp-style-button-radius);
    background: transparent; color: var(--sp-color-foreground-default); font: inherit; font-size: var(--sp-density-control-font-size-small);
    line-height: var(--sp-density-control-line-height-small); text-align: start; white-space: nowrap; cursor: pointer;
  }
  @media (hover: hover) { .preset:hover:not(:disabled) { background: var(--sp-style-button-ghost-background-hover); color: var(--sp-style-button-ghost-foreground-hover); } }
  .preset[data-selected], .preset-part[data-selected] .preset { background: var(--_preset-background); color: var(--_preset-foreground); font-weight: var(--sp-font-weight-emphasis); }
  .preset:focus-visible { outline: var(--sp-field-focus-width) solid var(--sp-selection-focus-color); outline-offset: calc(-1 * var(--sp-field-focus-width)); }
  .preset:disabled { color: var(--sp-color-foreground-disabled); cursor: not-allowed; }
  .calendar { flex: none; }
  [hidden] { display: none; }

  @media (prefers-reduced-motion: reduce) {
    .popup { transition-property: opacity; }
    .popup[data-starting-style], .popup[data-ending-style] { scale: none; translate: none; }
  }
  @media (forced-colors: active) {
    .popup { background: Canvas; color: CanvasText; border-color: CanvasText; box-shadow: none; }
    .field { forced-color-adjust: none; background: Canvas; color: CanvasText; border-color: CanvasText; box-shadow: none; }
    .field[data-disabled] { color: GrayText; border-color: GrayText; }
    .trigger, .clear { forced-color-adjust: none; color: ButtonText; background: ButtonFace; }
    .trigger:disabled, .clear:disabled, .preset:disabled { color: GrayText; }
    .preset { forced-color-adjust: none; color: ButtonText; background: ButtonFace; }
    .preset[data-selected], .preset-part[data-selected] .preset { background: Highlight; color: HighlightText; }
    .trigger:focus-visible, .clear:focus-visible, .preset:focus-visible { outline-color: Highlight; }
  }
`];
