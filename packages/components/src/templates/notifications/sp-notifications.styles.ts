import { css } from 'lit';
import { elevationShadow } from '../../components/shared/elevation.js';
import { motionDuration, motionEasing } from '../../components/shared/motion.js';

// Notifications. The inline panel is a Surface (Style owns its radius, fill, border and shadow), the popover
// variant reuses the Popover surface around the same panel. Rows use Semantic surface and foreground roles;
// the unread dot is the Information status role and focus is the System focus role. Every target is at least
// the minimum target size: the unread dot sits inside a full-size Mark as read button, and the small
// buttons grow their hit area with a transparent ::before.
//
// Motion. With `animate`, rows stagger in on first render (fade and a short rise, base duration on the
// emphasized curve, 35 ms apart, capped so the whole entrance stays under 400 ms). A pushed arrival opens its
// row with grid-template-rows 0fr to 1fr while it fades and drops in. Marking read fades and shrinks the dot
// over the fast duration on the standard curve, as an interruptible transition. The bell count ticks up with a
// short rise. Reduced motion drops every movement and keeps fades of 150 ms.
export const notificationsStyles = css`
  :host {
    --_gap: var(--sp-density-space-3);
    --_pad-x: var(--sp-density-space-4);
    --_pad-y: var(--sp-density-space-3);
    --_radius: var(--sp-surface-radius);
    --_fg: var(--sp-color-foreground-default);
    --_muted: var(--sp-color-foreground-muted);
    --_unread: var(--sp-color-information-default);
    --_row-unread: var(--sp-color-surface-faint);
    --_row-hover: var(--sp-color-surface-subtle);
    --_divider: var(--sp-color-border-subtle);
    --_target: var(--sp-size-min-target);
    --_focus: var(--sp-color-system-focus);
    --_focus-width: var(--sp-button-focus-width);
    --_dot: var(--sp-density-space-2);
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
  :host([variant='popover']) { display: inline-block; container-type: normal; }
  *, *::before, *::after { box-sizing: border-box; }

  .sr { position: absolute; inline-size: 2px; block-size: 2px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .icon { display: block; inline-size: 100%; block-size: 100%; }

  .panel {
    display: flex; flex-direction: column; min-inline-size: 0;
    border: var(--sp-surface-border-width) solid var(--sp-surface-border); border-radius: var(--_radius);
    background: var(--sp-surface-background); box-shadow: ${elevationShadow('surface')};
    overflow: hidden;
  }
  .popover-content .panel { border: 0; border-radius: 0; box-shadow: none; background: transparent; }

  .header { display: flex; align-items: center; justify-content: space-between; gap: var(--_gap); padding-block: var(--_pad-y) 0; padding-inline: var(--_pad-x) var(--sp-density-space-2); }
  .heading { display: flex; align-items: center; gap: var(--sp-density-space-2); min-inline-size: 0; }
  .title {
    font-family: var(--sp-type-subheading-family), system-ui, sans-serif; font-size: var(--sp-type-subheading-size);
    font-weight: var(--sp-type-subheading-weight); line-height: var(--sp-type-subheading-line-height); letter-spacing: var(--sp-type-subheading-letter-spacing);
  }
  .start-icon { display: block; inline-size: var(--sp-button-icon-size-sm); block-size: var(--sp-button-icon-size-sm); }

  .hit { position: relative; }
  .hit::before { content: ''; position: absolute; inset-block: min(0px, calc((100% - var(--_target)) / 2)); inset-inline: min(0px, calc((100% - var(--_target)) / 2)); }

  .tabs { display: block; padding-inline: var(--_pad-x); }
  .tabs::part(panel) { margin-inline: calc(-1 * var(--_pad-x)); }
  .tab-label { display: inline-flex; align-items: center; gap: var(--sp-density-space-1-5); }
  .tab-count {
    min-inline-size: var(--sp-density-space-5); padding-inline: var(--sp-density-space-1); border-radius: var(--sp-radius-pill);
    background: var(--sp-color-surface-muted); color: var(--_fg); font-size: var(--sp-type-caption-size); line-height: var(--sp-type-caption-line-height);
    text-align: center; font-variant-numeric: tabular-nums;
  }

  .list { list-style: none; margin: 0; padding: 0; }
  .item { display: grid; grid-template-rows: 1fr; }
  .item + .item .row { border-block-start: var(--sp-border-width-default) solid var(--_divider); }
  .row {
    position: relative; display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: start; gap: var(--_gap);
    min-block-size: 0; overflow: hidden; padding-block: var(--_pad-y); padding-inline: var(--_pad-x) var(--sp-density-space-1);
    transition: background-color var(--_change) var(--_change-ease);
  }
  .item[data-unread] .row { background: var(--_row-unread); }
  @media (hover: hover) { .row:hover { background: var(--_row-hover); } }

  .avatar { margin-block-start: var(--sp-density-space-0-5); }
  .body { display: grid; gap: var(--sp-density-space-1); min-inline-size: 0; }
  .sentence, .excerpt, .status, .empty-title, .empty-text { margin: 0; }
  .sentence { overflow-wrap: anywhere; }
  .actor { font-weight: var(--sp-font-weight-emphasis); }
  .target { color: var(--_fg); font-weight: var(--sp-font-weight-emphasis); text-decoration: underline; text-decoration-color: var(--sp-color-border-strong); text-underline-offset: 0.2em; border-radius: var(--sp-selection-radius); }
  @media (hover: hover) { .target:hover { text-decoration-color: currentColor; } }
  .target:focus-visible, .mark-read:focus-visible, .status:focus-visible { outline: var(--_focus-width) solid var(--_focus); outline-offset: 2px; }
  .excerpt {
    padding-inline-start: var(--sp-density-space-2-5); border-inline-start: var(--sp-border-width-emphasis) solid var(--sp-color-border-default);
    color: var(--_muted); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
  }
  .time { color: var(--_muted); font-size: var(--sp-type-caption-size); line-height: var(--sp-type-caption-line-height); font-variant-numeric: tabular-nums; }
  .actions { display: flex; flex-wrap: wrap; gap: var(--sp-density-space-2); padding-block-start: var(--sp-density-space-1); }
  .status { display: inline-flex; align-items: center; gap: var(--sp-density-space-1); color: var(--_muted); font-size: var(--sp-type-body-small-size); line-height: var(--sp-type-body-small-line-height); animation: fade var(--_change) var(--_change-ease); border-radius: var(--sp-selection-radius); }
  .status .icon { inline-size: var(--sp-button-icon-size-sm); block-size: var(--sp-button-icon-size-sm); }
  .status[data-response='accepted'] { color: var(--sp-color-success-text); }

  /* The unread dot, centered in a full-size Mark as read button. */
  .mark { position: relative; display: grid; place-items: center; inline-size: var(--_target); block-size: var(--_target); margin-block-start: calc(-1 * var(--sp-density-space-2)); }
  .dot {
    inline-size: var(--_dot); block-size: var(--_dot); border-radius: var(--sp-radius-pill); background: var(--_unread);
    opacity: 0; scale: 0.5;
    transition: opacity var(--_change) var(--_change-ease), scale var(--_change) var(--_change-ease);
  }
  .item[data-unread] .dot { opacity: 1; scale: 1; }
  .mark-read {
    position: absolute; inset: 0; margin: 0; padding: 0; border: 0; border-radius: var(--sp-selection-radius);
    background: transparent; cursor: pointer; -webkit-tap-highlight-color: transparent;
  }
  @media (hover: hover) { .mark-read:hover { background: var(--sp-color-surface-muted); } }

  .empty { display: grid; justify-items: center; gap: var(--sp-density-space-1); padding-block: var(--sp-density-space-10); padding-inline: var(--_pad-x); text-align: center; }
  .empty-icon { inline-size: var(--sp-density-space-8); block-size: var(--sp-density-space-8); padding: var(--sp-density-space-1-5); margin-block-end: var(--sp-density-space-2); border-radius: var(--sp-radius-pill); background: var(--sp-color-surface-muted); color: var(--_muted); }
  .empty-title { font-weight: var(--sp-font-weight-emphasis); }
  .empty-text { color: var(--_muted); font-size: var(--sp-type-body-small-size); line-height: var(--sp-type-body-small-line-height); }

  /* Popover variant: a bell with the unread count on its corner. */
  .bell { position: relative; display: inline-flex; }
  .popover::part(panel) { padding: 0; inline-size: min(calc(var(--sp-density-space-16) * 6), calc(100vw - 2 * var(--sp-density-space-4))); }
  .trigger .icon { inline-size: var(--sp-button-icon-size-base); block-size: var(--sp-button-icon-size-base); }
  .count { position: absolute; inset-block-start: calc(-1 * var(--sp-density-space-1)); inset-inline-end: calc(-1 * var(--sp-density-space-1)); pointer-events: none; overflow: hidden; }
  .tick { display: inline-block; font-variant-numeric: tabular-nums; }
  .tick[data-tick] { animation: tick var(--_change) var(--_enter-ease); }

  /* Entrance and arrival. */
  :host([data-entering]) .item { animation: rise var(--_enter) var(--_enter-ease) both; animation-delay: calc(var(--_i) * 35ms); }
  .item[data-arrived] { animation: open var(--_enter) var(--_enter-ease); }
  .item[data-arrived] .row { animation: drop var(--_enter) var(--_enter-ease); }

  @keyframes rise { from { opacity: 0; translate: 0 var(--_rise); } }
  @keyframes open { from { grid-template-rows: 0fr; } }
  @keyframes drop { from { opacity: 0; translate: 0 calc(-1 * var(--_rise)); } }
  @keyframes tick { from { opacity: 0; translate: 0 40%; } }
  @keyframes fade { from { opacity: 0; } }

  @container (inline-size < 17rem) {
    .header { flex-wrap: wrap; }
    .row { grid-template-columns: minmax(0, 1fr) auto; }
    .avatar { display: none; }
  }

  @media (prefers-reduced-motion: reduce) {
    @keyframes rise { from { opacity: 0; } }
    @keyframes drop { from { opacity: 0; } }
    @keyframes tick { from { opacity: 0; } }
    @keyframes open { from { grid-template-rows: 1fr; } }
    .dot { scale: 1; }
    :host([data-entering]) .item { animation-delay: 0ms; }
  }

  @media (forced-colors: active) {
    .dot { background: Highlight; forced-color-adjust: none; }
    .item[data-unread] .row { border-inline-start: var(--sp-border-width-emphasis) solid Highlight; }
    .panel { border-color: CanvasText; }
  }
`;
