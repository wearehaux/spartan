import { css } from 'lit';
import { motionDuration, motionEasing } from '../../components/shared/motion.js';

// The stat cards read Semantic color and type roles, Density space and the Card, Badge, Progress and
// Segmented Control component roles through the composed primitives. The sparkline is the one current series,
// so it takes the Primary role (the dataviz accent), with a 10% wash of the same role under it.
export const statCardsStyles = css`
  :host {
    --_gap: var(--sp-density-space-3);
    --_inner-gap: var(--sp-density-space-2);
    --_spark-height: var(--sp-density-space-8);
    --_series: var(--sp-color-primary-default);
    --_muted: var(--sp-color-foreground-muted);
    --_stagger: calc(${motionDuration('instant')} * 0.6);
    display: block;
    container-type: inline-size;
    min-inline-size: 0;
    color: var(--sp-color-foreground-default);
    font-family: var(--sp-type-body-family), system-ui, sans-serif;
  }
  :host([hidden]) { display: none; }

  .base { display: grid; gap: var(--_gap); min-inline-size: 0; }
  .header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--_inner-gap); min-inline-size: 0; }
  .heading {
    font-family: var(--sp-type-subheading-family), system-ui, sans-serif;
    font-size: var(--sp-type-subheading-size);
    font-weight: var(--sp-type-subheading-weight);
    line-height: var(--sp-type-subheading-line-height);
    letter-spacing: var(--sp-type-subheading-letter-spacing);
    min-inline-size: 0;
  }
  .heading:empty { display: none; }
  .tools { display: flex; flex-wrap: wrap; align-items: center; gap: var(--_inner-gap); margin-inline-start: auto; }

  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, calc(var(--sp-density-space-16) * 2.5)), 1fr));
    gap: var(--_gap);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .item { display: grid; min-inline-size: 0; }
  .card { display: grid; min-inline-size: 0; }
  .content { display: grid; gap: var(--_inner-gap); min-inline-size: 0; }

  .label {
    color: var(--_muted);
    font-family: var(--sp-type-label-family), system-ui, sans-serif;
    font-size: var(--sp-type-label-size);
    font-weight: var(--sp-type-label-weight);
    line-height: var(--sp-type-label-line-height);
    letter-spacing: var(--sp-type-label-letter-spacing);
    overflow-wrap: anywhere;
  }
  .figure { display: flex; flex-wrap: wrap; align-items: baseline; gap: var(--_inner-gap); min-inline-size: 0; }
  .value {
    font-family: var(--sp-type-title-family), system-ui, sans-serif;
    font-size: var(--sp-type-title-size);
    font-weight: var(--sp-type-title-weight);
    line-height: var(--sp-type-title-line-height);
    letter-spacing: var(--sp-type-title-letter-spacing);
    /* Tabular digits while rolling, so the number does not shake as digits change width. */
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  :host([variant='compact']) .value {
    font-family: var(--sp-type-heading-family), system-ui, sans-serif;
    font-size: var(--sp-type-heading-size);
    font-weight: var(--sp-type-heading-weight);
    line-height: var(--sp-type-heading-line-height);
    letter-spacing: var(--sp-type-heading-letter-spacing);
  }
  .delta svg { inline-size: 100%; block-size: 100%; }
  .comparison {
    color: var(--_muted);
    font-family: var(--sp-type-caption-family), system-ui, sans-serif;
    font-size: var(--sp-type-caption-size);
    font-weight: var(--sp-type-caption-weight);
    line-height: var(--sp-type-caption-line-height);
    letter-spacing: var(--sp-type-caption-letter-spacing);
  }

  .spark { display: block; inline-size: 100%; block-size: var(--_spark-height); overflow: visible; }
  .spark-line {
    fill: none;
    stroke: var(--_series);
    stroke-width: 2px;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-dasharray: 1;
  }
  .spark-area { fill: var(--_series); opacity: 0.1; stroke: none; }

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

  /* Entrance, only with the animate attribute or play(). Each card runs its own sequence, 60 ms after the one
     before: it rises into place, then its sparkline draws and its value rolls up (in script, on the same
     stagger) while it settles, so a card never sits finished with a zero in it. */
  :host([data-entering]) .item {
    animation: sp-stat-rise ${motionDuration('slow')} ${motionEasing('emphasized')} backwards;
    animation-delay: calc(var(--_i) * var(--_stagger));
  }
  :host([data-entering]) .spark-line {
    animation: sp-stat-draw ${motionDuration('slow')} ${motionEasing('standard')} backwards;
    animation-delay: calc(var(--_i) * var(--_stagger) + ${motionDuration('fast')});
  }
  :host([data-entering]) .spark-area {
    animation: sp-stat-fade ${motionDuration('slow')} ${motionEasing('standard')} backwards;
    animation-delay: calc(var(--_i) * var(--_stagger) + ${motionDuration('base')});
  }
  /* Opacity arrives in the first half so the card is readable while it is still travelling. */
  @keyframes sp-stat-rise {
    from { opacity: 0; translate: 0 var(--sp-density-space-3); }
    50% { opacity: 1; }
  }
  @keyframes sp-stat-draw { from { stroke-dashoffset: 1; } }
  @keyframes sp-stat-fade { from { opacity: 0; } }

  /* Reduced motion: no travel and no drawing, only a short fade. play() sets data-entering="fade". */
  :host([data-entering='fade']) .item,
  :host([data-entering='fade']) .spark-line,
  :host([data-entering='fade']) .spark-area {
    animation: sp-stat-fade ${motionDuration('base')} linear backwards;
  }

  @container (inline-size < 30rem) {
    .tools { margin-inline-start: 0; }
  }

  @media (forced-colors: active) {
    .spark-line { stroke: CanvasText; }
    .spark-area { fill: transparent; }
  }
`;
