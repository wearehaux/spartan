import { css } from 'lit';
import { fieldStyles } from '../shared/field.styles.js';
import { motionDuration, motionEasing, pressScale } from '../shared/motion.js';

/*
 * File upload. One shadow root holds the ui-sdk file input, its trigger and drop zone, and the file list.
 * Every value reads an existing role through a local `--_` alias; each alias is listed in the token request
 * as a future `file-upload/*` Component alias of the same role. The drop zone and rows are Card surfaces
 * (Card radius, border and padding), dragging uses System selection roles (a drop is a selection, not a
 * Brand action), rejection and upload errors use the Semantic danger roles, and success the success role.
 *
 * Motion. Drag over: border and fill colors change with the fast duration, and the zone icon lifts by the
 * smallest spacing step. Added rows enter with opacity and a short rise (base, emphasized), staggered by
 * 40 ms per row, capped at the fifth row so a batch settles under 400 ms. Removed rows exit faster and
 * quieter (fast, standard: fade and a small nudge up) while the row collapses through grid-template-rows
 * with the loop curve, so rows below slide up instead of jumping. The progress row opens and closes the
 * same way. A status icon that changes swaps in from half scale with a fade and a 2px blur. Rows present at
 * first render, or set from script, never animate. Reduced motion keeps fades only and snaps every
 * collapse and lift.
 */
export const fileUploadStyles = [fieldStyles, css`
  :host {
    --_zone-radius: var(--sp-file-upload-zone-radius);
    --_zone-padding-x: var(--sp-file-upload-zone-padding-x);
    --_zone-padding-y: var(--sp-file-upload-zone-padding-y);
    --_zone-gap: var(--sp-file-upload-zone-gap);
    --_zone-border-width: var(--sp-file-upload-zone-border-width);
    --_zone-border: var(--sp-file-upload-zone-border);
    --_zone-border-hover: var(--sp-file-upload-zone-border-hover);
    --_zone-background: var(--sp-file-upload-zone-background);
    --_zone-background-hover: var(--sp-file-upload-zone-background-hover);
    --_zone-drag-border: var(--sp-file-upload-zone-drag-border);
    --_zone-drag-background: var(--sp-file-upload-zone-drag-background);
    --_zone-reject-border: var(--sp-file-upload-zone-reject-border);
    --_zone-reject-background: var(--sp-file-upload-zone-reject-background);
    --_zone-icon-box: var(--sp-file-upload-zone-icon-box);
    --_zone-icon: var(--sp-file-upload-zone-icon);
    --_zone-icon-background: var(--sp-file-upload-zone-icon-background);
    --_zone-icon-radius: var(--sp-file-upload-zone-icon-radius);
    --_title-size: var(--sp-type-label-size);
    --_title-line: var(--sp-type-label-line-height);
    --_title-weight: var(--sp-type-label-weight);
    --_small-size: var(--sp-type-body-small-size);
    --_small-line: var(--sp-type-body-small-line-height);
    --_muted: var(--sp-color-foreground-muted);

    --_list-gap: var(--sp-file-upload-list-gap);
    --_row-radius: var(--sp-file-upload-row-radius);
    --_row-padding-x: var(--sp-file-upload-row-padding-x);
    --_row-padding-y: var(--sp-file-upload-row-padding-y);
    --_row-gap: var(--sp-file-upload-row-gap);
    --_row-background: var(--sp-file-upload-row-background);
    --_row-border: var(--sp-file-upload-row-border);
    --_row-border-width: var(--sp-file-upload-row-border-width);
    --_row-error-border: var(--sp-file-upload-row-error-border);
    --_row-icon: var(--sp-file-upload-row-icon);
    --_error-text: var(--sp-file-upload-error-text);
    --_success-text: var(--sp-file-upload-success-text);
    --_target: var(--sp-file-upload-target);
    --_action-box: var(--sp-file-upload-action-box);
    --_action-icon: var(--sp-file-upload-action-icon);
    --_action-hover: var(--sp-file-upload-action-hover);
    --_action-pressed: var(--sp-file-upload-action-pressed);
    --_focus-color: var(--sp-file-upload-focus-color);
    --_focus-width: var(--sp-file-upload-focus-width);
    --_focus-offset: var(--sp-file-upload-focus-offset);

    --_color: ${motionDuration('fast')};
    --_color-ease: ${motionEasing('standard')};
    --_enter: ${motionDuration('base')};
    --_enter-ease: ${motionEasing('emphasized')};
    --_exit: ${motionDuration('fast')};
    --_exit-ease: ${motionEasing('standard')};
    --_move-ease: ${motionEasing('loop')};
    --_press: ${motionDuration('instant')};
    --_stagger: calc(var(--sp-motion-duration-instant) * 0.4ms);
    --_rise: var(--sp-prim-space-2);
    --_nudge: var(--sp-prim-space-1);
    --_lift: var(--sp-prim-space-1);

    display: grid;
    gap: var(--sp-field-gap);
  }
  ui-file-input { display: block; min-inline-size: 0; }
  .trigger-part { display: contents; }
  .glyph { display: block; inline-size: 100%; block-size: 100%; }

  /* Drop zone */
  .zone {
    position: relative; display: grid; justify-items: center; align-content: center; gap: var(--_zone-gap);
    min-inline-size: 0; padding: var(--_zone-padding-y) var(--_zone-padding-x);
    border: var(--_zone-border-width) dashed var(--_zone-border); border-radius: var(--_zone-radius);
    background: var(--_zone-background); color: var(--sp-color-foreground-default); text-align: center; cursor: pointer;
    transition: border-color var(--_color) var(--_color-ease), background-color var(--_color) var(--_color-ease);
  }
  .zone-icon {
    display: grid; place-items: center; inline-size: var(--_zone-icon-box); block-size: var(--_zone-icon-box);
    border-radius: var(--_zone-icon-radius); background: var(--_zone-icon-background); color: var(--_muted);
    transition: translate var(--_color) var(--_color-ease), color var(--_color) var(--_color-ease);
  }
  .zone-icon > .glyph, .zone-icon ::slotted(*) { inline-size: var(--_zone-icon); block-size: var(--_zone-icon); }
  .zone-title { font-size: var(--_title-size); line-height: var(--_title-line); font-weight: var(--_title-weight); overflow-wrap: anywhere; }
  .accept-text, .reject-text { display: none; }
  .hint { font-size: var(--_small-size); line-height: var(--_small-line); color: var(--_muted); overflow-wrap: anywhere; }
  @media (hover: hover) {
    .zone:hover:not([data-disabled]):not([data-dragging]) { border-color: var(--_zone-border-hover); background: var(--_zone-background-hover); }
  }
  .zone[data-drag-accept] { border-color: var(--_zone-drag-border); background: var(--_zone-drag-background); }
  .zone[data-drag-accept] .zone-icon { translate: 0 calc(-1 * var(--_lift)); color: var(--sp-color-system-text); }
  .zone[data-drag-reject] { border-color: var(--_zone-reject-border); background: var(--_zone-reject-background); }
  .zone[data-drag-reject] .zone-icon { color: var(--_error-text); }
  .zone[data-drag-accept] .idle-text, .zone[data-drag-reject] .idle-text { display: none; }
  .zone[data-drag-accept] .accept-text { display: inline; }
  .zone[data-drag-reject] .reject-text { display: inline; color: var(--_error-text); }
  .zone[data-invalid] { border-color: var(--sp-field-border-error); }
  .zone[data-disabled] { cursor: not-allowed; background: var(--sp-color-surface-disabled); border-color: var(--sp-color-foreground-disabled); color: var(--sp-color-foreground-disabled); }
  .zone[data-disabled] .hint, .zone[data-disabled] .zone-icon { color: var(--sp-color-foreground-disabled); }

  /* Compact: the button alone, with the rules beside it */
  .compact { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sp-field-gap) var(--_list-gap); min-inline-size: 0; }

  /* Browse or Upload: a Secondary button. Its hit area grows to the minimum target. */
  .browse {
    position: relative; box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; gap: var(--sp-field-gap);
    min-block-size: var(--sp-button-height-base); max-inline-size: 100%; margin: 0; padding-inline: var(--sp-button-padding-x-base);
    border: var(--sp-style-button-border-width) solid var(--sp-style-button-secondary-border-default); border-radius: var(--sp-style-button-radius);
    background: var(--sp-style-button-secondary-background-default); color: var(--sp-style-button-secondary-foreground-default);
    font-family: var(--sp-font-family-body), system-ui, sans-serif; font-size: var(--sp-button-font-size-base); line-height: var(--sp-button-line-height-base);
    font-weight: var(--sp-font-weight-emphasis); cursor: pointer; -webkit-tap-highlight-color: transparent;
    transition: scale var(--_press) var(--_color-ease), background-color var(--_color) var(--_color-ease), border-color var(--_color) var(--_color-ease);
  }
  .browse::before { content: ''; position: absolute; inset-block: min(0px, calc((100% - var(--_target)) / 2)); inset-inline: min(0px, calc((100% - var(--_target)) / 2)); }
  .browse-icon { display: block; inline-size: var(--sp-button-icon-size-base); block-size: var(--sp-button-icon-size-base); }
  @media (hover: hover) {
    .browse:hover:not(:disabled) { background: var(--sp-style-button-secondary-background-hover); border-color: var(--sp-style-button-secondary-border-hover); color: var(--sp-style-button-secondary-foreground-hover); }
  }
  .browse:active:not(:disabled) { scale: ${pressScale}; background: var(--sp-style-button-secondary-background-pressed); border-color: var(--sp-style-button-secondary-border-pressed); }
  .browse:focus-visible { outline: none; }
  .browse:focus-visible::after {
    content: ''; position: absolute; pointer-events: none; box-sizing: border-box;
    inset: calc(-1 * (var(--sp-button-focus-offset) + var(--sp-style-button-border-width)));
    border: var(--sp-button-focus-width) solid var(--sp-button-focus-color); border-radius: var(--sp-button-focus-radius);
  }
  .browse[aria-invalid='true'] { border-color: var(--sp-field-border-error); }
  .browse:disabled { background: var(--sp-color-surface-disabled); color: var(--sp-color-foreground-disabled); border-color: transparent; cursor: not-allowed; }

  /* File list */
  .list { display: grid; margin: 0; padding: 0; list-style: none; min-inline-size: 0; }
  .row { display: grid; grid-template-rows: 1fr; min-inline-size: 0; }
  .row-clip { min-block-size: 0; min-inline-size: 0; }
  .row:not(:first-child) .row-pad { padding-block-start: var(--_list-gap); }
  .card {
    display: flex; align-items: center; gap: var(--_row-gap); min-inline-size: 0; box-sizing: border-box;
    padding: var(--_row-padding-y) var(--_row-padding-x); padding-inline-end: 0;
    border: var(--_row-border-width) solid var(--_row-border); border-radius: var(--_row-radius); background: var(--_row-background);
    transition: border-color var(--_color) var(--_color-ease);
  }
  .row[data-status='error'] .card, .row[data-status='rejected'] .card { border-color: var(--_row-error-border); }
  .type { display: flex; flex: none; inline-size: var(--_row-icon); block-size: var(--_row-icon); color: var(--_muted); }
  .type > * { inline-size: 100%; block-size: 100%; }
  .meta { display: grid; flex: 1; min-inline-size: 0; }
  .name { font-size: var(--sp-field-font-size); line-height: var(--sp-field-line-height); font-weight: var(--sp-font-weight-emphasis); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .detail { font-size: var(--_small-size); line-height: var(--_small-line); color: var(--_muted); font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
  .row[data-status='error'] .detail, .row[data-status='rejected'] .detail { color: var(--_error-text); }
  .bar { display: grid; grid-template-rows: 0fr; transition: grid-template-rows var(--_enter) var(--_move-ease); }
  .bar[data-open] { grid-template-rows: 1fr; }
  .bar-clip { min-block-size: 0; overflow: hidden; }
  .bar sp-progress { padding-block-start: var(--sp-prim-space-1); }
  .status { display: flex; flex: none; inline-size: var(--_row-icon); block-size: var(--_row-icon); }
  .status:empty { display: none; }
  .row[data-status='success'] .status { color: var(--_success-text); }
  .row[data-status='error'] .status, .row[data-status='rejected'] .status { color: var(--_error-text); }
  .status[data-swap] > .glyph { animation: sp-file-swap var(--_enter) var(--_enter-ease) backwards; }

  /* Row actions: a 44px button around a smaller visible chip */
  .action {
    position: relative; display: grid; place-items: center; flex: none; inline-size: var(--_target); block-size: var(--_target);
    margin: 0; padding: 0; border: 0; background: transparent; color: var(--_muted); cursor: pointer; -webkit-tap-highlight-color: transparent;
  }
  .action::before {
    content: ''; position: absolute; inset: calc((var(--_target) - var(--_action-box)) / 2); border-radius: var(--sp-icon-button-focus-radius);
    background: transparent; transition: background-color var(--_press) var(--_color-ease), scale var(--_press) var(--_color-ease);
  }
  .action > .glyph { position: relative; inline-size: var(--_action-icon); block-size: var(--_action-icon); }
  @media (hover: hover) {
    .action:hover:not(:disabled) { color: var(--sp-color-foreground-default); }
    .action:hover:not(:disabled)::before { background: var(--_action-hover); }
  }
  .action:active:not(:disabled)::before { background: var(--_action-pressed); scale: ${pressScale}; }
  .action:focus-visible { outline: none; }
  .action:focus-visible::before { outline: var(--_focus-width) solid var(--_focus-color); outline-offset: calc(var(--_focus-offset) / 2); }
  .action:disabled { color: var(--sp-color-foreground-disabled); cursor: not-allowed; }

  /* Enter, exit and collapse */
  .row[data-enter] .card { animation: sp-file-row-in var(--_enter) var(--_enter-ease) backwards; animation-delay: calc(var(--_i, 0) * var(--_stagger)); }
  .row { transition: grid-template-rows var(--_exit) var(--_move-ease), opacity var(--_exit) var(--_exit-ease); }
  .row[data-leaving] { grid-template-rows: 0fr; opacity: 0; pointer-events: none; }
  .row[data-leaving] .row-clip { overflow: hidden; }
  .row[data-leaving] .card { translate: 0 calc(-1 * var(--_nudge)); transition: translate var(--_exit) var(--_exit-ease); }
  @keyframes sp-file-row-in { from { opacity: 0; translate: 0 var(--_rise); } }
  @keyframes sp-file-swap { from { opacity: 0; scale: 0.5; filter: blur(2px); } }
  @keyframes sp-file-fade { from { opacity: 0; } }

  .live { position: absolute; inline-size: 2px; block-size: 2px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  [hidden] { display: none; }

  @media (prefers-reduced-motion: reduce) {
    .zone[data-drag-accept] .zone-icon { translate: none; }
    .zone-icon { transition-property: color; }
    .browse, .action::before { transition-property: background-color, border-color; }
    .browse:active:not(:disabled), .action:active:not(:disabled)::before { scale: none; }
    .row[data-enter] .card { animation-name: sp-file-fade; animation-delay: 0s; }
    .row { transition: opacity var(--_exit) var(--_exit-ease), grid-template-rows 0s linear var(--_exit); }
    .row[data-leaving] .card { translate: none; }
    .bar { transition: none; }
    .status[data-swap] > .glyph { animation-name: sp-file-fade; }
  }
  @media (forced-colors: active) {
    .zone { border-color: CanvasText; background: Canvas; color: CanvasText; }
    .zone[data-drag-accept] { border-color: Highlight; border-style: solid; }
    .zone[data-drag-reject] { border-color: Mark; border-style: solid; }
    .zone[data-disabled], .zone[data-disabled] .hint { border-color: GrayText; color: GrayText; }
    .zone-icon { background: Canvas; color: CanvasText; }
    .card { border-color: CanvasText; background: Canvas; }
    .row[data-status='error'] .card, .row[data-status='rejected'] .card { border-style: dashed; }
    .browse { forced-color-adjust: none; background: ButtonFace; color: ButtonText; border-color: ButtonText; }
    .browse:disabled { color: GrayText; border-color: GrayText; }
    .browse:focus-visible::after { border-color: Highlight; }
    .action { color: ButtonText; }
    .action:disabled { color: GrayText; }
    .action:focus-visible::before { outline-color: Highlight; }
    .detail, .hint, .type, .status { color: CanvasText; }
  }
`];
