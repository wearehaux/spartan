import { css } from 'lit';
import { elevationShadow } from '../shared/elevation.js';
import { motionDuration, motionEasing } from '../shared/motion.js';

// Items are a disclosure list. Colors, type, radii, spacing and focus come from generated --sp-*
// variables, so Style, color scheme, contrast, hue, density and direction all apply. The local
// custom properties on :host read the Accordion Component tokens. Spacing uses logical properties,
// so an inherited or nested `dir` mirrors the layout.
//
// Motion: a panel opens through ui-sdk's measured height over the Motion base duration on the emphasized
// curve and closes over the fast duration on the standard curve. The chevron turns with its panel on the
// same timing, and the content fades with the height so text never pops in at full strength. The trigger
// hover fill changes over the instant duration. A panel that starts open appears at once. Reduced motion
// keeps the content fade and drops the height change and the turn.
export const accordionStyles = css`
  :host {
    --_foreground: var(--sp-color-foreground-default);
    --_muted: var(--sp-color-foreground-muted);
    --_disabled: var(--sp-color-foreground-disabled);
    --_divider: var(--sp-accordion-divider-color);
    --_border-width: var(--sp-accordion-divider-width);
    --_radius: var(--sp-accordion-item-radius);
    --_surface: var(--sp-surface-background);
    --_surface-border: var(--sp-surface-border);
    --_surface-border-width: var(--sp-surface-border-width);
    --_trigger-hover: var(--sp-accordion-trigger-hover-background);
    --_trigger-min-height: var(--sp-accordion-trigger-min-height);
    --_pad-x: var(--sp-accordion-trigger-padding-x);
    --_pad-y: var(--sp-accordion-trigger-padding-y);
    --_content-pad-bottom: var(--sp-accordion-content-padding-bottom);
    --_gap: var(--sp-space-control-gap);
    --_item-gap: var(--sp-accordion-item-gap);
    --_icon-size: var(--sp-accordion-icon-size);
    --_focus-color: var(--sp-accordion-focus-color);
    --_focus-width: var(--sp-accordion-focus-width);
    --_duration: ${motionDuration('base')};
    --_ease: ${motionEasing('emphasized')};
    --_exit-duration: ${motionDuration('fast')};
    --_ease-exit: ${motionEasing('standard')};
    --_hover-duration: ${motionDuration('instant')};

    display: block;
    box-sizing: border-box;
    min-inline-size: 0;
    color: var(--_foreground);
    font-family: var(--sp-type-body-family), sans-serif;
  }

  :host([hidden]) {
    display: none;
  }

  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }

  .carriers {
    display: none;
  }

  .accordion {
    display: block;
    min-inline-size: 0;
  }

  .item {
    display: block;
    min-inline-size: 0;
  }

  /* The heading wraps the trigger; reset the browser heading look so the trigger sets the type. */
  .heading {
    margin: 0;
    padding: 0;
    font: inherit;
  }

  .trigger {
    display: block;
  }

  button {
    all: unset;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--_gap);
    inline-size: 100%;
    min-block-size: var(--_trigger-min-height);
    padding: var(--_pad-y) var(--_pad-x);
    color: var(--_foreground);
    font-family: var(--sp-type-label-family), sans-serif;
    font-size: var(--sp-type-label-size);
    font-weight: var(--sp-type-label-weight);
    line-height: var(--sp-type-label-line-height);
    letter-spacing: var(--sp-type-label-letter-spacing);
    text-align: start;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition: background-color var(--_hover-duration) var(--_ease-exit);
  }

  .title {
    flex: 1 1 auto;
    min-inline-size: 0;
    overflow-wrap: anywhere;
  }

  .chevron {
    flex: none;
    inline-size: var(--_icon-size);
    block-size: var(--_icon-size);
    color: var(--_muted);
    transition: rotate var(--_exit-duration) var(--_ease-exit);
  }

  ui-accordion-trigger[data-open] .chevron {
    rotate: 180deg;
    transition-duration: var(--_duration);
    transition-timing-function: var(--_ease);
  }

  @media (hover: hover) {
    ui-accordion-trigger:not([data-disabled]) button:hover {
      background: var(--_trigger-hover);
    }
  }

  button:focus-visible {
    outline: var(--_focus-width) solid var(--_focus-color);
    outline-offset: calc(-1 * var(--_focus-width));
  }

  ui-accordion-trigger[data-disabled] button {
    color: var(--_disabled);
    cursor: not-allowed;
  }

  ui-accordion-trigger[data-disabled] .chevron {
    color: inherit;
  }

  /* With collapsible off, the open item cannot be pressed. */
  ui-accordion-trigger[aria-disabled='true'] button {
    cursor: default;
  }

  /* Height animates through the measured --accordion-panel-height that ui-sdk sets on the panel. */
  .panel {
    display: block;
    overflow: hidden;
    block-size: var(--accordion-panel-height);
    transition: block-size var(--_duration) var(--_ease);
  }

  .panel:is([data-starting-style], [data-ending-style]) {
    block-size: 0;
  }

  .panel[data-ending-style] {
    transition-duration: var(--_exit-duration);
    transition-timing-function: var(--_ease-exit);
  }

  .content {
    transition: opacity var(--_duration) var(--_ease);
  }

  .panel:is([data-starting-style], [data-ending-style]) .content {
    opacity: 0;
  }

  .panel[data-ending-style] .content {
    transition-duration: var(--_exit-duration);
    transition-timing-function: var(--_ease-exit);
  }

  .panel[hidden]:not([hidden='until-found']) {
    display: none;
  }

  .content {
    padding-inline: var(--_pad-x);
    padding-block-end: var(--_content-pad-bottom);
    color: var(--_foreground);
    font-family: var(--sp-type-body-family), sans-serif;
    font-size: var(--sp-type-body-size);
    font-weight: var(--sp-type-body-weight);
    line-height: var(--sp-type-body-line-height);
    letter-spacing: var(--sp-type-body-letter-spacing);
    overflow-wrap: anywhere;
  }

  ui-accordion-item[data-disabled] .content {
    color: var(--_muted);
  }

  /* Flush: no outer boundary, only a divider under each item. */
  :host([variant='flush']) .item {
    border-block-end: var(--_border-width) solid var(--_divider);
  }

  :host([variant='flush']) button,
  :host([variant='flush']) .content {
    padding-inline: 0;
  }

  /* Bordered: one outlined group with dividers between items. */
  :host([variant='bordered']) .accordion {
    overflow: clip;
    border: var(--_surface-border-width) solid var(--_surface-border);
    border-radius: var(--_radius);
    background: var(--_surface);
  }

  :host([variant='bordered']) .item + .item {
    border-block-start: var(--_border-width) solid var(--_divider);
  }

  /* Separated: each item is its own surface with the Style's border, radius and elevation. */
  :host([variant='separated']) .accordion {
    display: grid;
    gap: var(--_item-gap);
  }

  :host([variant='separated']) .item {
    overflow: clip;
    border: var(--_surface-border-width) solid var(--_surface-border);
    border-radius: var(--_radius);
    background: var(--_surface);
    box-shadow: ${elevationShadow('surface')};
  }

  @media (prefers-reduced-motion: reduce) {
    .panel,
    .chevron,
    ui-accordion-trigger[data-open] .chevron {
      transition: none;
    }
  }

  /* Backgrounds and shadows are replaced in forced-colors mode, so draw boundaries with system colors. */
  @media (forced-colors: active) {
    :host {
      --_divider: CanvasText;
      --_surface-border: CanvasText;
      --_focus-color: Highlight;
    }

    :host([variant='separated']) .item {
      box-shadow: none;
    }

    ui-accordion-trigger[data-disabled] button {
      color: GrayText;
    }

    .chevron {
      forced-color-adjust: auto;
    }
  }
`;
