import { css } from 'lit';
import { durationOf, motionDuration, motionEasing, pressScale } from '../shared/motion.js';

// Stepper. A progress indicator and navigator: an ordered list of steps joined by connectors. Sizes, type,
// colors, focus and duration are Stepper Component tokens over the Density, Semantic and System roles, so
// Relaxed and Compact change the indicator, gaps and type. The Style
// collection owns the indicator shape through the Button radius (Atlas 8, Selene 12, Helios pill, Ares 0).
// Color owners follow the component tree: the current step uses System selection roles, which follow Primary
// (and so the Brand hue); complete and error are Semantic status roles; everything else is Semantic
// foreground, border and surface. Layout uses logical properties, so `dir="rtl"` mirrors the connectors
// and the order of steps. The step hit area is enlarged to the shared minimum target (44px) with a pseudo-element, so the
// visible step stays compact. Motion: a status change recolors the indicator, label and connector over the
// Stepper duration on the standard curve. A pressable step tints over the Motion instant duration on hover
// (fine pointers only) and press, and its indicator presses down to the shared press scale. Reduced motion
// drops the press scale and the color transitions; the colors still change.
export const stepperStyles = css`
  :host {
    --_indicator: var(--sp-stepper-indicator-size-md);
    --_indicator-border-width: var(--sp-stepper-indicator-border-width);
    --_font: var(--sp-stepper-font-size-md);
    --_line: var(--sp-stepper-line-height-md);
    --_weight: var(--sp-stepper-weight-md);
    --_meta-font: var(--sp-stepper-meta-font-size);
    --_meta-line: var(--sp-stepper-meta-line-height);
    --_desc-font: var(--sp-stepper-description-font-size-md);
    --_desc-line: var(--sp-stepper-description-line-height-md);
    --_gap: var(--sp-stepper-gap);
    --_text-gap: var(--sp-stepper-text-gap);
    --_pad-x: var(--sp-stepper-padding-x);
    --_pad-y: var(--sp-stepper-padding-y);
    --_step-gap: var(--sp-stepper-step-gap);
    --_nav-gap: var(--sp-stepper-nav-gap);
    --_summary-gap: var(--sp-stepper-summary-gap);
    --_connector-width: var(--sp-stepper-connector-width);
    --_connector-gap: var(--sp-stepper-connector-gap);
    --_connector-min: var(--sp-stepper-connector-min-length);
    --_target: var(--sp-size-min-target);
    --_radius: var(--sp-stepper-indicator-radius);
    --_focus-radius: var(--sp-stepper-focus-radius);
    --_focus-color: var(--sp-stepper-focus-color);
    --_focus-width: var(--sp-stepper-focus-width);
    --_focus-offset: var(--sp-stepper-focus-offset);
    --_halo-width: var(--sp-stepper-halo-width);
    --_halo-offset: var(--sp-stepper-halo-offset);
    --_hover: var(--sp-stepper-hover-background);
    --_pressed: var(--sp-stepper-pressed-background);
    --_text: var(--sp-stepper-foreground);
    --_muted: var(--sp-stepper-muted-foreground);
    --_disabled: var(--sp-stepper-disabled-foreground);
    --_rail: var(--sp-stepper-connector-color);
    --_rail-done: var(--sp-stepper-connector-color-complete);
    --_duration: ${durationOf('--sp-stepper-duration')};
    --_ease: ${motionEasing('standard')};

    display: block;
    min-inline-size: 0;
    color: var(--_text);
    font-family: var(--sp-font-family-body), system-ui, sans-serif;
  }

  :host([hidden]) { display: none; }
  :host([size='sm']) {
    --_indicator: var(--sp-stepper-indicator-size-sm);
    --_font: var(--sp-stepper-font-size-sm);
    --_line: var(--sp-stepper-line-height-sm);
    --_weight: var(--sp-stepper-weight-sm);
    --_meta-font: var(--sp-stepper-meta-font-size);
    --_desc-font: var(--sp-stepper-description-font-size-sm);
    --_desc-line: var(--sp-stepper-description-line-height-sm);
  }

  * { box-sizing: border-box; }

  nav { display: flex; flex-direction: column; gap: var(--_nav-gap); min-inline-size: 0; }

  ol { display: flex; margin: 0; padding: 0; list-style: none; min-inline-size: 0; }

  li { position: relative; min-inline-size: 0; margin: 0; padding: 0; }

  /* The step is a button when it can be pressed and a plain block when it cannot. Both lay out alike. */
  .step {
    position: relative;
    display: flex;
    gap: var(--_gap);
    min-inline-size: 0;
    margin: 0;
    padding-block: var(--_pad-y);
    padding-inline: var(--_pad-x);
    border: 0;
    border-radius: var(--_radius);
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: start;
    -webkit-tap-highlight-color: transparent;
  }
  button.step { appearance: none; cursor: pointer; }

  /* The visible step stays compact; this extends the pressable area to the target size. */
  button.step::after {
    content: '';
    position: absolute;
    inset-inline: 0;
    inset-block-start: 50%;
    block-size: max(100%, var(--_target));
    translate: 0 -50%;
  }

  button.step:focus-visible, div.step:focus-visible { outline: var(--_focus-width) solid var(--_focus-color); outline-offset: var(--_focus-offset); border-radius: var(--_focus-radius); }
  @media (hover: hover) and (pointer: fine) {
    button.step:hover:not([aria-disabled='true']) { background: var(--_hover); }
  }
  button.step:active:not([aria-disabled='true']) { background: var(--_pressed); }
  button.step[aria-disabled='true'] { cursor: not-allowed; }

  /* The indicator is decorative. Its number or glyph repeats what the text says. */
  .indicator {
    --_fill: transparent;
    --_ink: var(--_muted);
    --_edge: var(--sp-stepper-upcoming-border);

    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    inline-size: var(--_indicator);
    block-size: var(--_indicator);
    border: var(--_indicator-border-width) solid var(--_edge);
    border-radius: var(--_radius);
    background: var(--_fill);
    color: var(--_ink);
    font-size: var(--_font);
    line-height: 1;
    font-weight: var(--sp-font-weight-emphasis);
    font-variant-numeric: tabular-nums;
    user-select: none;
  }
  .indicator svg { inline-size: 70%; block-size: 70%; fill: none; stroke: currentColor; stroke-linecap: round; stroke-linejoin: round; }

  .text { display: flex; flex-direction: column; gap: var(--_text-gap); min-inline-size: 0; padding-block: calc((var(--_indicator) - var(--_line)) / 2); }
  .label { font-size: var(--_font); line-height: var(--_line); font-weight: var(--_weight); color: var(--_muted); overflow-wrap: anywhere; }
  .meta { font-size: var(--_meta-font); line-height: var(--_meta-line); color: var(--_muted); }
  .description { font-size: var(--_desc-font); line-height: var(--_desc-line); color: var(--_muted); overflow-wrap: anywhere; }

  /* Text that is read but not drawn: the status words and, in compact, every label. */
  .vh {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
    border: 0;
  }

  .connector {
    position: absolute;
    pointer-events: none;
    background: var(--_rail);
    transition-property: background-color;
  }

  /* Status. Each state sets the indicator fill and ink, the halo color and the label color. */
  li[data-status='complete'] .indicator { --_fill: var(--sp-stepper-complete-background); --_ink: var(--sp-stepper-complete-foreground); --_edge: var(--sp-stepper-complete-background); }
  li[data-status='complete'] .label { color: var(--_text); }
  li[data-status='current'] .indicator { --_fill: var(--sp-stepper-current-background); --_ink: var(--sp-stepper-current-foreground); --_edge: var(--sp-stepper-current-background); }
  li[data-status='current'] .label { color: var(--_text); }
  li[data-status='error'] .indicator { --_fill: var(--sp-stepper-error-background); --_ink: var(--sp-stepper-error-foreground); --_edge: var(--sp-stepper-error-border); }
  li[data-status='error'] .label { color: var(--sp-stepper-error-text); }
  li[data-status='complete'] .connector { background: var(--_rail-done); }

  /* A halo marks the current step even when an error replaces its fill. */
  li[aria-current='step'] .indicator { outline: var(--_halo-width) solid var(--_edge); outline-offset: var(--_halo-offset); }

  /* A step that cannot be reached yet. It stays in the page, dimmed. */
  li[data-locked] .indicator { --_fill: var(--sp-stepper-locked-background); --_ink: var(--_disabled); --_edge: var(--sp-stepper-locked-border); }
  li[data-locked] .label, li[data-locked] .meta, li[data-locked] .description { color: var(--_disabled); }

  /* Horizontal, label beside the indicator. */
  :host(:not([orientation='vertical'])) ol { flex-direction: row; align-items: center; }
  :host(:not([orientation='vertical'])) li { display: flex; align-items: center; flex: 1 1 auto; }
  :host(:not([orientation='vertical'])) li:last-child { flex: 0 1 auto; }
  :host(:not([orientation='vertical'])) .step { align-items: center; flex: 0 1 auto; }
  :host(:not([orientation='vertical'])) .text { padding-block: 0; }
  :host(:not([orientation='vertical'])) .connector {
    position: static;
    flex: 1 1 var(--_connector-min);
    min-inline-size: var(--_connector-min);
    block-size: var(--_connector-width);
    margin-inline: var(--_connector-gap);
  }

  /* Horizontal, label below. Equal columns; the connector runs between the indicator centers. */
  :host(:not([orientation='vertical'])[label-placement='below']) ol { align-items: flex-start; }
  :host(:not([orientation='vertical'])[label-placement='below']) li,
  :host(:not([orientation='vertical'])[label-placement='below']) li:last-child { flex: 1 1 0; justify-content: center; align-items: flex-start; }
  :host(:not([orientation='vertical'])[label-placement='below']) .step { flex-direction: column; align-items: center; text-align: center; max-inline-size: 100%; z-index: 1; }
  :host(:not([orientation='vertical'])[label-placement='below']) .text { align-items: center; padding-block: 0; }
  :host(:not([orientation='vertical'])[label-placement='below']) .connector {
    position: absolute;
    inset-block-start: calc(var(--_pad-y) + var(--_indicator) / 2 - var(--_connector-width) / 2);
    inset-inline-start: calc(50% + var(--_indicator) / 2 + var(--_pad-x) + var(--_connector-gap));
    inset-inline-end: calc(-50% + var(--_indicator) / 2 + var(--_pad-x) + var(--_connector-gap));
    margin: 0;
    min-inline-size: 0;
  }

  /* Vertical. Indicator column with a connector that runs down to the next step. */
  :host([orientation='vertical']) ol { flex-direction: column; }
  :host([orientation='vertical']) li { padding-block-end: var(--_step-gap); }
  :host([orientation='vertical']) li:last-child { padding-block-end: 0; }
  :host([orientation='vertical']) .step { align-items: flex-start; align-self: stretch; }
  :host([orientation='vertical']) .connector {
    inset-inline-start: calc(var(--_pad-x) + var(--_indicator) / 2 - var(--_connector-width) / 2);
    inset-block-start: calc(var(--_pad-y) + var(--_indicator) + var(--_connector-gap));
    inset-block-end: var(--_connector-gap);
    inline-size: var(--_connector-width);
  }

  /* Compact. Indicators and connectors only; the labels are read, not drawn, and a summary names the step. */
  :host([compact]:not([orientation='vertical'])) .text { position: absolute; inline-size: 1px; block-size: 1px; margin: -1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  :host([compact]:not([orientation='vertical'])) li { align-items: center; }
  :host([compact]:not([orientation='vertical'])) .step { padding-inline: var(--_connector-gap); }

  .summary { display: flex; flex-wrap: wrap; align-items: baseline; gap: var(--_summary-gap) var(--_gap); margin: 0; min-inline-size: 0; font-size: var(--_font); line-height: var(--_line); }
  .summary .count { color: var(--_muted); }
  .summary .name { font-weight: var(--sp-font-weight-emphasis); overflow-wrap: anywhere; }

  @media (prefers-reduced-motion: no-preference) {
    button.step { transition: background-color ${motionDuration('instant')} var(--_ease); }
    .indicator { transition-property: background-color, border-color, color, scale; transition-duration: var(--_duration); transition-timing-function: var(--_ease); }
    .label { transition-property: color; transition-duration: var(--_duration); transition-timing-function: var(--_ease); }
    button.step:active:not([aria-disabled='true']) .indicator { scale: ${pressScale}; }
    .connector { transition-duration: var(--_duration); transition-timing-function: var(--_ease); }
  }

  /* Backgrounds are replaced in forced-colors mode, so mark each state with system colors. */
  @media (forced-colors: active) {
    .indicator, .connector { forced-color-adjust: none; }
    .indicator { border-color: CanvasText; background: Canvas; color: CanvasText; }
    li[data-status='complete'] .indicator { background: CanvasText; color: Canvas; }
    li[data-status='current'] .indicator { background: Highlight; border-color: Highlight; color: HighlightText; }
    li[data-status='error'] .indicator { border-style: double; border-width: var(--_connector-width); background: Canvas; color: CanvasText; }
    li[aria-current='step'] .indicator { outline-color: Highlight; }
    li[data-locked] .indicator { border-color: GrayText; background: Canvas; color: GrayText; }
    .connector { background: CanvasText; }
    li[data-status='complete'] .connector { background: Highlight; }
    .label, .meta, .description { color: CanvasText; }
    li[data-locked] .label, li[data-locked] .meta, li[data-locked] .description { color: GrayText; }
    button.step { forced-color-adjust: none; color: ButtonText; }
    button.step:focus-visible, div.step:focus-visible { outline-color: Highlight; }
    button.step:hover:not([aria-disabled='true']) { background: Canvas; outline: var(--_halo-width) solid Highlight; }
  }
`;
