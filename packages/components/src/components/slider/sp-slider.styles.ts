import { css } from 'lit';
import { elevationShadow } from '../shared/elevation.js';

/*
 * Slider metrics are local aliases of existing tokens (see the token request in the Batch 2 notes):
 * track thickness and thumb size per size, a 44px press target, and the Style selection radius.
 * Direction: horizontal positions use logical properties, so right to left mirrors the scale.
 */
export const sliderStyles = css`
  :host { --_track: var(--sp-prim-space-optical-6); --_thumb: var(--sp-prim-space-5); --_target: var(--sp-checkbox-target-size); --_length: calc(var(--sp-prim-space-16) * 3); --_gap: var(--sp-density-control-gap); --_radius: var(--sp-switch-radius); --_fill: var(--sp-selection-background-checked); --_fill-hover: var(--sp-selection-background-hover); --_fill-active: var(--sp-selection-background-active); --_rail: var(--sp-selection-track); --_edge: var(--sp-color-border-default); --_thumb-fill: var(--sp-switch-thumb-color); display: block; min-inline-size: 0; max-inline-size: 100%; color: var(--sp-color-foreground-default); font-family: var(--sp-type-body-family), sans-serif; }
  :host([size=sm]) { --_track: var(--sp-prim-space-1); --_thumb: var(--sp-prim-space-4); }
  :host([size=lg]) { --_track: var(--sp-prim-space-2); --_thumb: var(--sp-prim-space-6); }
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
  .tick { position: absolute; inline-size: var(--sp-prim-space-0-5); block-size: var(--sp-prim-space-0-5); inset-block-start: 50%; inset-inline-start: var(--_p); margin-inline-start: calc(var(--sp-prim-space-0-5) / -2); margin-block-start: calc(var(--sp-prim-space-0-5) / -2); border-radius: 100%; background: var(--sp-color-foreground-muted); pointer-events: none; }
  .tick[data-active] { background: var(--sp-selection-foreground-checked); }
  :host([orientation=vertical]) .tick { inset-block-start: auto; inset-block-end: var(--_p); inset-inline-start: 50%; margin-block-start: 0; margin-block-end: calc(var(--sp-prim-space-0-5) / -2); }
  ui-slider-thumb { display: block; inline-size: var(--_thumb); block-size: var(--_thumb); border-radius: min(var(--_radius), calc(var(--_thumb) / 2)); background: var(--_thumb-fill); border: var(--sp-border-width-emphasis) solid var(--_fill); box-shadow: ${elevationShadow('field')}; cursor: pointer; }
  ui-slider-thumb:has(:focus-visible) { outline: var(--sp-button-focus-width) solid var(--sp-selection-focus-color); outline-offset: var(--sp-button-focus-offset); }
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
