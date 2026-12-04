import { css } from 'lit';
import { elevationShadow } from '../shared/elevation.js';
import { motionDuration, motionEasing } from '../shared/motion.js';

// A compact track with a raised indicator that slides behind the checked item.
// Heights, type, icon sizes and gaps come from the Button size roles, so Relaxed and Compact density
// scale them with every Button beside the control. The track and indicator corners follow the active
// Style through the Segmented Control radius role. The indicator uses the shared raised-control
// elevation, so a Style with no elevation draws a flat indicator that the border still separates from
// the track. Color uses Semantic roles through Segmented Control Component tokens, so scheme, contrast
// and hue apply; selection stays brand-independent.
// Motion: a pointer selection slides the indicator over the Motion base duration on the loop curve,
// because it is already on screen and moves. The position is a translate (transform), and only the
// width and height still transition as size. The first placement does not slide (ui-sdk activation
// direction none), and neither does a keyboard change: when an item has keyboard focus the indicator
// jumps, so arrow keys stay direct. Item text color eases over the fast duration on the standard curve.
// Reduced motion drops the slide and keeps the color fade.
// Layout uses logical properties and an inherited `dir` mirrors the order. The indicator is placed
// with ui-sdk's measured `left`, which is a physical offset and stays correct in RTL.
export const segmentedControlStyles = css`
  :host {
    --_height: var(--sp-button-height-base);
    --_font-size: var(--sp-button-font-size-base);
    --_line-height: var(--sp-button-line-height-base);
    --_icon-size: var(--sp-button-icon-size-base);
    --_padding-x: var(--sp-button-padding-x-base);
    --_gap: var(--sp-density-control-gap);
    --_inset: var(--sp-segmented-control-inset);
    --_track-radius: min(var(--sp-style-segmented-control-radius), calc(var(--_height) / 2));
    --_item-radius: max(0px, calc(var(--_track-radius) - var(--_inset)));
    --_track-fill: var(--sp-segmented-control-track-fill);
    --_track-line: var(--sp-segmented-control-track-border);
    --_indicator-fill: var(--sp-segmented-control-indicator-fill);
    --_indicator-line: var(--sp-segmented-control-indicator-border);
    --_text: var(--sp-segmented-control-text-default);
    --_text-hover: var(--sp-segmented-control-text-hover);
    --_text-checked: var(--sp-segmented-control-text-checked);
    --_motion: ${motionDuration('base')};
    --_move-curve: ${motionEasing('loop')};
    --_color-duration: ${motionDuration('fast')};
    --_ease: ${motionEasing('standard')};

    display: inline-grid;
    gap: var(--sp-space-control-gap);
    max-inline-size: 100%;
    min-inline-size: 0;
    vertical-align: middle;
    color: var(--sp-color-foreground-default);
    font-family: var(--sp-type-label-family), var(--sp-font-family-body), sans-serif;
  }

  :host([size='sm']) {
    --_height: var(--sp-button-height-sm);
    --_font-size: var(--sp-button-font-size-sm);
    --_line-height: var(--sp-button-line-height-sm);
    --_icon-size: var(--sp-button-icon-size-sm);
    --_padding-x: var(--sp-button-padding-x-sm);
  }

  :host([size='lg']) {
    --_height: var(--sp-segmented-control-height-lg);
    --_font-size: var(--sp-density-control-font-size-large);
    --_line-height: var(--sp-density-control-line-height-large);
    --_icon-size: var(--sp-density-control-icon-size-large);
    --_padding-x: var(--sp-button-padding-x-lg);
  }

  :host([full-width]) {
    display: grid;
    inline-size: 100%;
  }

  :host([hidden]),
  [hidden] {
    display: none !important;
  }

  * {
    box-sizing: border-box;
  }

  .label {
    font-family: var(--sp-type-label-family), var(--sp-font-family-body), sans-serif;
    font-size: var(--sp-type-label-size);
    line-height: var(--sp-type-label-line-height);
    font-weight: var(--sp-type-label-weight);
    letter-spacing: var(--sp-type-label-letter-spacing);
  }

  .message {
    font-size: var(--sp-type-body-small-size);
    line-height: var(--sp-type-body-small-line-height);
    color: var(--sp-color-foreground-muted);
    overflow-wrap: anywhere;
  }

  .error {
    color: var(--sp-color-danger-text);
  }

  .control {
    position: relative;
    isolation: isolate;
    display: inline-flex;
    align-items: stretch;
    min-block-size: var(--_height);
    max-inline-size: 100%;
    padding: var(--_inset);
    border: var(--sp-border-width-default) solid var(--_track-line);
    border-radius: var(--_track-radius);
    background: var(--_track-fill);
    -webkit-tap-highlight-color: transparent;
  }

  :host([full-width]) .control {
    display: flex;
    inline-size: 100%;
  }

  .indicator {
    position: absolute;
    z-index: -1;
    top: 0;
    left: 0;
    translate: var(--segmented-control-indicator-left) var(--segmented-control-indicator-top);
    width: var(--segmented-control-indicator-width);
    height: var(--segmented-control-indicator-height);
    border: var(--sp-border-width-default) solid var(--_indicator-line);
    border-radius: var(--_item-radius);
    background: var(--_indicator-fill);
    box-shadow: ${elevationShadow('raised')};
    transition-property: translate, width, height;
    transition-duration: var(--_motion);
    transition-timing-function: var(--_move-curve);
    pointer-events: none;
  }

  .indicator[data-activation-direction='none'],
  .control:has(.item:focus-visible) .indicator {
    transition: none;
  }

  /* With nothing checked ui-sdk gives the indicator no measurements, and its border alone would draw. */
  .control:not(:has(.item[data-checked])) .indicator {
    display: none;
  }

  .item {
    position: relative;
    display: inline-flex;
    flex: 1 1 auto;
    align-items: center;
    justify-content: center;
    gap: var(--_gap);
    min-inline-size: 0;
    padding-block: 0;
    padding-inline: var(--_padding-x);
    border-radius: var(--_item-radius);
    color: var(--_text);
    font-size: var(--_font-size);
    line-height: var(--_line-height);
    font-weight: var(--sp-type-label-weight);
    letter-spacing: var(--sp-type-label-letter-spacing);
    white-space: nowrap;
    cursor: pointer;
    user-select: none;
    outline: none;
    transition: color var(--_color-duration) var(--_ease);
  }

  :host([full-width]) .item {
    flex: 1 1 0;
  }

  .item[data-checked] {
    color: var(--_text-checked);
  }

  .item:focus-visible {
    outline: var(--sp-button-focus-width) solid var(--sp-button-focus-color);
    outline-offset: 0;
  }

  .icon {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    inline-size: var(--_icon-size);
    block-size: var(--_icon-size);
  }

  .icon ::slotted(*) {
    inline-size: var(--_icon-size);
    block-size: var(--_icon-size);
  }

  .text {
    min-inline-size: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  @media (hover: hover) {
    .item:not([data-disabled], [data-checked]):hover {
      color: var(--_text-hover);
    }
  }

  .item:not([data-disabled], [data-checked]):active {
    color: var(--_text-hover);
  }

  .item[data-disabled] {
    color: var(--sp-color-foreground-disabled);
    cursor: not-allowed;
  }

  :host([disabled]) {
    --_track-fill: var(--sp-color-surface-disabled);
    --_track-line: var(--sp-color-foreground-disabled);
    --_indicator-fill: var(--sp-color-surface-muted);
    --_indicator-line: var(--sp-color-foreground-disabled);
  }

  :host([disabled]) .indicator {
    box-shadow: none;
  }

  :host([disabled]) .item[data-checked] {
    color: var(--sp-color-foreground-disabled);
  }

  .control[data-invalid] {
    --_track-line: var(--sp-color-danger-default);
    border-width: var(--sp-border-width-emphasis);
  }

  /* A user who asks for less motion skips the slide; the short text color fade stays. */
  @media (prefers-reduced-motion: reduce) {
    .indicator {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    .control {
      forced-color-adjust: none;
      background: Canvas;
      border-color: CanvasText;
    }

    .indicator {
      forced-color-adjust: none;
      background: Highlight;
      border-color: Highlight;
    }

    .item {
      forced-color-adjust: none;
      color: CanvasText;
    }

    .item[data-checked] {
      color: HighlightText;
    }

    .item[data-disabled],
    :host([disabled]) .item[data-checked] {
      color: GrayText;
    }

    :host([disabled]) .control {
      border-color: GrayText;
    }

    :host([disabled]) .indicator {
      background: Canvas;
      border-color: GrayText;
    }

    .item:focus-visible {
      outline-color: Highlight;
    }
  }
`;
