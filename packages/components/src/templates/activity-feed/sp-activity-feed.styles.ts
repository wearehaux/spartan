import { css } from 'lit';
import { motionDuration, motionEasing } from '../../components/shared/motion.js';

// Activity feed. A plain timeline on the page surface: day headings use the label role, sentences the body
// role with bold entities at the emphasis weight, times the caption role in the muted foreground. Icon
// markers sit on the muted surface; the connector is the subtle border role. Comment markers take the
// Information status role so a reader can tell talk from changes at a glance.
//
// Motion. With `animate`, events stagger in on first render (fade and a short rise, 35 ms apart, capped so the
// whole entrance stays under 400 ms). A pushed event opens its row with grid-template-rows 0fr to 1fr and drops
// in at the top. An appended page fades in with the same stagger. A filter chosen with a pointer cross-fades
// the list over the fast duration; a keyboard choice swaps it at once. Reduced motion keeps only fades.
export const activityFeedStyles = css`
  :host {
    --_marker: var(--sp-avatar-size-32);
    --_glyph: var(--sp-button-icon-size-sm);
    --_row-gap: var(--sp-density-space-3);
    --_col-gap: var(--sp-density-space-3);
    --_line: var(--sp-color-border-subtle);
    --_line-width: var(--sp-border-width-emphasis);
    --_fg: var(--sp-color-foreground-default);
    --_muted: var(--sp-color-foreground-muted);
    --_target: var(--sp-size-min-target);
    --_enter: ${motionDuration('base')};
    --_enter-ease: ${motionEasing('emphasized')};
    --_change: ${motionDuration('fast')};
    --_change-ease: ${motionEasing('standard')};
    --_rise: var(--sp-density-space-2);

    display: block;
    container-type: inline-size;
    min-inline-size: 0;
    color: var(--_fg);
    font-family: var(--sp-type-body-family), system-ui, sans-serif;
    font-size: var(--sp-type-body-size);
    line-height: var(--sp-type-body-line-height);
    letter-spacing: var(--sp-type-body-letter-spacing);
  }
  :host([hidden]) { display: none; }
  :host([variant='compact']) {
    --_marker: var(--sp-avatar-size-24);
    --_glyph: var(--sp-density-space-3);
    --_row-gap: var(--sp-density-space-1-5);
    --_col-gap: var(--sp-density-space-2);
    --_line-width: var(--sp-border-width-default);
  }
  *, *::before, *::after { box-sizing: border-box; }
  .sr { position: absolute; inline-size: 2px; block-size: 2px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .icon { display: block; inline-size: 100%; block-size: 100%; }
  p { margin: 0; }

  .feed { display: grid; gap: var(--sp-density-space-4); min-inline-size: 0; }
  .filters { justify-self: start; max-inline-size: 100%; }
  .groups { display: grid; gap: var(--sp-density-space-5); transition: opacity var(--_change) var(--_change-ease); }
  :host([data-filtering]) .groups { animation: fade var(--_change) var(--_change-ease); }
  .group { display: grid; gap: var(--sp-density-space-2); }
  .day {
    color: var(--_muted); font-family: var(--sp-type-label-small-family), system-ui, sans-serif; font-size: var(--sp-type-label-small-size);
    font-weight: var(--sp-type-label-small-weight); line-height: var(--sp-type-label-small-line-height); letter-spacing: var(--sp-type-label-small-letter-spacing);
  }

  .events { list-style: none; margin: 0; padding: 0; }
  .event { position: relative; display: grid; grid-template-rows: 1fr; }
  .inner {
    display: grid; grid-template-columns: var(--_marker) minmax(0, 1fr) auto; align-items: start; column-gap: var(--_col-gap);
    min-block-size: 0; padding-block-end: var(--_row-gap);
  }
  /* The connector runs from this marker's center to the next marker's center, behind both markers. */
  .event:not(:last-child)::before {
    content: ''; position: absolute; inset-block: calc(var(--_marker) / 2) calc(-1 * var(--_marker) / 2);
    inset-inline-start: calc((var(--_marker) - var(--_line-width)) / 2); inline-size: var(--_line-width); background: var(--_line);
  }
  .marker { position: relative; z-index: 1; display: grid; place-items: center; inline-size: var(--_marker); block-size: var(--_marker); border-radius: var(--sp-radius-pill); background: var(--sp-color-surface-default); }
  .glyph {
    display: grid; place-items: center; inline-size: 100%; block-size: 100%; border-radius: var(--sp-radius-pill);
    border: var(--sp-border-width-default) solid var(--sp-color-border-default); background: var(--sp-color-surface-default); color: var(--_muted);
  }
  .glyph .icon { inline-size: var(--_glyph); block-size: var(--_glyph); }
  .glyph[data-icon='comment'] { border-color: var(--sp-color-information-border); background: var(--sp-color-information-surface); color: var(--sp-color-information-text); }
  .glyph[data-icon='create'], .glyph[data-icon='status'] { border-color: var(--sp-color-success-border); background: var(--sp-color-success-surface); color: var(--sp-color-success-text); }
  .glyph[data-icon='delete'] { border-color: var(--sp-color-danger-border); background: var(--sp-color-danger-surface); color: var(--sp-color-danger-text); }
  .content { display: grid; gap: var(--sp-density-space-1); min-inline-size: 0; padding-block-start: calc((var(--_marker) - 1lh) / 2); }
  .sentence { overflow-wrap: anywhere; color: var(--_muted); }
  .sentence strong { color: var(--_fg); font-weight: var(--sp-font-weight-emphasis); }
  .detail {
    padding-block: var(--sp-density-space-2); padding-inline: var(--sp-density-space-3); border-radius: var(--sp-surface-radius);
    border: var(--sp-surface-border-width) solid var(--sp-surface-border); background: var(--sp-surface-background); overflow-wrap: anywhere;
  }
  .time {
    padding-block-start: calc((var(--_marker) - 1lh) / 2); color: var(--_muted); white-space: nowrap; font-variant-numeric: tabular-nums;
    font-size: var(--sp-type-caption-size); line-height: var(--sp-type-body-line-height);
  }
  :host([variant='compact']) .sentence { font-size: var(--sp-type-body-small-size); line-height: var(--sp-type-body-small-line-height); }
  :host([variant='compact']) .content, :host([variant='compact']) .time { padding-block-start: calc((var(--_marker) - var(--sp-type-body-small-line-height)) / 2); }
  :host([variant='compact']) .time { line-height: var(--sp-type-body-small-line-height); }

  .more-row { display: flex; justify-content: center; }
  .hit { position: relative; }
  .hit::before { content: ''; position: absolute; inset-block: min(0px, calc((100% - var(--_target)) / 2)); inset-inline: min(0px, calc((100% - var(--_target)) / 2)); }

  .empty { display: grid; justify-items: center; gap: var(--sp-density-space-1); padding-block: var(--sp-density-space-8); text-align: center; }
  .empty-icon { inline-size: var(--sp-density-space-8); block-size: var(--sp-density-space-8); padding: var(--sp-density-space-1-5); margin-block-end: var(--sp-density-space-2); border-radius: var(--sp-radius-pill); background: var(--sp-color-surface-muted); color: var(--_muted); }
  .empty-title { font-weight: var(--sp-font-weight-emphasis); }
  .empty-text { color: var(--_muted); font-size: var(--sp-type-body-small-size); line-height: var(--sp-type-body-small-line-height); }

  /* Entrance, arrival and appended pages. */
  :host([data-entering]) .event, .event[data-appended] { animation: rise var(--_enter) var(--_enter-ease) both; animation-delay: calc(var(--_i) * 35ms); }
  .event[data-arrived] { animation: open var(--_enter) var(--_enter-ease); }
  .event[data-arrived] > .inner { overflow: hidden; animation: drop var(--_enter) var(--_enter-ease); }

  @keyframes rise { from { opacity: 0; translate: 0 var(--_rise); } }
  @keyframes drop { from { opacity: 0; translate: 0 calc(-1 * var(--_rise)); } }
  @keyframes open { from { grid-template-rows: 0fr; } }
  @keyframes fade { from { opacity: 0.2; } }

  @container (inline-size < 22rem) {
    .inner { grid-template-columns: var(--_marker) minmax(0, 1fr); }
    .time { grid-column: 2; padding-block-start: 0; }
  }

  @media (prefers-reduced-motion: reduce) {
    @keyframes rise { from { opacity: 0; } }
    @keyframes drop { from { opacity: 0; } }
    @keyframes open { from { grid-template-rows: 1fr; } }
    :host([data-entering]) .event, .event[data-appended] { animation-delay: 0ms; }
  }

  @media (forced-colors: active) {
    .event::before { background: CanvasText; forced-color-adjust: none; }
    .glyph { border: var(--sp-border-width-default) solid CanvasText; }
  }
`;
