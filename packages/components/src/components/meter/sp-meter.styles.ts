import { css } from 'lit';
import { durationOf, motionEasing } from '../shared/motion.js';

const standard = motionEasing('standard');

/*
 * Meter is a measurement inside a known range, so it never moves on its own and has no
 * indeterminate state. Every size, color and duration is a Meter Component token. They alias the same roles
 * as Progress, so the geometry matches (track 4 / 8 / 12, Style Field radius capped at half the thickness,
 * neutral rail with a hairline edge), and draws one of three bands, chosen from
 * `low`, `high` and `optimum` the way the native meter element does: optimal is the success role,
 * suboptimal the warning role (edged, because the yellow fill is light), critical the danger role.
 * Critical also draws diagonal stripes, so the band does not depend on color alone. Text uses the
 * Density type roles. The fill grows from the inline start in both directions.
 */
export const meterStyles = css`
  :host {
    --_track: var(--sp-meter-track-size-base);
    --_radius: var(--sp-meter-radius);
    --_gap: var(--sp-meter-gap);
    --_fill: var(--sp-meter-fill-optimal);
    --_edge: var(--sp-meter-fill-edge-optimal);
    --_rail: var(--sp-meter-rail);
    --_rail-edge: var(--sp-meter-rail-border);
    --_stripe-size: var(--sp-meter-stripe-size);
    --_stripe: color-mix(in srgb, var(--sp-meter-stripe-color) var(--sp-meter-stripe-opacity), transparent);
    --_fill-duration: ${durationOf('--sp-meter-fill-duration')};
    --_foreground: var(--sp-meter-foreground);
    --_muted: var(--sp-meter-muted-foreground);
    --_label-family: var(--sp-type-label-family);
    --_label-size: var(--sp-type-label-size);
    --_label-line: var(--sp-type-label-line-height);
    --_label-weight: var(--sp-type-label-weight);
    --_label-spacing: var(--sp-type-label-letter-spacing);

    display: block;
    min-inline-size: 0;
    max-inline-size: 100%;
    color: var(--_foreground);
    font-family: var(--sp-type-body-family), sans-serif;
  }
  :host([hidden]), [hidden] { display: none; }
  :host([size='sm']) {
    --_track: var(--sp-meter-track-size-sm);
    --_label-family: var(--sp-type-label-small-family);
    --_label-size: var(--sp-type-label-small-size);
    --_label-line: var(--sp-type-label-small-line-height);
    --_label-weight: var(--sp-type-label-small-weight);
    --_label-spacing: var(--sp-type-label-small-letter-spacing);
  }
  :host([size='lg']) { --_track: var(--sp-meter-track-size-lg); }

  :host([band='suboptimal']) { --_fill: var(--sp-meter-fill-suboptimal); --_edge: var(--sp-meter-fill-edge-suboptimal); }
  :host([band='critical']) { --_fill: var(--sp-meter-fill-critical); --_edge: var(--sp-meter-fill-edge-critical); }

  * { box-sizing: border-box; }
  ui-meter { display: flex; flex-direction: column; gap: var(--_gap); min-inline-size: 0; inline-size: 100%; }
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
  .end { display: flex; flex: none; flex-wrap: wrap; align-items: baseline; gap: var(--_gap); margin-inline-start: auto; max-inline-size: 100%; }
  .value, .band {
    display: block;
    color: var(--_muted);
    font-family: var(--_label-family), sans-serif;
    font-size: var(--_label-size);
    line-height: var(--_label-line);
    font-weight: var(--sp-font-weight-body);
    font-variant-numeric: tabular-nums;
  }
  .value { white-space: nowrap; }
  .value:empty { display: none; }
  .band { color: var(--_foreground); font-weight: var(--_label-weight); }
  .description {
    color: var(--_muted);
    font-family: var(--sp-type-body-small-family), sans-serif;
    font-size: var(--sp-type-body-small-size);
    line-height: var(--sp-type-body-small-line-height);
    letter-spacing: var(--sp-type-body-small-letter-spacing);
    overflow-wrap: anywhere;
  }

  ui-meter-track {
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
  ui-meter-indicator {
    position: absolute;
    inset-block: 0;
    inset-inline-start: 0;
    display: block;
    border-radius: inherit;
    background-color: var(--_fill);
    box-shadow: inset 0 0 0 var(--sp-border-width-default) var(--_edge);
    /* The fill spans the track and slides with translate by --meter-value (written by ui-sdk), so a value
       change runs on the compositor and the rounded end keeps its shape. */
    inline-size: 100% !important;
    translate: calc(var(--meter-value, 0%) - 100%) 0;
    transition: translate var(--_fill-duration) ${standard};
  }
  ui-meter-indicator:dir(rtl) { translate: calc(100% - var(--meter-value, 0%)) 0; }
  :host([band='critical']) ui-meter-indicator {
    background-image: linear-gradient(45deg, var(--_stripe) 25%, transparent 25%, transparent 50%, var(--_stripe) 50%, var(--_stripe) 75%, transparent 75%, transparent);
    background-size: var(--_stripe-size) var(--_stripe-size);
  }

  @media (prefers-reduced-motion: reduce) {
    ui-meter-indicator { transition: none; }
  }
  @media (forced-colors: active) {
    :host, :host([band]) { --_fill: Highlight; --_edge: Highlight; --_rail: Canvas; --_rail-edge: CanvasText; --_stripe: Canvas; }
    ui-meter-track, ui-meter-indicator { forced-color-adjust: none; }
    .value { color: CanvasText; }
  }
`;
