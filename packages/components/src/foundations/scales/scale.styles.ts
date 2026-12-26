import { css } from 'lit';
import { elevationShadow } from '../../components/shared/elevation.js';

// Specimen pages for the type and elevation scales. Everything reads generated `--sp-*` variables.
export const scaleStyles = css`
  .sp-scale { box-sizing: border-box; inline-size: min(100vw, 64rem); padding: var(--sp-surface-content-padding); color: var(--sp-color-foreground-default); font-family: var(--sp-font-family-body), sans-serif; }
  .sp-scale * { box-sizing: border-box; }
  .sp-scale h1 { margin: 0 0 var(--sp-prim-space-2); font: var(--sp-type-title-weight) var(--sp-type-title-size) / var(--sp-type-title-line-height) var(--sp-type-title-family), sans-serif; letter-spacing: var(--sp-type-title-letter-spacing); }
  .sp-scale h2 { margin: var(--sp-prim-space-8) 0 var(--sp-prim-space-3); font: var(--sp-type-subheading-weight) var(--sp-type-subheading-size) / var(--sp-type-subheading-line-height) var(--sp-type-subheading-family), sans-serif; letter-spacing: var(--sp-type-subheading-letter-spacing); }
  .sp-scale p.lead { margin: 0; color: var(--sp-color-foreground-muted); font-size: var(--sp-type-body-size); line-height: var(--sp-type-body-line-height); max-inline-size: 44rem; }
  .sp-scale code { font-family: var(--sp-type-code-family), monospace; font-size: var(--sp-type-body-small-size); color: var(--sp-color-foreground-muted); }

  .sp-type-row { display: grid; grid-template-columns: minmax(9rem, 12rem) 1fr; gap: var(--sp-prim-space-4); align-items: baseline; padding-block: var(--sp-prim-space-3); border-block-end: var(--sp-border-width-default) solid var(--sp-color-border-subtle); }
  .sp-type-meta { display: grid; gap: var(--sp-prim-space-0-5); }
  .sp-type-meta strong { font: var(--sp-type-label-weight) var(--sp-type-label-size) / var(--sp-type-label-line-height) var(--sp-type-label-family), sans-serif; }
  .sp-type-sample { margin: 0; min-inline-size: 0; overflow-wrap: anywhere; }
  .sp-type-sample { font-family: var(--_family), sans-serif; font-size: var(--_size); line-height: var(--_line); font-weight: var(--_weight); letter-spacing: var(--_tracking); }
  .sp-type-row[data-role='code'] .sp-type-sample { font-family: var(--_family), monospace; }
  @media (max-width: 40rem) { .sp-type-row { grid-template-columns: 1fr; gap: var(--sp-prim-space-1); } }

  .sp-density-row { display: flex; flex-wrap: wrap; gap: var(--sp-prim-space-6); align-items: baseline; }
  .sp-density-row span { font-weight: var(--sp-font-weight-emphasis); }

  .sp-elevation-stage { padding: var(--sp-prim-space-8) var(--sp-prim-space-6); background: var(--sp-color-background-default); border: var(--sp-border-width-default) solid var(--sp-color-border-subtle); border-radius: var(--sp-surface-radius); }
  .sp-elevation-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr)); gap: var(--sp-prim-space-8) var(--sp-prim-space-6); }
  .sp-tile { display: grid; align-content: start; gap: var(--sp-prim-space-1); min-block-size: 7rem; padding: var(--sp-prim-space-4); background: var(--sp-color-surface-elevated); border: var(--sp-border-width-default) solid var(--sp-color-border-subtle); border-radius: var(--sp-surface-radius); }
  .sp-tile strong { font: var(--sp-type-label-weight) var(--sp-type-label-size) / var(--sp-type-label-line-height) var(--sp-type-label-family), sans-serif; }
  .sp-tile small { color: var(--sp-color-foreground-muted); font-size: var(--sp-type-caption-size); line-height: var(--sp-type-caption-line-height); }
  /* The scale: both layers read the role's geometry and the shared Semantic Color shadow roles. */
  .sp-tile[data-elevation] { box-shadow:
    0 var(--_contact-y) var(--_contact-blur) var(--sp-color-shadow-elevation-contact),
    0 var(--_ambient-y) var(--_ambient-blur) var(--sp-color-shadow-elevation-ambient); }
  /* Style recipes: the component tokens that Style resolves, as consumed by Field, Surface and Popover. */
  .sp-tile[data-family='field'] { box-shadow: ${elevationShadow('field')}; }
  .sp-tile[data-family='surface'] { box-shadow: ${elevationShadow('surface')}; border-color: var(--sp-surface-border); background: var(--sp-surface-background); }
  .sp-tile[data-family='popover'] { box-shadow: ${elevationShadow('popover')}; border-color: var(--sp-surface-border); background: var(--sp-surface-background); }
  .sp-tile[data-family='dropdown-menu'] { box-shadow: ${elevationShadow('dropdown-menu')}; border-color: var(--sp-surface-border); background: var(--sp-surface-background); }
  .sp-tile[data-focus] { box-shadow: 0 0 0 var(--_ring-offset) var(--sp-color-background-default), 0 0 0 calc(var(--_ring-offset) + var(--_ring-width)) var(--sp-color-focus-ring-default); }
  @media (forced-colors: active) { .sp-tile { box-shadow: none !important; border-color: CanvasText; } .sp-tile[data-focus] { outline: var(--_ring-width) solid Highlight; outline-offset: var(--_ring-offset); } }
`;
