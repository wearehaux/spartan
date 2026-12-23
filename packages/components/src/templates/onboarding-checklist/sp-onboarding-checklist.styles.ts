import { css, unsafeCSS } from 'lit';
import { elevationShadow } from '../../components/shared/elevation.js';
import { motionDuration, motionEasing, pressScale } from '../../components/shared/motion.js';

// Onboarding checklist. The card reads the Card Component roles (surface, border, radius, padding, focus) so
// it matches sp-card in every Style; rows use Density space and the type roles. The step check is a
// selection control, so its checked fill and focus use System Selection roles, which follow Primary. The progress
// reading is sp-progress in the Primary tone, and Success once every step is done. The celebration uses
// the status roles only as decoration.
//
// Motion (see the element docs): entrance pieces rise by Density space 2 and fade, 40ms apart, base duration
// and emphasized curve, only under [data-entering]. The check swaps with the icon-swap recipe
// (deep scale 0.3, blur, base duration, emphasized) and its stroke draws over the same time. Panels open with
// grid rows (base, standard). Dismissal collapses rows and fades (base, standard). [data-instant] zeroes every
// transition for keyboard-driven changes. Reduced motion keeps opacity and color only.
const swapBlur = unsafeCSS('blur(3px)');
export const onboardingChecklistStyles = css`
  :host {
    --_radius: var(--sp-card-radius);
    --_bg: var(--sp-card-background);
    --_border: var(--sp-card-border);
    --_border-width: var(--sp-card-border-width);
    --_fg: var(--sp-card-foreground);
    --_muted: var(--sp-card-description-foreground);
    --_pad-x: var(--sp-card-padding-x);
    --_pad-y: var(--sp-card-padding-y);
    --_gap: var(--sp-density-space-3);
    --_row-gap: var(--sp-density-space-1);
    --_focus-color: var(--sp-card-focus-color);
    --_focus-width: var(--sp-card-focus-width);
    --_check: var(--sp-density-control-icon-size-large);
    --_icon: var(--sp-density-control-icon-size-small);
    --_target: var(--sp-size-min-target);
    --_checked: var(--sp-selection-background-checked);
    --_on-checked: var(--sp-selection-foreground-checked);
    --_ring: var(--sp-color-border-strong);
    --_rise: var(--sp-density-space-2);
    --_instant: ${motionDuration('instant')};
    --_fast: ${motionDuration('fast')};
    --_base: ${motionDuration('base')};
    --_slow: ${motionDuration('slow')};
    --_enter: ${motionEasing('emphasized')};
    --_standard: ${motionEasing('standard')};
    --_swap-blur: ${swapBlur};

    display: block;
    min-inline-size: 0;
    color: var(--_fg);
    font-family: var(--sp-type-body-small-family), system-ui, sans-serif;
    font-size: var(--sp-type-body-small-size);
    line-height: var(--sp-type-body-small-line-height);
    letter-spacing: var(--sp-type-body-small-letter-spacing);
  }
  :host([hidden]) { display: none; }
  :host([variant='compact']) {
    --_pad-x: var(--sp-card-padding-x-sm);
    --_pad-y: var(--sp-card-padding-y-sm);
    --_gap: var(--sp-density-space-2);
    --_check: var(--sp-density-control-icon-size-base);
  }
  * { box-sizing: border-box; }
  [hidden] { display: none !important; }
  .sr { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

  /* Dismissal: the frame collapses its rows and fades; visibility leaves at the end so nothing stays focusable. */
  .frame {
    display: grid;
    grid-template-rows: 1fr;
    opacity: 1;
    transition: grid-template-rows var(--_base) var(--_standard), opacity var(--_fast) var(--_standard), visibility 0s linear 0s;
  }
  :host([dismissed]) .frame {
    grid-template-rows: 0fr;
    opacity: 0;
    visibility: hidden;
    transition: grid-template-rows var(--_base) var(--_standard), opacity var(--_fast) var(--_standard), visibility 0s linear var(--_base);
  }
  .clip { min-block-size: 0; }
  :host([dismissed]) .clip { overflow: hidden; }

  .card {
    container: checklist / inline-size;
    display: grid;
    gap: var(--_gap);
    padding-block: var(--_pad-y);
    padding-inline: var(--_pad-x);
    border: var(--_border-width) solid var(--_border);
    border-radius: var(--_radius);
    background: var(--_bg);
    box-shadow: ${elevationShadow('surface')};
  }

  .header { display: flex; align-items: flex-start; gap: var(--_gap); min-inline-size: 0; }
  .meter { position: relative; flex: none; display: grid; place-items: center; }
  .ring { --progress-size: var(--sp-density-space-12); }
  .titles { display: grid; gap: var(--sp-density-space-0-5); flex: 1; min-inline-size: 0; align-self: center; }
  .heading {
    margin: 0;
    font-family: var(--sp-card-title-family), system-ui, sans-serif;
    font-size: var(--sp-card-title-size);
    font-weight: var(--sp-card-title-weight);
    line-height: var(--sp-card-title-line-height);
    letter-spacing: var(--sp-card-title-letter-spacing);
    overflow-wrap: anywhere;
  }
  :host([variant='compact']) .heading { font-size: var(--sp-card-title-size-sm); line-height: var(--sp-card-title-line-height-sm); }
  .summary, .description { margin: 0; color: var(--_muted); }
  .summary { font-variant-numeric: tabular-nums; }
  .controls { display: flex; flex: none; gap: var(--sp-density-space-0-5); margin-block: calc(-1 * var(--sp-density-space-1)); margin-inline-end: calc(-1 * var(--sp-density-space-2)); }
  .glyph { display: block; inline-size: var(--_icon); block-size: var(--_icon); flex: none; }
  .collapse .chevron { rotate: 180deg; transition: rotate var(--_fast) var(--_standard); }
  :host([collapsed]) .collapse .chevron { rotate: 0deg; }
  .bar-row { position: relative; display: grid; }

  /* The list and each step panel open with grid rows. Closed content is inert. */
  .body, .step-panel, .complete {
    display: grid;
    grid-template-rows: 0fr;
    transition: grid-template-rows var(--_base) var(--_standard);
  }
  .body[data-open], .step-panel[data-open], .complete[data-open] { grid-template-rows: 1fr; }
  /* The inner boxes clip while they open, with a Density space-1 margin so focus rings inside stay whole. */
  .body-inner, .step-panel-inner, .complete-inner { min-block-size: 0; overflow: hidden; padding: var(--sp-density-space-1); margin: calc(-1 * var(--sp-density-space-1)); opacity: 1; transition: opacity var(--_fast) var(--_standard); }
  .body-inner { display: grid; }
  .body:not([data-open]) .body-inner, .step-panel:not([data-open]) .step-panel-inner, .complete:not([data-open]) .complete-inner { opacity: 0; }

  .steps { display: grid; gap: var(--_row-gap); margin: 0; padding: 0; list-style: none; }
  .step {
    display: flex;
    align-items: flex-start;
    gap: var(--sp-density-space-2);
    min-inline-size: 0;
    padding-block: var(--sp-density-space-1);
    border-block-start: var(--_border-width) solid var(--sp-color-border-subtle);
  }
  .step:first-child { border-block-start: 0; }

  /* The check: two layered glyphs that cross-fade (empty ring, filled check). The empty one sets the size. */
  .check {
    position: relative;
    flex: none;
    display: grid;
    place-items: center;
    inline-size: var(--_check);
    block-size: var(--_check);
    margin-block-start: calc((var(--_target) - var(--_check)) / 2);
    padding: 0;
    border: 0;
    border-radius: var(--sp-radius-pill);
    background: transparent;
    color: var(--_ring);
    cursor: pointer;
    transition: scale var(--_instant) var(--_standard);
    -webkit-tap-highlight-color: transparent;
  }
  .check::after { content: ''; position: absolute; inset: calc((var(--_check) - var(--_target)) / 2); }
  .check:active { scale: ${pressScale}; }
  .check:focus-visible { outline: var(--_focus-width) solid var(--_focus-color); outline-offset: var(--sp-card-focus-offset); }
  .check svg { grid-area: 1 / 1; inline-size: 100%; block-size: 100%; transition: opacity var(--_base) var(--_enter), scale var(--_base) var(--_enter), filter var(--_base) var(--_enter); }
  .check-empty { fill: none; stroke: currentColor; }
  .check-done circle { fill: var(--_checked); }
  .check-done path { fill: none; stroke: var(--_on-checked); stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 1; stroke-dashoffset: 1; transition: stroke-dashoffset var(--_base) var(--_enter) var(--_fast); }
  .check-done { opacity: 0; scale: 0.3; filter: var(--_swap-blur); }
  .step[data-done] .check-empty { opacity: 0; scale: 0.3; filter: var(--_swap-blur); }
  .step[data-done] .check-done { opacity: 1; scale: 1; filter: none; }
  .step[data-done] .check-done path { stroke-dashoffset: 0; }
  @media (hover: hover) { .check:hover { color: var(--sp-color-foreground-muted); } }

  .step-main { display: grid; flex: 1; min-inline-size: 0; }
  .step-toggle {
    display: flex;
    align-items: center;
    gap: var(--sp-density-space-2);
    min-block-size: var(--_target);
    margin: 0;
    padding-block: 0;
    padding-inline: var(--sp-density-space-1);
    margin-inline-start: calc(-1 * var(--sp-density-space-1));
    border: 0;
    border-radius: var(--sp-radius-control);
    background: transparent;
    color: inherit;
    font: inherit;
    font-weight: var(--sp-font-weight-emphasis);
    text-align: start;
    cursor: pointer;
    transition: background-color var(--_instant) var(--_standard);
  }
  .step-toggle:disabled { cursor: default; }
  .step-toggle:focus-visible { outline: var(--_focus-width) solid var(--_focus-color); outline-offset: calc(-1 * var(--_focus-width)); }
  @media (hover: hover) { .step-toggle:not(:disabled):hover { background: var(--sp-color-surface-subtle); } }
  .title {
    flex: 1;
    min-inline-size: 0;
    overflow-wrap: anywhere;
    text-decoration-line: line-through;
    text-decoration-color: transparent;
    text-decoration-thickness: var(--sp-border-width-default);
    transition: color var(--_base) var(--_standard), text-decoration-color var(--_base) var(--_standard);
  }
  .step[data-done] .title { color: var(--_muted); text-decoration-color: currentColor; font-weight: var(--sp-font-weight-body); }
  .estimate { display: inline-flex; align-items: center; gap: var(--sp-density-space-1); flex: none; color: var(--_muted); font-weight: var(--sp-font-weight-body); font-size: var(--sp-type-caption-size); line-height: var(--sp-type-caption-line-height); font-variant-numeric: tabular-nums; }
  .clock { inline-size: var(--sp-type-caption-size); block-size: var(--sp-type-caption-size); }
  .step-toggle .chevron { color: var(--_muted); transition: rotate var(--_fast) var(--_standard); }
  .step[data-open] .step-toggle .chevron { rotate: 180deg; }
  .step-panel-inner { display: grid; justify-items: start; gap: var(--sp-density-space-2); }
  .step-panel[data-open] .step-panel-inner { padding-block-end: var(--sp-density-space-2); }
  .step-description { margin: 0; padding-inline-end: var(--sp-density-space-2); color: var(--_muted); }

  /* Completion message and celebration. */
  .complete-inner { display: flex; align-items: center; gap: var(--sp-density-space-3); }
  .complete[data-open] { margin-block-end: var(--_gap); }
  .complete[data-open] .complete-inner { padding: var(--sp-density-space-3); margin: 0; border-radius: var(--sp-radius-control); background: var(--sp-color-success-surface); color: var(--sp-color-success-text); }
  .complete-icon { display: grid; place-items: center; flex: none; inline-size: var(--_check); block-size: var(--_check); border-radius: var(--sp-radius-pill); background: var(--sp-color-success-default); color: var(--sp-color-success-foreground); }
  .complete-icon .glyph { inline-size: var(--_icon); block-size: var(--_icon); }
  .complete-text { display: grid; gap: var(--sp-density-space-0-5); min-inline-size: 0; }
  .complete-text strong { font-weight: var(--sp-font-weight-emphasis); }

  .burst { position: absolute; inset: 0; pointer-events: none; display: grid; place-items: center; }
  .burst span { grid-area: 1 / 1; inline-size: var(--sp-density-space-1-5); block-size: var(--sp-density-space-1-5); border-radius: var(--sp-radius-pill); background: var(--sp-color-success-default); opacity: 0; }
  .burst span:nth-child(3n + 2) { background: var(--sp-color-primary-default); }
  .burst span:nth-child(3n) { background: var(--sp-color-warning-default); }
  .card[data-celebrate] .burst span { animation: burst var(--_slow) var(--_enter) both; }
  .card[data-celebrate] .complete-icon { animation: pop var(--_slow) var(--_enter) both; }
  @keyframes burst {
    from { opacity: 1; transform: rotate(var(--a)) translateY(0) scale(1); }
    to { opacity: 0; transform: rotate(var(--a)) translateY(calc(-1 * var(--sp-density-space-10))) scale(0.3); }
  }
  @keyframes pop { from { opacity: 0; scale: 0.3; filter: var(--_swap-blur); } }

  /* Entrance: only with [animate] (data-entering), pieces rise and fade, 40ms apart, under 400ms in total. */
  :host([data-entering]) .enter { animation: rise var(--_base) var(--_enter) backwards; animation-delay: calc(min(var(--i, 0), 5) * 40ms); }
  @keyframes rise { from { opacity: 0; translate: 0 var(--_rise); } }

  /* Keyboard-driven changes are instant. */
  .card[data-instant], .card[data-instant] *, :host([dismissed]) .frame:has(.card[data-instant]) { transition-duration: 0s !important; transition-delay: 0s !important; }

  @container checklist (inline-size < 20rem) {
    .estimate { display: none; }
    .ring { --progress-size: var(--sp-density-space-10); }
  }

  @media (prefers-reduced-motion: reduce) {
    .check svg { transition-property: opacity; }
    .check-done, .step[data-done] .check-empty { scale: 1; filter: none; }
    .check-done path { transition: none; }
    .check:active { scale: none; }
    .frame, :host([dismissed]) .frame, .body, .step-panel, .complete { transition-property: opacity, visibility; }
    .collapse .chevron, .step-toggle .chevron { transition: none; }
    .card[data-celebrate] .burst span { animation: none; }
    .card[data-celebrate] .complete-icon { animation: fade var(--_base) var(--_standard) both; }
    :host([data-entering]) .enter { animation: fade var(--_base) var(--_standard) backwards; animation-delay: 0s; }
    @keyframes fade { from { opacity: 0; } }
  }

  @media (forced-colors: active) {
    .card { border-color: CanvasText; box-shadow: none; }
    .check { color: CanvasText; }
    .check-done circle { fill: Highlight; }
    .check-done path { stroke: HighlightText; }
    .check:focus-visible, .step-toggle:focus-visible { outline-color: Highlight; }
    .complete[data-open] .complete-inner { border: var(--_border-width) solid CanvasText; }
    .burst { display: none; }
  }
`;
