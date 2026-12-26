import { css } from 'lit';
import { elevationShadow } from '../shared/elevation.js';
import { motionDuration, motionEasing, pressScale } from '../shared/motion.js';

/*
 * Slider metrics are Slider Component tokens: track thickness and thumb size per size, a 44px press target,
 * the Style selection radius, the System selection colors and focus, and the shared raised-control elevation
 * on the thumb. Direction: horizontal positions use logical properties, so right to left mirrors the scale.
 * Motion: only the thumb scale animates (fast duration, standard curve). A fine pointer hovering the thumb
 * grows it to 1.1, and a pointer press that grabs it presses that size by the Motion press scale. The thumb
 * position and the range fill never transition, so dragging and arrow keys stay direct, and a keyboard
 * change does not scale the thumb. Reduced motion removes the scale.
 */
export const sliderStyles = css`
  :host { --_track: var(--sp-slider-track-size-base); --_thumb: var(--sp-slider-thumb-size-base); --_target: var(--sp-slider-target-size); --_length: var(--sp-slider-length-vertical); --_gap: var(--sp-slider-gap); --_radius: var(--sp-slider-radius); --_fill: var(--sp-slider-range-background); --_fill-hover: var(--sp-slider-range-background-hover); --_fill-active: var(--sp-slider-range-background-active); --_rail: var(--sp-slider-track-background); --_edge: var(--sp-slider-track-border-color); --_thumb-fill: var(--sp-slider-thumb-background); display: block; min-inline-size: 0; max-inline-size: 100%; color: var(--sp-color-foreground-default); font-family: var(--sp-type-body-family), sans-serif; }
  :host([size=sm]) { --_track: var(--sp-slider-track-size-sm); --_thumb: var(--sp-slider-thumb-size-sm); }
  :host([size=lg]) { --_track: var(--sp-slider-track-size-lg); --_thumb: var(--sp-slider-thumb-size-lg); }
  :host([orientation=vertical]) { display: inline-block; block-size: var(--_length); }
  :host([hidden]), [hidden] { display: none; }
  * { box-sizing: border-box; }
  .shell { display: contents; }
  ui-slider { display: flex; flex-direction: column; gap: var(--_gap); min-inline-size: 0; inline-size: 100%; }
  :host([orientation=vertical]) ui-slider { block-size: 100%; inline-size: auto; align-items: flex-start; }
  .header { display: flex; align-items: baseline; justify-content: space-between; gap: var(--_gap); min-inline-size: 0; }
  .label { min-inline-size: 0; font-family: var(--sp-type-label-family), sans-serif; font-size: var(--sp-type-label-size); line-height: var(--sp-type-label-line-height); font-weight: var(--sp-type-label-weight); letter-spacing: var(--sp-type-label-letter-spacing); overflow-wrap: anywhere; }
  .value { display: block; margin-inline-start: auto; color: var(--sp-color-foreground-muted); font-family: var(--sp-type-label-family), sans-serif; font-size: var(--sp-type-label-size); line-height: var(--sp-type-label-line-height); font-weight: var(--sp-font-weight-body); font-variant-numeric: tabular-nums; }
  .body { display: flex; align-items: center; gap: var(--_gap); min-inline-size: 0; }
  :host([orientation=vertical]) .body { flex: 1 1 0; flex-direction: column; align-self: stretch; align-items: flex-start; min-block-size: 0; }
  .rail { display: flex; flex: 1; flex-direction: column; min-inline-size: 0; }
  :host([orientation=vertical]) .rail { flex-direction: row; align-self: stretch; min-block-size: 0; }
  .edge { display: inline-flex; flex: none; align-items: center; justify-content: center; color: var(--sp-color-foreground-muted); }
  ::slotted([slot=start]), ::slotted([slot=end]) { display: block; inline-size: var(--sp-density-control-icon-size-base); block-size: var(--sp-density-control-icon-size-base); }
  ui-slider-control { position: relative; display: flex; flex: none; align-items: center; min-inline-size: 0; block-size: var(--_target); padding-inline: calc(var(--_thumb) / 2); cursor: pointer; touch-action: none; user-select: none; }
  :host([orientation=vertical]) ui-slider-control { flex: none; flex-direction: column; align-self: stretch; inline-size: var(--_target); block-size: auto; min-block-size: 0; padding-inline: 0; padding-block: calc(var(--_thumb) / 2); justify-content: center; }
  ui-slider-track { position: relative; display: block; flex: 1; block-size: var(--_track); border-radius: min(var(--_radius), calc(var(--_track) / 2)); background: var(--_rail); box-shadow: inset 0 0 0 var(--sp-border-width-default) var(--_edge); }
  :host([orientation=vertical]) ui-slider-track { inline-size: var(--_track); block-size: 100%; flex: 1; }
  ui-slider-indicator { border-radius: inherit; background: var(--_fill); }
  .tick { position: absolute; inline-size: var(--sp-slider-mark-size); block-size: var(--sp-slider-mark-size); inset-block-start: 50%; inset-inline-start: var(--_p); margin-inline-start: calc(var(--sp-slider-mark-size) / -2); margin-block-start: calc(var(--sp-slider-mark-size) / -2); border-radius: 100%; background: var(--sp-color-foreground-muted); pointer-events: none; }
  .tick[data-active] { background: var(--sp-selection-foreground-checked); }
  :host([orientation=vertical]) .tick { inset-block-start: auto; inset-block-end: var(--_p); inset-inline-start: 50%; margin-block-start: 0; margin-block-end: calc(var(--sp-slider-mark-size) / -2); }
  ui-slider-thumb { display: block; inline-size: var(--_thumb); block-size: var(--_thumb); border-radius: min(var(--_radius), calc(var(--_thumb) / 2)); background: var(--_thumb-fill); border: var(--sp-border-width-emphasis) solid var(--_fill); box-shadow: ${elevationShadow('raised')}; cursor: pointer; --_thumb-scale: 1; transition: scale ${motionDuration('fast')} ${motionEasing('standard')}; }
  ui-slider-thumb:has(:focus-visible) { outline: var(--sp-slider-focus-width) solid var(--sp-slider-focus-color); outline-offset: var(--sp-slider-focus-offset); }
  .mark-labels { position: relative; block-size: var(--sp-type-body-small-line-height); margin-inline: calc(var(--_thumb) / 2); font-family: var(--sp-type-body-small-family), sans-serif; font-size: var(--sp-type-body-small-size); line-height: var(--sp-type-body-small-line-height); color: var(--sp-color-foreground-muted); }
  .mark-label { position: absolute; inset-inline-start: var(--_p); inline-size: 0; display: flex; justify-content: center; white-space: nowrap; }
  :host([orientation=vertical]) .mark-labels { display: grid; justify-items: start; block-size: auto; margin-inline: 0; margin-block: calc(var(--_thumb) / 2); padding-inline-start: var(--_gap); }
  :host([orientation=vertical]) .mark-label { grid-area: 1 / 1; position: relative; inset-inline-start: auto; inset-block-end: var(--_p); align-self: end; inline-size: auto; translate: 0 50%; }
  .message { font-family: var(--sp-type-body-small-family), sans-serif; font-size: var(--sp-type-body-small-size); line-height: var(--sp-type-body-small-line-height); letter-spacing: var(--sp-type-body-small-letter-spacing); color: var(--sp-color-foreground-muted); overflow-wrap: anywhere; }
  .error { color: var(--sp-color-danger-text); }
  @media (hover: hover) {
    ui-slider:not([data-disabled]):not([data-read-only]) ui-slider-control:hover ui-slider-indicator { background: var(--_fill-hover); }
    ui-slider:not([data-disabled]):not([data-read-only]) ui-slider-control:hover ui-slider-thumb { border-color: var(--_fill-hover); }
  }
  ui-slider-thumb[data-dragging] { border-color: var(--_fill-active); }
  ui-slider[data-dragging] ui-slider-indicator { background: var(--_fill-active); }
  ui-slider[data-invalid] ui-slider-thumb { border-color: var(--sp-color-danger-default); }
  ui-slider[data-invalid] ui-slider-indicator { background: var(--sp-color-danger-default); }
  ui-slider[data-read-only] ui-slider-control, ui-slider[data-read-only] ui-slider-thumb { cursor: default; }
  ui-slider[data-disabled] { color: var(--sp-color-foreground-disabled); }
  ui-slider[data-disabled] .value, ui-slider[data-disabled] .edge, ui-slider[data-disabled] .mark-labels, ui-slider[data-disabled] .message { color: var(--sp-color-foreground-disabled); }
  ui-slider[data-disabled] ui-slider-control, ui-slider[data-disabled] ui-slider-thumb { cursor: not-allowed; }
  ui-slider[data-disabled] ui-slider-track { background: var(--sp-color-surface-disabled); box-shadow: inset 0 0 0 var(--sp-border-width-default) var(--sp-color-foreground-disabled); }
  ui-slider[data-disabled] ui-slider-indicator { background: var(--sp-color-foreground-disabled); }
  ui-slider[data-disabled] ui-slider-thumb { background: var(--sp-color-surface-disabled); border-color: var(--sp-color-foreground-disabled); }
  @media (prefers-reduced-motion: no-preference) {
    @media (hover: hover) and (pointer: fine) {
      ui-slider:not([data-disabled]):not([data-read-only]) ui-slider-thumb:hover { --_thumb-scale: 1.1; scale: var(--_thumb-scale); }
    }
    ui-slider:not([data-disabled]):not([data-read-only]) ui-slider-control:active ui-slider-thumb[data-dragging] { scale: calc(var(--_thumb-scale) * ${pressScale}); }
  }
  @media (forced-colors: active) {
    ui-slider-track, ui-slider-thumb, ui-slider-indicator { forced-color-adjust: none; }
    ui-slider-track { background: Canvas; box-shadow: inset 0 0 0 var(--sp-border-width-default) CanvasText; }
    ui-slider-indicator { background: Highlight; }
    ui-slider-thumb { background: Canvas; border-color: Highlight; }
    .tick { background: CanvasText; }
    ui-slider-thumb:has(:focus-visible) { outline-color: Highlight; }
    ui-slider[data-disabled] ui-slider-track { background: Canvas; box-shadow: inset 0 0 0 var(--sp-border-width-default) GrayText; }
    ui-slider[data-disabled] ui-slider-indicator { background: GrayText; }
    ui-slider[data-disabled] ui-slider-thumb { background: Canvas; border-color: GrayText; }
  }
`;
