import { css } from 'lit';
import { elevationShadow } from '../shared/elevation.js';
import { motionDuration, motionEasing } from '../shared/motion.js';

// Popover. The panel is a Surface (Style owns its radius, fill, border and outline through the Popover
// Component tokens) lifted with the popover Elevation role, which is the overlay shadow, so Atlas, Selene,
// Helios and Ares change its shape and weight. Width, padding, surface and arrow are Popover Component tokens. Type follows the body role, colors
// are Semantic roles. Motion: the panel fades and scales in from its trigger (`--transform-origin`) over the
// Motion base duration on the emphasized curve and leaves over the fast duration on the standard curve, so
// the exit is a quarter faster. The arrow is part of the panel, so it shares that timing. Reduced motion
// keeps the fade and drops the scale. ui-sdk writes position, inset and margin; this file never sets them. Layout uses
// logical properties so an inherited or nested `dir` mirrors the panel and its arrow.
export const popoverStyles = css`
  :host {
    --_width: var(--sp-popover-width);
    --_padding: var(--sp-popover-padding);
    --_radius: var(--sp-popover-radius);
    --_background: var(--sp-popover-background);
    --_border: var(--sp-popover-border);
    --_border-width: var(--sp-popover-border-width);
    --_foreground: var(--sp-popover-foreground);
    --_arrow-size: var(--sp-popover-arrow-size);
    --_scale-from: var(--sp-popover-scale-from);
    --_duration: ${motionDuration('base')};
    --_ease: ${motionEasing('emphasized')};
    --_exit-duration: ${motionDuration('fast')};
    --_ease-exit: ${motionEasing('standard')};

    display: inline-block;
    max-inline-size: 100%;
  }

  :host([hidden]) { display: none; }

  *, *::before, *::after { box-sizing: border-box; }

  .trigger { display: inline-flex; max-inline-size: 100%; }

  ui-popover-content {
    --_avail: var(--available-height, 100vh);
    inline-size: var(--_width);
    max-inline-size: var(--available-width, 100vw);
    padding: var(--_padding);
    border: var(--_border-width) solid var(--_border);
    border-radius: var(--_radius);
    background: var(--_background);
    color: var(--_foreground);
    box-shadow: ${elevationShadow('popover')};
    font-family: var(--sp-type-body-family), system-ui, sans-serif;
    font-size: var(--sp-type-body-size);
    line-height: var(--sp-type-body-line-height);
    font-weight: var(--sp-type-body-weight);
    letter-spacing: var(--sp-type-body-letter-spacing);
    overflow: visible;
    transform-origin: var(--transform-origin);
    opacity: 1;
    transition: opacity var(--_duration) var(--_ease), scale var(--_duration) var(--_ease);
  }

  ui-popover-content:focus { outline: none; }

  ui-popover-content[data-starting-style],
  ui-popover-content[data-ending-style] {
    opacity: 0;
    scale: var(--_scale-from);
  }
  ui-popover-content[data-ending-style] { transition-duration: var(--_exit-duration); transition-timing-function: var(--_ease-exit); }

  /* Rich content scrolls inside the panel so the arrow can sit outside its edge. */
  .body {
    max-block-size: calc(var(--_avail) - 2 * var(--_padding) - 2 * var(--_border-width));
    overflow: auto;
    overscroll-behavior: contain;
  }

  .label {
    position: absolute;
    inline-size: 2px;
    block-size: 2px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* ui-sdk places the arrow along the edge with a physical \`left\` or \`top\` and reports the physical side
     the panel landed on in \`data-side\`, so the cross-axis position and the outward borders follow it.
     The square is turned 45 degrees with its center on the panel's outer border edge. */
  ui-popover-arrow {
    inline-size: var(--_arrow-size);
    block-size: var(--_arrow-size);
    background: var(--_background);
    border: 0 solid var(--_border);
    pointer-events: none;
    transform: rotate(45deg);
    --_edge: calc(-1 * var(--_arrow-size) / 2 - var(--_border-width));
  }
  ui-popover-arrow[data-side='bottom'] { top: var(--_edge); border-top-width: var(--_border-width); border-left-width: var(--_border-width); }
  ui-popover-arrow[data-side='top'] { bottom: var(--_edge); border-bottom-width: var(--_border-width); border-right-width: var(--_border-width); }
  ui-popover-arrow[data-side='right'] { left: var(--_edge); border-left-width: var(--_border-width); border-bottom-width: var(--_border-width); }
  ui-popover-arrow[data-side='left'] { right: var(--_edge); border-top-width: var(--_border-width); border-right-width: var(--_border-width); }

  @media (prefers-reduced-motion: reduce) {
    ui-popover-content { transition-property: opacity; }
    ui-popover-content[data-starting-style],
    ui-popover-content[data-ending-style] { scale: 1; }
  }

  @media (forced-colors: active) {
    ui-popover-content {
      forced-color-adjust: none;
      background: Canvas;
      color: CanvasText;
      border-color: CanvasText;
      box-shadow: none;
    }
    ui-popover-arrow { background: Canvas; border-color: CanvasText; }
  }
`;
