import { css } from 'lit';
import { durationOf, motionDuration, motionEasing } from '../shared/motion.js';

const standard = motionEasing('standard');
const loop = motionEasing('loop');

/*
 * Progress metrics. Every size, color and duration is a Progress Component token, read through a local
 * `--_` alias. Linear tracks are 4 / 8 / 12 and circular rings are 20 (the base icon size) / 48 / 64, with
 * strokes from the border and spacing roles. The track and fill follow the Style Field radius
 * (8 / 12 / pill / 0), capped at half the thickness so a pill never over-rounds. Color: a neutral
 * rail with a hairline edge, and a fill per tone. Primary follows Brand; success, warning and
 * danger are Semantic status roles. Warning is a light yellow, so its fill carries a darker edge
 * to keep 3:1 against the rail. Text uses the Density type roles, so Relaxed and Compact scale it.
 *
 * Motion. A determinate linear fill spans the track and slides with translate (by --progress-value,
 * which ui-sdk writes), so a value change runs on the compositor and the rounded end keeps its shape. It
 * moves over the Progress fill duration on the standard curve. Indeterminate linear sweeps a highlight along the track at the Skeleton cycle time with
 * the Motion loop easing; circular turns at the Spinner ring speed. Under reduced motion both stop:
 * linear becomes a still diagonal-stripe track and circular a still dashed ring, so an unknown amount
 * of work never looks like a measured value.
 *
 * Direction: the fill grows from the inline start. The conic ring is mirrored under rtl.
 */
export const progressStyles = css`
  :host {
    --_track: var(--sp-progress-track-size-base);
    --_ring: var(--sp-progress-ring-size-base);
    --_stroke: var(--sp-progress-ring-stroke-base);
    --_radius: var(--sp-progress-radius);
    --_gap: var(--sp-progress-gap);
    --_fill: var(--sp-progress-fill-primary);
    --_edge: var(--sp-progress-fill-edge-primary);
    --_rail: var(--sp-progress-rail);
    --_rail-edge: var(--sp-progress-rail-border);
    --_ring-rail: var(--sp-progress-ring-rail);
    --_stripe-size: var(--sp-progress-stripe-size);
    --_stripe: color-mix(in srgb, var(--sp-progress-stripe-color) var(--sp-progress-stripe-opacity), transparent);
    --_current-rail: color-mix(in srgb, currentColor var(--sp-progress-current-rail-opacity), transparent);
    --_sweep: calc(100% / 3);
    --_sweep-duration: ${durationOf('--sp-progress-indeterminate-duration')};
    --_spin-duration: ${durationOf('--sp-progress-ring-duration')};
    --_fill-duration: ${durationOf('--sp-progress-fill-duration')};
    --_stripe-duration: ${durationOf('--sp-progress-stripe-duration')};
    --_foreground: var(--sp-progress-foreground);
    --_muted: var(--sp-progress-muted-foreground);
    --_label-family: var(--sp-type-label-family);
    --_label-size: var(--sp-type-label-size);
    --_label-line: var(--sp-type-label-line-height);
    --_label-weight: var(--sp-type-label-weight);
    --_label-spacing: var(--sp-type-label-letter-spacing);
    --_small-size: var(--sp-type-body-small-size);
    --_small-line: var(--sp-type-body-small-line-height);

    display: block;
    min-inline-size: 0;
    max-inline-size: 100%;
    color: var(--_foreground);
    font-family: var(--sp-type-body-family), sans-serif;
  }
  :host([shape='circular']) { display: inline-flex; vertical-align: middle; }
  :host([hidden]), [hidden] { display: none; }
  :host([size='sm']) {
    --_track: var(--sp-progress-track-size-sm);
    --_ring: var(--sp-progress-ring-size-sm);
    --_stroke: var(--sp-progress-ring-stroke-sm);
    --_label-family: var(--sp-type-label-small-family);
    --_label-size: var(--sp-type-label-small-size);
    --_label-line: var(--sp-type-label-small-line-height);
    --_label-weight: var(--sp-type-label-small-weight);
    --_label-spacing: var(--sp-type-label-small-letter-spacing);
  }
  :host([size='lg']) {
    --_track: var(--sp-progress-track-size-lg);
    --_ring: var(--sp-progress-ring-size-lg);
    --_stroke: var(--sp-progress-ring-stroke-lg);
  }

  /* Tone: fill, fill edge. */
  :host([tone='neutral']) { --_fill: var(--sp-progress-fill-neutral); --_edge: var(--sp-progress-fill-edge-neutral); }
  :host([tone='success']) { --_fill: var(--sp-progress-fill-success); --_edge: var(--sp-progress-fill-edge-success); }
  :host([tone='warning']) { --_fill: var(--sp-progress-fill-warning); --_edge: var(--sp-progress-fill-edge-warning); }
  :host([tone='danger']) { --_fill: var(--sp-progress-fill-danger); --_edge: var(--sp-progress-fill-edge-danger); }
  /* Complete: a Primary bar that finishes turns to the success role. Other tones keep their meaning. */
  :host([status='complete'][tone='primary']) { --_fill: var(--sp-progress-fill-success); --_edge: var(--sp-progress-fill-edge-success); }
  /* Current: draws in the surrounding text color, for a button label or a colored row. */
  :host([tone='current']) {
    color: inherit;
    --_fill: currentColor;
    --_edge: currentColor;
    --_rail: var(--_current-rail);
    --_rail-edge: transparent;
    --_ring-rail: var(--_current-rail);
  }

  * { box-sizing: border-box; }
  ui-progress { display: flex; flex-direction: column; gap: var(--_gap); min-inline-size: 0; inline-size: 100%; }
  :host([shape='circular']) ui-progress { flex-direction: row; align-items: center; inline-size: auto; }

  .header[hidden] { display: none; }
  .header { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: var(--_gap); min-inline-size: 0; }
  .label {
    min-inline-size: 0;
    font-family: var(--_label-family), sans-serif;
    font-size: var(--_label-size);
    line-height: var(--_label-line);
    font-weight: var(--_label-weight);
    letter-spacing: var(--_label-spacing);
    overflow-wrap: anywhere;
  }
  .value {
    display: block;
    margin-inline-start: auto;
    color: var(--_muted);
    font-family: var(--_label-family), sans-serif;
    font-size: var(--_label-size);
    line-height: var(--_label-line);
    font-weight: var(--sp-font-weight-body);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .value:empty { display: none; }
  .description {
    color: var(--_muted);
    font-family: var(--sp-type-body-small-family), sans-serif;
    font-size: var(--_small-size);
    line-height: var(--_small-line);
    letter-spacing: var(--sp-type-body-small-letter-spacing);
    overflow-wrap: anywhere;
  }

  /* Linear. ui-sdk gives the indicator an inline width; a determinate fill overrides it with the full track
     and is translated back by the part that is not done, so the value animates as a transform. */
  ui-progress-track {
    position: relative;
    display: block;
    flex: none;
    overflow: hidden;
    inline-size: 100%;
    block-size: var(--_track);
    border-radius: min(var(--_radius), calc(var(--_track) / 2));
    background: var(--_rail);
    box-shadow: inset 0 0 0 var(--sp-border-width-default) var(--_rail-edge);
  }
  ui-progress-indicator {
    position: absolute;
    inset-block: 0;
    inset-inline-start: 0;
    display: block;
    border-radius: inherit;
    background-color: var(--_fill);
    box-shadow: inset 0 0 0 var(--sp-border-width-default) var(--_edge);
  }
  :host(:not([shape='circular'])) ui-progress-indicator:not([data-indeterminate]) {
    inline-size: 100% !important;
    translate: calc(var(--progress-value, 0%) - 100%) 0;
    transition: translate var(--_fill-duration) ${standard};
  }
  :host(:not([shape='circular'])) ui-progress-indicator:not([data-indeterminate]):dir(rtl) { translate: calc(100% - var(--progress-value, 0%)) 0; }
  :host([striped]) ui-progress-indicator,
  :host([animated]) ui-progress-indicator {
    background-image: linear-gradient(45deg, var(--_stripe) 25%, transparent 25%, transparent 50%, var(--_stripe) 50%, var(--_stripe) 75%, transparent 75%, transparent);
    background-size: var(--_stripe-size) var(--_stripe-size);
  }
  :host([animated]) ui-progress-indicator:not([data-indeterminate]):not([data-complete]) {
    animation: stripes var(--_stripe-duration) linear infinite;
  }
  /* Indeterminate: a third of the track sweeps across. */
  ui-progress-indicator[data-indeterminate] {
    inline-size: var(--_sweep);
    transition: none;
    animation: sweep var(--_sweep-duration) ${loop} infinite;
  }
  ui-progress-indicator[data-indeterminate]:dir(rtl) { animation-name: sweep-rtl; }

  /* Circular: the track is the ring. The indicator fills it and paints the arc from --progress-value. */
  .ring {
    position: relative;
    display: grid;
    flex: none;
    place-items: center;
    inline-size: var(--progress-size, var(--_ring));
    block-size: var(--progress-size, var(--_ring));
  }
  .ring > * { grid-area: 1 / 1; }
  .ring ui-progress-track {
    inline-size: 100%;
    block-size: 100%;
    border-radius: var(--sp-radius-pill);
    background: var(--_ring-rail);
    box-shadow: none;
    overflow: visible;
    -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - var(--_stroke)), currentColor calc(100% - var(--_stroke) + var(--sp-border-width-default)));
    mask: radial-gradient(farthest-side, transparent calc(100% - var(--_stroke)), currentColor calc(100% - var(--_stroke) + var(--sp-border-width-default)));
  }
  .ring ui-progress-track:dir(rtl) { scale: -1 1; }
  .ring ui-progress-indicator {
    inset: 0;
    inline-size: 100% !important;
    border-radius: var(--sp-radius-pill);
    background-color: transparent;
    background-image: conic-gradient(from 0deg, var(--_fill) var(--progress-value, 0%), transparent 0);
    box-shadow: none;
    translate: none;
    transition: none;
  }
  .ring ui-progress-track[data-indeterminate] { animation: spin var(--_spin-duration) linear infinite; }
  .ring ui-progress-indicator[data-indeterminate] {
    animation: none;
    background-image: conic-gradient(from 0deg, var(--_fill) 25%, transparent 0);
  }
  .ring .value {
    position: relative;
    margin: 0;
    color: var(--_foreground);
    text-align: center;
  }
  :host([size='sm']) .ring .value { display: none; }
  .text { display: flex; flex-direction: column; min-inline-size: 0; }

  @keyframes sweep {
    from { transform: translateX(-100%); }
    to { transform: translateX(300%); }
  }
  @keyframes sweep-rtl {
    from { transform: translateX(100%); }
    to { transform: translateX(-300%); }
  }
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
  @keyframes stripes {
    from { background-position: var(--_stripe-size) 0; }
    to { background-position: 0 0; }
  }

  /* Reduced motion: nothing moves. Unknown progress is a still stripe track or a still dashed ring. */
  @media (prefers-reduced-motion: reduce) {
    ui-progress-indicator,
    :host(:not([shape='circular'])) ui-progress-indicator:not([data-indeterminate]) { transition: none; }
    :host([animated]) ui-progress-indicator:not([data-indeterminate]):not([data-complete]) { animation: none; }
    ui-progress-indicator[data-indeterminate],
    ui-progress-indicator[data-indeterminate]:dir(rtl) {
      animation: none;
      inline-size: 100%;
      background-image: linear-gradient(45deg, var(--_stripe) 25%, transparent 25%, transparent 50%, var(--_stripe) 50%, var(--_stripe) 75%, transparent 75%, transparent);
      background-size: var(--_stripe-size) var(--_stripe-size);
    }
    .ring ui-progress-track[data-indeterminate] { animation: none; }
    .ring ui-progress-indicator[data-indeterminate] {
      background-size: auto;
      background-image: repeating-conic-gradient(from 0deg, var(--_fill) 0 6.25%, transparent 6.25% 12.5%);
    }
  }

  @media (forced-colors: active) {
    :host, :host([tone]), :host([status][tone]) { --_fill: Highlight; --_edge: Highlight; --_rail: Canvas; --_rail-edge: CanvasText; --_ring-rail: GrayText; --_stripe: Canvas; }
    :host([tone='current']) { --_fill: currentColor; --_edge: currentColor; --_rail: Canvas; --_rail-edge: currentColor; --_ring-rail: GrayText; }
    ui-progress-track, ui-progress-indicator { forced-color-adjust: none; }
    .value { color: CanvasText; }
  }
`;
