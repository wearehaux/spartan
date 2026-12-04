import { css } from 'lit';
import { elevationShadow } from '../shared/elevation.js';
import { motionDuration, motionEasing } from '../shared/motion.js';

// Tooltip. Padding, the width cap, the inverse fill and text, the corner radius, type size, the arrow and
// the window-edge gap are Tooltip Component tokens. The surface is the inverse of the page (foreground fill,
// inverse text), so it reads in every color scheme and contrast mode, and the Style collection sets the
// corner radius (selection radius, like Kbd) and the overlay elevation through the Popover shadow tokens. The ui-sdk web.css layer does not reach into a shadow root, so this file resets the popover
// element itself. Motion: the tooltip fades and scales in from its trigger (`--transform-origin`) over the
// Motion fast duration on the emphasized curve, and leaves over the instant duration on the standard curve,
// so the exit is a third faster. Moving to the next trigger of a group opens it at once: ui-sdk marks that
// tooltip `data-instant`, and it skips the transition. Reduced motion keeps the fade and drops the scale.
export const tooltipStyles = css`
  :host {
    --_padding-x: var(--sp-tooltip-padding-x);
    --_padding-y: var(--sp-tooltip-padding-y);
    --_max-width: var(--sp-tooltip-max-width);
    --_radius: var(--sp-tooltip-radius);
    --_background: var(--sp-tooltip-background);
    --_foreground: var(--sp-tooltip-foreground);
    --_font-size: var(--sp-tooltip-font-size);
    --_line-height: var(--sp-tooltip-line-height);
    --_weight: var(--sp-tooltip-weight);
    --_arrow-size: var(--sp-tooltip-arrow-size);
    --_edge-gap: var(--sp-tooltip-edge-gap);
    --_scale-from: var(--sp-tooltip-scale-from);
    --_duration: ${motionDuration('fast')};
    --_ease: ${motionEasing('emphasized')};
    --_exit-duration: ${motionDuration('instant')};
    --_ease-exit: ${motionEasing('standard')};

    display: inline-block;
    max-inline-size: 100%;
  }

  :host([hidden]) { display: none; }

  * { box-sizing: border-box; }

  ui-tooltip { display: contents; }
  ui-tooltip-trigger { display: contents; }

  /* ui-sdk anchors the tooltip to the trigger's box, so the wrapper must have one. */
  .anchor { display: inline-flex; max-inline-size: 100%; }

  ui-tooltip-content {
    position: fixed;
    inset: auto;
    margin: 0;
    inline-size: max-content;
    max-inline-size: min(var(--_max-width), calc(100vw - var(--_edge-gap) * 2));
    padding: var(--_padding-y) var(--_padding-x);
    border: 0;
    border-radius: var(--_radius);
    overflow: visible;
    background: var(--_background);
    color: var(--_foreground);
    box-shadow: ${elevationShadow('popover')};
    font-family: var(--sp-type-label-small-family), var(--sp-font-family-body), system-ui, sans-serif;
    font-size: var(--_font-size);
    font-weight: var(--_weight);
    line-height: var(--_line-height);
    letter-spacing: var(--sp-type-label-small-letter-spacing);
    text-align: start;
    overflow-wrap: anywhere;
    pointer-events: auto;
    transform-origin: var(--transform-origin);
    transition: opacity var(--_duration) var(--_ease), scale var(--_duration) var(--_ease);
  }

  ui-tooltip-content[data-starting-style],
  ui-tooltip-content[data-ending-style] { opacity: 0; scale: var(--_scale-from); }
  ui-tooltip-content[data-ending-style] { transition-duration: var(--_exit-duration); transition-timing-function: var(--_ease-exit); }
  ui-tooltip-content[data-instant] { transition: none; }

  .text { display: block; position: relative; }

  /* The arrow is a rotated square the same color as the tooltip. ui-sdk places it along the edge and
     reports the side the tooltip landed on after any flip. */
  ui-tooltip-arrow {
    inline-size: var(--_arrow-size);
    block-size: var(--_arrow-size);
    pointer-events: none;
  }
  ui-tooltip-arrow::before {
    content: '';
    position: absolute;
    inset: 0;
    background: var(--_background);
    border-radius: 2px;
    rotate: 45deg;
  }
  ui-tooltip-arrow[data-side='top'] { inset-block-end: calc(var(--_arrow-size) / -2); }
  ui-tooltip-arrow[data-side='bottom'] { inset-block-start: calc(var(--_arrow-size) / -2); }
  /* data-side is physical, so these two stay physical and keep the arrow on the correct edge in RTL. */
  ui-tooltip-arrow[data-side='left'] { right: calc(var(--_arrow-size) / -2); }
  ui-tooltip-arrow[data-side='right'] { left: calc(var(--_arrow-size) / -2); }

  @media (prefers-reduced-motion: reduce) {
    ui-tooltip-content[data-starting-style],
    ui-tooltip-content[data-ending-style] { scale: 1; }
  }

  @media (forced-colors: active) {
    ui-tooltip-content { background: Canvas; color: CanvasText; border: 1px solid CanvasText; box-shadow: none; forced-color-adjust: none; }
    ui-tooltip-arrow::before { background: Canvas; border: 1px solid CanvasText; }
  }
`;
