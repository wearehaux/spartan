import { css } from 'lit';
import { elevationShadow } from '../../components/shared/elevation.js';
import { motionDuration, motionEasing } from '../../components/shared/motion.js';

// Series colors follow the dataviz pairing of one accent and one de-emphasis hue: the current series is the
// Primary role, the comparison is the muted foreground role, dashed (line) so identity never rests on color
// alone. Grid and axes are recessive hairlines; text wears text roles, never a series color.
export const chartCardStyles = css`
  :host {
    --_current: var(--sp-color-primary-default);
    --_comparison: var(--sp-color-foreground-muted);
    --_grid: var(--sp-color-border-subtle);
    --_axis: var(--sp-color-foreground-muted);
    --_ring: var(--sp-card-background);
    --_plot-height: calc(var(--sp-density-space-16) * 3);
    --_gap: var(--sp-density-space-3);
    display: block;
    container-type: inline-size;
    min-inline-size: 0;
    color: var(--sp-color-foreground-default);
    font-family: var(--sp-type-body-family), system-ui, sans-serif;
  }
  :host([hidden]) { display: none; }

  .card { display: grid; min-inline-size: 0; }
  .tools { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sp-density-space-2); }
  .body { display: grid; gap: var(--_gap); min-inline-size: 0; }
  .legend { display: flex; flex-wrap: wrap; gap: var(--sp-chart-legend-gap); }
  .key { inline-size: 100%; block-size: 100%; overflow: visible; }
  .key path { fill: none; stroke-width: 2px; stroke-linecap: round; }
  .key-current path { stroke: var(--_current); }
  .key-comparison path { stroke: var(--_comparison); stroke-dasharray: 3 3; }
  .key-current rect { fill: var(--_current); }
  .key-comparison rect { fill: var(--_comparison); }

  .plot {
    position: relative;
    block-size: var(--_plot-height);
    min-inline-size: 0;
    border-radius: var(--sp-style-selection-radius);
    outline: none;
    touch-action: pan-y;
    cursor: crosshair;
  }
  .plot:focus-visible {
    outline: var(--sp-elevation-focus-width) solid var(--sp-color-system-focus);
    outline-offset: var(--sp-elevation-focus-offset);
  }
  .svg { position: absolute; inset: 0; display: block; overflow: visible; }

  .grid line { stroke: var(--_grid); stroke-width: 1; shape-rendering: crispEdges; }
  .axis text {
    fill: var(--_axis);
    font-family: var(--sp-type-caption-family), system-ui, sans-serif;
    font-size: var(--sp-type-caption-size);
    font-weight: var(--sp-type-caption-weight);
    letter-spacing: var(--sp-type-caption-letter-spacing);
    font-variant-numeric: tabular-nums;
  }

  .series { transition: opacity ${motionDuration('fast')} ${motionEasing('standard')}; }
  .series[data-hidden] { opacity: 0; }
  .line { fill: none; stroke-width: 2px; stroke-linecap: round; stroke-linejoin: round; }
  .line-current { stroke: var(--_current); }
  .line-comparison { stroke: var(--_comparison); stroke-dasharray: 6 4; }
  .area { fill: var(--_current); opacity: 0.1; }
  .bar { transform-box: fill-box; transform-origin: bottom; }
  .series-current .bar { fill: var(--_current); }
  .series-comparison .bar { fill: var(--_comparison); }

  .crosshair line { stroke: var(--sp-color-border-strong); stroke-width: 1; shape-rendering: crispEdges; }
  .crosshair .band { fill: var(--sp-color-surface-muted); }
  .dot { stroke: var(--_ring); stroke-width: 2px; }
  .dot-current { fill: var(--_current); }
  .dot-comparison { fill: var(--_comparison); }

  .tooltip {
    position: absolute;
    inset-block-start: var(--sp-density-space-2);
    inset-inline-start: 0;
    display: grid;
    gap: var(--sp-density-space-1);
    padding-block: var(--sp-tooltip-padding-y);
    padding-inline: var(--sp-chart-tooltip-padding-x);
    background: var(--sp-popover-background);
    color: var(--sp-popover-foreground);
    border: var(--sp-popover-border-width) solid var(--sp-popover-border);
    border-radius: var(--sp-style-selection-radius);
    box-shadow: ${elevationShadow('popover')};
    pointer-events: none;
    white-space: nowrap;
    font-family: var(--sp-type-caption-family), system-ui, sans-serif;
    font-size: var(--sp-type-caption-size);
    line-height: var(--sp-type-caption-line-height);
  }
  .tip-label { color: var(--sp-color-foreground-muted); }
  .tip-row { display: flex; align-items: center; gap: var(--sp-density-space-2); }
  .tip-row strong { font-weight: var(--sp-type-label-weight); font-variant-numeric: tabular-nums; }
  .tip-row span:last-child { color: var(--sp-color-foreground-muted); }
  .tip-key { inline-size: 12px; block-size: 2px; background: var(--_current); border-radius: 2px; }
  .tip-key-comparison { background: repeating-linear-gradient(90deg, var(--_comparison) 0 3px, transparent 3px 5px); }

  .sr {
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

  /* Entrance, only with animate or play(): the current line draws in, the comparison and the wash fade in, and
     bars grow from the baseline in order (the whole run inside 400 ms). */
  :host([data-entering]) .line-current {
    stroke-dasharray: 1;
    animation: sp-chart-draw ${motionDuration('slow')} ${motionEasing('standard')} backwards;
  }
  :host([data-entering]) .line-comparison,
  :host([data-entering]) .area {
    animation: sp-chart-fade ${motionDuration('slow')} ${motionEasing('standard')} backwards;
  }
  :host([data-entering]) .bar {
    animation: sp-chart-grow ${motionDuration('base')} ${motionEasing('emphasized')} backwards;
    animation-delay: calc(var(--_d) * ${motionDuration('base')});
  }
  @keyframes sp-chart-draw { from { stroke-dashoffset: 1; } }
  @keyframes sp-chart-fade { from { opacity: 0; } }
  @keyframes sp-chart-grow { from { transform: scaleY(0); opacity: 0; } }
  :host([data-entering='fade']) .line-current { stroke-dasharray: none; }
  :host([data-entering='fade']) .line-current,
  :host([data-entering='fade']) .line-comparison,
  :host([data-entering='fade']) .area,
  :host([data-entering='fade']) .bar {
    animation: sp-chart-fade ${motionDuration('base')} linear backwards;
  }

  @media (prefers-reduced-motion: reduce) {
    .series { transition-duration: ${motionDuration('fast')}; }
  }

  @media (forced-colors: active) {
    .line-current, .key-current path { stroke: CanvasText; }
    .line-comparison, .key-comparison path { stroke: GrayText; }
    .series-current .bar, .dot-current, .key-current rect { fill: CanvasText; }
    .series-comparison .bar, .dot-comparison, .key-comparison rect { fill: GrayText; }
    .area { fill: transparent; }
    .tooltip { border-color: CanvasText; forced-color-adjust: none; background: Canvas; color: CanvasText; }
    .tip-key { background: CanvasText; }
    .plot:focus-visible { outline-color: Highlight; }
  }
`;
