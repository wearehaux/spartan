import { css } from 'lit';
import { motionDuration, motionEasing } from '../shared/motion.js';

// One shadow root draws the group and every radio. The circle (`.box`) and dot are drawn beside an
// invisible `ui-radio` that fills the 44px target and owns pointer, keyboard and ARIA, as in Checkbox.
// Selection roles follow Primary; the System focus role stays brand-independent. The radio stays circular in every
// Style; boxed rows take the bounded multiline Field geometry.
// Motion: only a pointer selection animates. The dot of the clicked row scales in from half size with a
// fade over the fast duration on the emphasized curve, and the circle fill and border ease over the
// instant duration on the standard curve. Arrow keys move the selection, so a keyboard change, the
// previous dot leaving, and theme or Style changes repaint at once. The unselected dot stays laid out
// (transparent and half size) instead of display none, so the transition has a start. Reduced motion keeps
// the fade and drops the scale.
export const radioGroupStyles = css`
  :host {
    --_gap: var(--sp-radio-group-gap);
    --_copy-gap: var(--sp-radio-group-copy-gap);
    --_group-gap: var(--sp-radio-group-group-gap);
    --_font-size: var(--sp-radio-group-font-size);
    --_line-height: var(--sp-radio-group-line-height);
    --_target: var(--sp-radio-group-target-size);
    --_size: var(--sp-radio-group-size);
    --_dot: var(--sp-radio-group-dot-size);
    --_radius: var(--sp-radio-group-radius);
    --_border: var(--sp-radio-group-border-width);
    --_boxed-padding: var(--sp-radio-group-boxed-padding);
    --_boxed-radius: var(--sp-radio-group-boxed-radius);
    --_focus-offset: var(--sp-radio-group-focus-offset);
    --_focus-width: var(--sp-radio-group-focus-width);
    --_focus-color: var(--sp-radio-group-focus-color);
    --_enter: ${motionDuration('fast')};
    --_enter-curve: ${motionEasing('emphasized')};
    --_color-duration: ${motionDuration('instant')};
    --_ease: ${motionEasing('standard')};

    display: grid;
    gap: var(--_copy-gap);
    max-inline-size: 100%;
    min-inline-size: 0;
    color: var(--sp-color-foreground-default);
    font-family: var(--sp-font-family-body), sans-serif;
  }

  :host([hidden]),
  [hidden] {
    display: none;
  }

  * {
    box-sizing: border-box;
  }

  .label {
    font-size: var(--_font-size);
    line-height: var(--_line-height);
    font-weight: var(--sp-font-weight-emphasis);
  }

  .items {
    display: flex;
    flex-direction: column;
    gap: var(--_group-gap);
    min-inline-size: 0;
  }

  .items[data-orientation='horizontal'] {
    flex-direction: row;
    flex-wrap: wrap;
  }

  .description,
  .error {
    font-size: var(--sp-font-size-body-small);
    line-height: var(--sp-field-line-height-small);
    color: var(--sp-color-foreground-muted);
    overflow-wrap: anywhere;
  }

  .error {
    color: var(--sp-color-danger-text);
  }

  .row {
    display: flex;
    align-items: flex-start;
    gap: var(--_gap);
    min-inline-size: 0;
    max-inline-size: 100%;
    cursor: pointer;
  }

  .target {
    display: grid;
    place-items: center;
    position: relative;
    flex: none;
    inline-size: var(--_target);
    block-size: var(--_target);
  }

  .control {
    position: absolute;
    z-index: 1;
    inset: 0;
    display: block;
    inline-size: 100%;
    block-size: 100%;
    padding: 0;
    margin: 0;
    opacity: 0;
    outline: none;
    cursor: inherit;
  }

  .box {
    --_boundary: var(--_border);
    pointer-events: none;
    position: relative;
    display: grid;
    place-items: center;
    inline-size: var(--_size);
    block-size: var(--_size);
    border: var(--_boundary) solid var(--sp-color-border-default);
    border-radius: var(--_radius);
    background: var(--sp-style-field-background-default);
  }

  .dot {
    inline-size: var(--_dot);
    block-size: var(--_dot);
    border-radius: var(--_radius);
    background: var(--sp-selection-foreground-checked);
  }

  .dot[hidden] {
    display: block;
    opacity: 0;
    scale: 0.5;
  }

  .row:not([data-disabled]):is(:hover, :active) .box {
    transition: background-color var(--_color-duration) var(--_ease), border-color var(--_color-duration) var(--_ease);
  }

  .row:not([data-disabled]):is(:hover, :active) .dot {
    transition: opacity var(--_enter) var(--_enter-curve), scale var(--_enter) var(--_enter-curve);
  }

  .copy {
    display: grid;
    gap: var(--_copy-gap);
    min-inline-size: 0;
    flex: 1;
    padding-block: calc((var(--_target) - var(--_line-height)) / 2);
  }

  .item-label {
    font-size: var(--_font-size);
    line-height: var(--_line-height);
    overflow-wrap: anywhere;
  }

  .item-description {
    font-size: var(--sp-font-size-body-small);
    line-height: var(--sp-field-line-height-small);
    color: var(--sp-color-foreground-muted);
    overflow-wrap: anywhere;
  }

  .row[data-placement='end'] .target {
    order: 1;
  }

  .row[data-appearance='boxed'] {
    padding: var(--_boxed-padding);
    border: var(--_border) solid var(--sp-color-border-default);
    border-radius: var(--_boxed-radius);
    background: var(--sp-style-field-background-default);
  }

  .row[data-selected] .box {
    background: var(--sp-selection-background-checked);
    border-color: var(--sp-selection-background-checked);
  }

  .row[data-appearance='boxed'][data-selected] {
    border-color: var(--sp-selection-background-checked);
  }

  @media (hover: hover) {
    .row:not([data-disabled]):hover .box {
      background: var(--sp-style-field-background-hover);
      border-color: var(--sp-color-border-strong);
    }

    .row[data-selected]:not([data-disabled]):hover .box {
      background: var(--sp-selection-background-hover);
      border-color: var(--sp-selection-background-hover);
    }
  }

  .row:not([data-disabled]):active .box {
    background: var(--sp-style-field-background-hover);
    border-color: var(--sp-color-border-strong);
  }

  .row[data-selected]:not([data-disabled]):active .box {
    background: var(--sp-selection-background-active);
    border-color: var(--sp-selection-background-active);
  }

  .row[data-invalid] .box,
  .row[data-invalid]:not([data-disabled]):is(:hover, :active) .box {
    --_boundary: var(--sp-border-width-emphasis);
    border-color: var(--sp-color-danger-default);
  }

  .row[data-appearance='boxed'][data-invalid] {
    border-color: var(--sp-color-danger-default);
  }

  .control:focus-visible + .box::after {
    content: '';
    position: absolute;
    inset: calc(-1 * (var(--_focus-offset) + var(--_boundary)));
    border: var(--_focus-width) solid var(--_focus-color);
    border-radius: var(--_radius);
  }

  .row[data-disabled] {
    color: var(--sp-color-foreground-disabled);
    cursor: not-allowed;
  }

  .row[data-disabled] .box,
  .row[data-appearance='boxed'][data-disabled] {
    background: var(--sp-color-surface-disabled);
    border-color: var(--sp-color-foreground-disabled);
  }

  .row[data-disabled] .dot {
    background: var(--sp-color-foreground-disabled);
  }

  @media (prefers-reduced-motion: reduce) {
    .dot[hidden] {
      scale: none;
    }

    .row:not([data-disabled]):is(:hover, :active) .dot {
      transition-property: opacity;
    }
  }

  @media (forced-colors: active) {
    .box {
      forced-color-adjust: none;
      background: Canvas;
      border-color: CanvasText;
    }

    .row[data-selected] .box {
      background: Highlight;
      border-color: Highlight;
    }

    .dot {
      forced-color-adjust: none;
      background: HighlightText;
    }

    .row[data-disabled] .box {
      background: Canvas;
      border-color: GrayText;
    }

    .row[data-disabled] .dot {
      background: GrayText;
    }

    .row:not([data-disabled]):is(:hover, :active) .box {
      background: Canvas;
      border-color: CanvasText;
    }

    .row[data-selected]:not([data-disabled]):is(:hover, :active) .box {
      background: Highlight;
      border-color: Highlight;
    }

    .row[data-invalid] .box,
    .row[data-invalid]:not([data-disabled]):is(:hover, :active) .box {
      border-color: CanvasText;
    }

    .control:focus-visible + .box::after {
      border-color: Highlight;
    }
  }
`;
