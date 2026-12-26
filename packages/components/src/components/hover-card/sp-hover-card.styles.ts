import { css } from 'lit';
import { elevationShadow } from '../shared/elevation.js';
import { motionDuration, motionEasing } from '../shared/motion.js';

// Hover card. The card is a Popover-family surface: width, padding, surface, gap, arrow and window-edge
// inset are Hover Card Component tokens that start from the Popover and Surface values, and the overlay
// shadow is the Popover shadow tokens. The Style collection owns radius, border and background (so Atlas,
// Selene, Helios and Ares change the shape and elevation), color roles follow scheme, contrast and hue, and
// type and gap come from Density, so Relaxed and Compact change them. Layout uses logical properties, so
// `dir="rtl"` mirrors the card and ui-sdk resolves `start` and `end` alignment from the reading direction.
// Motion: the card fades and scales in from its trigger (`--transform-origin`) over the Motion base duration
// on the emphasized curve and leaves over the fast duration on the standard curve. The arrow is part of the
// card, so it shares that timing. Reduced motion keeps the fade and drops the scale.
export const hoverCardStyles = css`
  :host {
    --_width: var(--sp-hover-card-width);
    --_padding: var(--sp-hover-card-padding);
    --_radius: var(--sp-hover-card-radius);
    --_background: var(--sp-hover-card-background);
    --_foreground: var(--sp-hover-card-foreground);
    --_border: var(--sp-hover-card-border);
    --_border-width: var(--sp-hover-card-border-width);
    --_gap: var(--sp-hover-card-gap);
    --_viewport-inset: var(--sp-hover-card-viewport-inset);
    --_arrow-size: var(--sp-hover-card-arrow-size);
    --_scale-from: var(--sp-hover-card-scale-from);
    --_duration: ${motionDuration('base')};
    --_ease: ${motionEasing('emphasized')};
    --_exit-duration: ${motionDuration('fast')};
    --_ease-exit: ${motionEasing('standard')};
    display: inline;
  }

  :host([hidden]) {
    display: none;
  }

  ui-hover-card,
  ui-hover-card-trigger {
    display: contents;
  }

  /* A real box for ui-sdk to anchor to and to listen on. Slotted links and buttons stay in the flow. */
  .trigger {
    display: inline;
  }

  ui-hover-card-content {
    box-sizing: border-box;
    inline-size: var(--_width);
    max-inline-size: calc(100% - 2 * var(--_viewport-inset));
    max-block-size: var(--available-height, 100%);
    overflow: visible;
    margin: 0;
    padding: var(--_padding);
    border: var(--_border-width) solid var(--_border);
    border-radius: var(--_radius);
    background: var(--_background);
    color: var(--_foreground);
    box-shadow: ${elevationShadow('popover')};
    font-family: var(--sp-type-body-small-family), sans-serif;
    font-size: var(--sp-type-body-small-size);
    font-weight: var(--sp-type-body-small-weight);
    line-height: var(--sp-type-body-small-line-height);
    letter-spacing: var(--sp-type-body-small-letter-spacing);
    transform-origin: var(--transform-origin);
    opacity: 1;
    scale: 1;
    transition: opacity var(--_duration) var(--_ease), scale var(--_duration) var(--_ease);
  }

  ui-hover-card-content[hidden] {
    display: none;
  }

  ui-hover-card-content:is([data-starting-style], [data-ending-style]) {
    opacity: 0;
    scale: var(--_scale-from);
  }

  ui-hover-card-content[data-ending-style] {
    transition-duration: var(--_exit-duration);
    transition-timing-function: var(--_ease-exit);
  }

  .body {
    display: grid;
    gap: var(--_gap);
    min-inline-size: 0;
    overflow-wrap: anywhere;
  }

  ::slotted(*) {
    min-inline-size: 0;
  }

  /* The arrow is a rotated square that borrows the card surface, so it takes the card's border and
     fill and sits half over the card edge. ui-sdk positions it along the edge and sets data-side. */
  ui-hover-card-arrow {
    display: block;
    position: absolute;
    inline-size: var(--_arrow-size);
    block-size: var(--_arrow-size);
    pointer-events: none;
  }

  ui-hover-card-arrow::before {
    content: '';
    position: absolute;
    inset: 0;
    box-sizing: border-box;
    background: var(--_background);
    border: var(--_border-width) solid var(--_border);
    rotate: 45deg;
  }

  ui-hover-card-arrow[data-side='bottom'] {
    top: calc(-0.5 * var(--_arrow-size) - var(--_border-width));
  }

  ui-hover-card-arrow[data-side='bottom']::before {
    border-right-color: transparent;
    border-bottom-color: transparent;
  }

  ui-hover-card-arrow[data-side='top'] {
    bottom: calc(-0.5 * var(--_arrow-size) - var(--_border-width));
  }

  ui-hover-card-arrow[data-side='top']::before {
    border-left-color: transparent;
    border-top-color: transparent;
  }

  /* Side arrows use physical properties: ui-sdk's left and right sides are physical, so the arrow sits on the
     card edge that faces the trigger in either direction. */
  ui-hover-card-arrow[data-side='left'] {
    right: calc(-0.5 * var(--_arrow-size) - var(--_border-width));
  }

  ui-hover-card-arrow[data-side='left']::before {
    border-left-color: transparent;
    border-bottom-color: transparent;
  }

  ui-hover-card-arrow[data-side='right'] {
    left: calc(-0.5 * var(--_arrow-size) - var(--_border-width));
  }

  ui-hover-card-arrow[data-side='right']::before {
    border-right-color: transparent;
    border-top-color: transparent;
  }

  @media (prefers-reduced-motion: reduce) {
    ui-hover-card-content {
      transition-property: opacity;
    }

    ui-hover-card-content:is([data-starting-style], [data-ending-style]) {
      scale: 1;
    }
  }

  @media (forced-colors: active) {
    ui-hover-card-content {
      background: Canvas;
      color: CanvasText;
      border-color: CanvasText;
      box-shadow: none;
    }

    ui-hover-card-arrow::before {
      background: Canvas;
      border-color: CanvasText;
    }
  }
`;
