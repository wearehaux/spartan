import { css } from 'lit';
import { elevationShadow } from '../../components/shared/elevation.js';
import { motionDuration, motionEasing } from '../../components/shared/motion.js';

// Empty state. A centered column on transparent ground, so it sits in a page, a panel or a card. The default
// illustration is built from tokens: a raised tile (Surface background, border and raised elevation, control
// radius) holding a glyph, over two ghost cards (muted surface, subtle border) tilted to either side. The
// glyph is muted foreground; `kind="error"` turns the tile to the Danger surface and text roles. Type steps
// with size (label, subheading, title roles); spacing is Density space; layout is logical.
//
// Motion. Only under [data-entering] (the `animate` attribute or play()): the four pieces rise by Density
// space 2 and fade over the fast duration on the emphasized curve, 80ms apart (240ms + 150ms = 390ms). The
// ghost cards fan out from behind the tile over the same time. The "Learn more" arrow nudges on hover. Reduced
// motion fades every piece together and drops the fan and nudge.
export const emptyStateStyles = css`
  :host {
    --_tile: var(--sp-density-space-16);
    --_glyph: calc(var(--sp-density-control-icon-size-large) * 1.25);
    --_gap: var(--sp-density-space-2);
    --_pad: var(--sp-density-space-8);
    --_tile-bg: var(--sp-surface-background);
    --_tile-fg: var(--sp-color-foreground-muted);
    --_tile-border: var(--sp-surface-border);
    --_ghost-bg: var(--sp-color-surface-muted);
    --_ghost-border: var(--sp-color-border-default);
    --_tilt: 8deg;
    --_shift: var(--sp-density-space-4);
    --_rise: var(--sp-density-space-2);
    --_fast: ${motionDuration('fast')};
    --_instant: ${motionDuration('instant')};
    --_enter: ${motionEasing('emphasized')};
    --_standard: ${motionEasing('standard')};
    --_type-family: var(--sp-type-subheading-family);
    --_type-size: var(--sp-type-subheading-size);
    --_type-weight: var(--sp-type-subheading-weight);
    --_type-line: var(--sp-type-subheading-line-height);
    --_type-tracking: var(--sp-type-subheading-letter-spacing);

    display: block;
    min-inline-size: 0;
    color: var(--sp-color-foreground-default);
    font-family: var(--sp-type-body-small-family), system-ui, sans-serif;
    font-size: var(--sp-type-body-small-size);
    line-height: var(--sp-type-body-small-line-height);
    letter-spacing: var(--sp-type-body-small-letter-spacing);
  }
  :host([hidden]) { display: none; }
  :host([size='sm']) {
    --_tile: var(--sp-density-space-12);
    --_glyph: var(--sp-density-control-icon-size-large);
    --_gap: var(--sp-density-space-1-5);
    --_pad: var(--sp-density-space-4);
    --_shift: var(--sp-density-space-3);
    --_type-family: var(--sp-type-label-family);
    --_type-size: var(--sp-type-label-size);
    --_type-weight: var(--sp-type-label-weight);
    --_type-line: var(--sp-type-label-line-height);
    --_type-tracking: var(--sp-type-label-letter-spacing);
  }
  :host([size='lg']) {
    --_tile: calc(var(--sp-density-space-16) * 1.25);
    --_glyph: calc(var(--sp-density-control-icon-size-large) * 1.75);
    --_gap: var(--sp-density-space-3);
    --_pad: var(--sp-density-space-12);
    --_shift: var(--sp-density-space-6);
    --_type-family: var(--sp-type-title-family);
    --_type-size: var(--sp-type-title-size);
    --_type-weight: var(--sp-type-title-weight);
    --_type-line: var(--sp-type-title-line-height);
    --_type-tracking: var(--sp-type-title-letter-spacing);
    font-size: var(--sp-type-body-size);
    line-height: var(--sp-type-body-line-height);
  }
  :host([kind='error']) {
    --_tile-bg: var(--sp-color-danger-surface);
    --_tile-fg: var(--sp-color-danger-text);
    --_tile-border: var(--sp-color-danger-border);
  }
  * { box-sizing: border-box; }
  [hidden] { display: none !important; }

  .base {
    container: empty / inline-size;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--_gap);
    padding: var(--_pad);
    text-align: center;
  }

  .illustration { display: grid; place-items: center; margin-block-end: var(--_gap); }
  .art { position: relative; display: grid; place-items: center; inline-size: calc(var(--_tile) + 2 * var(--_shift)); block-size: calc(var(--_tile) + var(--_shift)); }
  .tile, .ghost { grid-area: 1 / 1; inline-size: var(--_tile); block-size: var(--_tile); border-radius: var(--sp-density-control-radius-large); }
  .tile {
    position: relative;
    display: grid;
    place-items: center;
    border: var(--sp-border-width-default) solid var(--_tile-border);
    background: var(--_tile-bg);
    color: var(--_tile-fg);
    box-shadow: ${elevationShadow('raised')};
  }
  .tile svg { inline-size: var(--_glyph); block-size: var(--_glyph); }
  .ghost { border: var(--sp-border-width-default) solid var(--_ghost-border); background: var(--_ghost-bg); scale: 0.86; }
  .ghost-start { translate: calc(-1 * var(--_shift)) var(--sp-density-space-1); rotate: calc(-1 * var(--_tilt)); }
  .ghost-end { translate: var(--_shift) var(--sp-density-space-1); rotate: var(--_tilt); }
  :host(:dir(rtl)) .ghost-start { translate: var(--_shift) var(--sp-density-space-1); rotate: var(--_tilt); }
  :host(:dir(rtl)) .ghost-end { translate: calc(-1 * var(--_shift)) var(--sp-density-space-1); rotate: calc(-1 * var(--_tilt)); }

  .heading { margin: 0; font-family: var(--_type-family), system-ui, sans-serif; font-size: var(--_type-size); font-weight: var(--_type-weight); line-height: var(--_type-line); letter-spacing: var(--_type-tracking); text-wrap: balance; overflow-wrap: anywhere; }
  .description { max-inline-size: calc(var(--sp-size-min-target) * 9); color: var(--sp-color-foreground-muted); text-wrap: pretty; overflow-wrap: anywhere; }
  .actions { display: flex; flex-direction: column; align-items: center; gap: var(--sp-density-space-3); margin-block-start: var(--_gap); }
  .buttons { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--sp-density-space-2); }
  .learn-more {
    display: inline-flex;
    align-items: center;
    gap: var(--sp-density-space-1);
    min-block-size: var(--sp-size-min-target);
    padding-inline: var(--sp-density-space-1);
    border-radius: var(--sp-radius-control);
    color: var(--sp-color-primary-text);
    font-weight: var(--sp-font-weight-emphasis);
    text-decoration: none;
  }
  .learn-more svg { inline-size: var(--sp-density-control-icon-size-small); block-size: var(--sp-density-control-icon-size-small); transition: translate var(--_fast) var(--_standard); }
  :host(:dir(rtl)) .learn-more svg { scale: -1 1; }
  @media (hover: hover) {
    .learn-more:hover { text-decoration: underline; text-underline-offset: var(--sp-density-space-0-5); }
    .learn-more:hover svg { translate: var(--sp-density-space-0-5) 0; }
    :host(:dir(rtl)) .learn-more:hover svg { translate: calc(-1 * var(--sp-density-space-0-5)) 0; }
  }
  .learn-more:focus-visible { outline: var(--sp-card-focus-width) solid var(--sp-card-focus-color); outline-offset: var(--sp-card-focus-offset); }

  /* Entrance: split and staggered, 80ms apart, under 400ms in total. The hidden state lives in the keyframe. */
  :host([data-entering]) .piece { animation: rise var(--_fast) var(--_enter) backwards; animation-delay: calc(var(--i, 0) * 80ms); }
  :host([data-entering]) .ghost { animation: fan var(--_fast) var(--_enter) backwards; animation-delay: 40ms; }
  @keyframes rise { from { opacity: 0; translate: 0 var(--_rise); } }
  @keyframes fan { from { opacity: 0; translate: 0 0; rotate: 0deg; } }

  @container empty (inline-size < 20rem) {
    .buttons { flex-direction: column; align-items: stretch; inline-size: 100%; }
  }

  @media (prefers-reduced-motion: reduce) {
    :host([data-entering]) .piece { animation: fade var(--_fast) var(--_standard) backwards; animation-delay: 0s; }
    :host([data-entering]) .ghost { animation: none; }
    .learn-more svg { transition: none; }
    @media (hover: hover) { .learn-more:hover svg, :host(:dir(rtl)) .learn-more:hover svg { translate: none; } }
    @keyframes fade { from { opacity: 0; } }
  }

  @media (forced-colors: active) {
    .tile { border-color: CanvasText; background: Canvas; color: CanvasText; box-shadow: none; }
    .ghost { border-color: GrayText; background: Canvas; }
    .learn-more { color: LinkText; }
    .learn-more:focus-visible { outline-color: Highlight; }
  }
`;
