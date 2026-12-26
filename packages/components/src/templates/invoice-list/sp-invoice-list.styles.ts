import { css } from 'lit';
import { motionDuration, motionEasing } from '../../components/shared/motion.js';

// The table frame uses the Surface roles of the active Style and the Table cell roles. Rows share one grid
// through subgrid, so columns line up. Under about 32rem of container width the header is visually hidden
// (it stays in the accessibility tree) and each row becomes a small card in two lines.
//
// Motion: `data-entering` staggers the rows by 40 ms (index capped at 4, so the last row starts at 160 ms and
// the entrance ends by 360 ms). `data-refresh` fades the rows in over `fast` after a pointer filter change.
// Reduced motion keeps the fade and drops the rise.
export const styles = css`
  :host {
    --_surface: var(--sp-surface-background);
    --_border: var(--sp-surface-border);
    --_border-width: var(--sp-surface-border-width);
    --_radius: var(--sp-surface-radius);
    --_cell-x: var(--sp-table-cell-padding-x);
    --_cell-y: var(--sp-table-cell-padding-y);
    --_row-min: var(--sp-table-row-min-height);
    --_divider: var(--sp-color-border-subtle);
    --_muted: var(--sp-color-foreground-muted);
    --_target: var(--sp-size-min-target);

    --_enter: ${motionDuration('base')};
    --_enter-ease: ${motionEasing('emphasized')};
    --_fade: ${motionDuration('fast')};
    --_color: ${motionDuration('instant')};
    --_color-ease: ${motionEasing('standard')};
    --_stagger: calc(var(--sp-motion-duration-instant) * 0.4ms);
    --_rise: var(--sp-density-space-2);

    display: block;
    container-type: inline-size;
    color: var(--sp-color-foreground-default);
    font-family: var(--sp-type-body-family), system-ui, sans-serif;
    font-size: var(--sp-type-body-size);
    line-height: var(--sp-type-body-line-height);
  }
  :host([hidden]) { display: none; }
  *, *::before, *::after { box-sizing: border-box; }
  [hidden] { display: none !important; }

  .root { display: grid; gap: var(--sp-density-space-4); min-inline-size: 0; }
  .toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--sp-density-space-3); }
  .heading { margin: 0; font-family: var(--sp-type-subheading-family), system-ui, sans-serif; font-size: var(--sp-type-subheading-size); line-height: var(--sp-type-subheading-line-height); font-weight: var(--sp-type-subheading-weight); }
  .filter { flex: 0 1 auto; inline-size: calc(var(--sp-density-space-10) * 4.5); max-inline-size: 100%; }

  .table {
    display: grid;
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr) minmax(0, 1fr) auto auto;
    column-gap: var(--sp-density-space-4);
    min-inline-size: 0;
    border: var(--_border-width) solid var(--_border);
    border-radius: var(--_radius);
    background: var(--_surface);
    overflow: clip;
  }
  .group, .row { display: grid; grid-column: 1 / -1; grid-template-columns: subgrid; }
  .row { align-items: center; min-block-size: var(--_row-min); padding-inline: var(--_cell-x); transition: background-color var(--_color) var(--_color-ease); }
  .body .row + .row { border-block-start: var(--sp-border-width-default) solid var(--_divider); }
  .header { min-block-size: 0; border-block-end: var(--sp-border-width-default) solid var(--_divider); background: var(--sp-color-surface-subtle); color: var(--_muted); font-size: var(--sp-type-body-small-size); line-height: var(--sp-type-body-small-line-height); font-weight: var(--sp-font-weight-emphasis); }
  @media (hover: hover) {
    .body .row:not(.skeleton):hover { background: var(--sp-color-surface-subtle); }
  }
  .cell { min-inline-size: 0; padding-block: var(--_cell-y); overflow-wrap: anywhere; }
  .number .primary { font-weight: var(--sp-font-weight-emphasis); }
  .date { color: var(--_muted); }
  .amount { font-variant-numeric: tabular-nums; text-align: end; }
  .header .amount { text-align: end; }
  .action { display: flex; justify-content: flex-end; padding-block: 0; }
  .download::part(button) { min-inline-size: var(--_target); min-block-size: var(--_target); }
  .skeleton .amount sp-skeleton { margin-inline-start: auto; }

  .notice { display: block; }

  .empty { display: grid; justify-items: center; gap: var(--sp-density-space-2); padding: var(--sp-density-space-10) var(--sp-density-space-6); border: var(--_border-width) dashed var(--sp-color-border-default); border-radius: var(--_radius); text-align: center; }
  .empty-icon { display: grid; place-items: center; inline-size: var(--sp-avatar-size-48); block-size: var(--sp-avatar-size-48); margin-block-end: var(--sp-density-space-1); border-radius: var(--sp-radius-pill); background: var(--sp-color-surface-muted); color: var(--_muted); }
  .empty-icon svg { inline-size: 50%; block-size: 50%; }
  .empty-title { margin: 0; font-weight: var(--sp-font-weight-emphasis); }
  .empty-text { margin: 0; max-inline-size: calc(var(--sp-density-space-16) * 5); color: var(--_muted); font-size: var(--sp-type-body-small-size); line-height: var(--sp-type-body-small-line-height); }

  .sr { position: absolute; inline-size: 2px; block-size: 2px; margin: 0; padding: 0; border: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

  /* Narrow containers: stacked cards. */
  @container (inline-size < 32rem) {
    .table { display: block; border: 0; background: none; overflow: visible; }
    .head { position: absolute; inline-size: 2px; block-size: 2px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
    .group.body { display: grid; gap: var(--sp-density-space-2); }
    .row { grid-template-columns: minmax(0, 1fr) auto auto; grid-template-areas: 'number amount action' 'date status action'; column-gap: var(--sp-density-space-3); row-gap: var(--sp-density-space-1); padding: var(--sp-density-space-3) var(--_cell-x); border: var(--_border-width) solid var(--_border); border-radius: var(--_radius); background: var(--_surface); }
    .body .row + .row { border-block-start: var(--_border-width) solid var(--_border); }
    .cell { padding-block: 0; }
    .number { grid-area: number; }
    .date { grid-area: date; font-size: var(--sp-type-body-small-size); line-height: var(--sp-type-body-small-line-height); }
    .amount { grid-area: amount; font-weight: var(--sp-font-weight-emphasis); }
    .status { grid-area: status; justify-self: end; }
    .action { grid-area: action; align-self: center; }
  }

  /* Motion */
  :host([data-entering]) .body .row { animation: sp-invoice-in var(--_enter) var(--_enter-ease) backwards; animation-delay: calc(var(--_i, 0) * var(--_stagger)); }
  :host([data-refresh]) .body .row { animation: sp-invoice-fade var(--_fade) var(--_color-ease) backwards; }
  @keyframes sp-invoice-in { from { opacity: 0; translate: 0 var(--_rise); } }
  @keyframes sp-invoice-fade { from { opacity: 0; } }

  @media (prefers-reduced-motion: reduce) {
    :host([data-entering]) .body .row { animation-name: sp-invoice-fade; animation-delay: 0s; }
  }

  @media (forced-colors: active) {
    .table, .empty { border-color: CanvasText; }
    .header, .body .row + .row { border-color: CanvasText; }
    .body .row:hover { background: Canvas; }
  }
`;
