import { css } from 'lit';
import { elevationShadow } from '../shared/elevation.js';
import { motionDuration, motionEasing } from '../shared/motion.js';

// Hover card. The card is a Popover-family surface: width, padding and the overlay shadow are the Popover
// Component tokens, the Style collection owns radius, border and background (so Atlas, Selene, Helios and
// Ares change the shape and elevation), color roles follow scheme, contrast and hue, and type and gap come
// from Density, so Relaxed and Compact change them. Layout uses logical properties, so `dir="rtl"`
// mirrors the card and ui-sdk resolves `start` and `end` alignment from the reading direction.
// Missing component roles are local `--_` aliases, proposed in token-requests/hover-card.json.
export const hoverCardStyles = css`
  :host {
    --_width: var(--sp-popover-width);
    --_padding: var(--sp-popover-padding);
    --_radius: var(--sp-surface-radius);
    --_background: var(--sp-surface-background);
    --_foreground: var(--sp-color-foreground-default);
    --_border: var(--sp-surface-border);
    --_border-width: var(--sp-surface-border-width);
    --_gap: var(--sp-space-control-gap);
    --_viewport-inset: var(--sp-density-space-2);
    --_arrow-size: 8px;
    --_scale-from: 0.96;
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
    transition:
      opacity ${motionDuration('fast')} ${motionEasing('standard')},
      scale ${motionDuration('fast')} ${motionEasing('standard')};
  }

  ui-hover-card-content[hidden] {
    display: none;
  }

  ui-hover-card-content:is([data-starting-style], [data-ending-style]) {
    opacity: 0;
    scale: var(--_scale-from);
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
      transition: none;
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
