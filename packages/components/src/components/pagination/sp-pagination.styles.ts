import { css } from 'lit';
import { motionDuration, motionEasing, pressScale } from '../shared/motion.js';

// Pagination. Control height, padding, type and icon size are Pagination Component tokens that alias the
// Button roles, so Relaxed and Compact density change them and a page number looks like the rest of the
// system. The Style collection owns the
// radius and border width (Button), so Atlas, Selene, Helios and Ares change the shape. A resting page is
// the Ghost button (the Style recipe, read directly); the current page takes the Pagination current tokens,
// which alias the Toggle pressed surface, the same neutral selected look as Toggle and Segmented Control. Layout uses logical properties and the arrows mirror with `:dir(rtl)`.
// Motion: a control changes its fill, border and text color over the Motion instant duration on hover (fine
// pointers only) and press, and presses down to the shared press scale over the fast duration. A disabled
// end does not press. Reduced motion keeps the color changes and drops the press scale.
//
// Targets: a control is as tall as a Button, which is below 44 px in Compact density (and 40 px in
// Relaxed). A transparent ::before layer grows the hit area to the 44 px minimum height without changing
// the layout. Horizontally it grows only up to half of the gap, so neighbouring hit areas touch and never
// overlap. In Compact the width of a page control is therefore its painted width plus the gap.
export const paginationStyles = css`
  :host {
    --_height: var(--sp-pagination-height-base);
    --_pad: var(--sp-pagination-padding-x);
    --_step-pad: var(--sp-pagination-step-padding-x);
    --_font: var(--sp-pagination-font-size-base);
    --_line: var(--sp-pagination-line-height-base);
    --_icon: var(--sp-pagination-icon-size-base);
    --_gap: var(--sp-pagination-gap);
    --_inner-gap: var(--sp-pagination-inner-gap);
    --_row-gap: var(--sp-pagination-row-gap);
    --_radius: var(--sp-pagination-radius);
    --_border-width: var(--sp-pagination-border-width);
    --_focus-color: var(--sp-pagination-focus-color);
    --_focus-width: var(--sp-pagination-focus-width);
    --_focus-offset: var(--sp-pagination-focus-offset);
    --_focus-radius: var(--sp-pagination-focus-radius);
    --_foreground: var(--sp-pagination-foreground);
    --_text-muted: var(--sp-pagination-muted-foreground);
    --_disabled-foreground: var(--sp-pagination-disabled-foreground);
    --_disabled-fill: var(--sp-pagination-disabled-background);
    --_disabled-border: var(--sp-pagination-disabled-border);
    --_hit: calc((var(--sp-size-min-target) - var(--_height)) / 2);

    display: block;
    min-inline-size: 0;
    color: var(--_foreground);
    font-family: var(--sp-font-family-body), system-ui, sans-serif;
  }

  :host([hidden]) { display: none; }
  :host([size='sm']) {
    --_height: var(--sp-pagination-height-sm);
    --_font: var(--sp-pagination-font-size-sm);
    --_line: var(--sp-pagination-line-height-sm);
    --_icon: var(--sp-pagination-icon-size-sm);
  }

  * { box-sizing: border-box; }

  .root {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--_row-gap);
    min-inline-size: 0;
  }

  slot[name='summary'] {
    display: contents;
    color: var(--_text-muted);
    font-size: var(--sp-type-body-small-size);
    line-height: var(--sp-type-body-small-line-height);
  }

  .nav {
    display: block;
    min-inline-size: 0;
    max-inline-size: 100%;
  }

  .list {
    display: flex;
    flex-wrap: nowrap;
    align-items: center;
    gap: var(--_gap);
    margin: 0;
    padding: 0;
  }

  ui-pagination-item { display: block; flex: none; }

  .control {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--_inner-gap);
    min-inline-size: var(--_height);
    block-size: var(--_height);
    margin: 0;
    padding-block: 0;
    padding-inline: var(--_pad);
    border: var(--_border-width) solid var(--_border);
    border-radius: var(--_radius);
    background: var(--_fill);
    color: var(--_color);
    font: inherit;
    font-size: var(--_font);
    line-height: var(--_line);
    font-weight: var(--sp-font-weight-emphasis);
    font-variant-numeric: tabular-nums;
    text-decoration: none;
    white-space: nowrap;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition:
      background-color ${motionDuration('instant')} ${motionEasing('standard')},
      border-color ${motionDuration('instant')} ${motionEasing('standard')},
      color ${motionDuration('instant')} ${motionEasing('standard')},
      scale ${motionDuration('fast')} ${motionEasing('standard')};

    --_fill: var(--sp-style-button-ghost-background-default);
    --_fill-hover: var(--sp-style-button-ghost-background-hover);
    --_fill-active: var(--sp-style-button-ghost-background-pressed);
    --_color: var(--sp-style-button-ghost-foreground-default);
    --_color-hover: var(--sp-style-button-ghost-foreground-hover);
    --_color-active: var(--sp-style-button-ghost-foreground-pressed);
    --_border: var(--sp-style-button-ghost-border-default);
    --_border-hover: var(--sp-style-button-ghost-border-hover);
    --_border-active: var(--sp-style-button-ghost-border-pressed);
  }

  /* An invisible layer grows the hit area to the 44 px minimum height. Horizontally it stops at half of
     the gap so neighbours never overlap. It is positioned from the padding box, so it also spans the
     border. */
  .control::before {
    content: '';
    position: absolute;
    inset-block: calc(-1 * max(0px, var(--_hit)) - var(--_border-width));
    inset-inline: calc(-1 * min(max(0px, var(--_hit)), var(--_gap) / 2) - var(--_border-width));
  }

  .icon-only { inline-size: var(--_height); padding-inline: 0; }
  :host(:not([step-labels])) .step { inline-size: var(--_height); padding-inline: 0; }
  :host([step-labels]) .step:not(.icon-only) { padding-inline: var(--_step-pad); }

  .glyph {
    display: block;
    flex: none;
    inline-size: var(--_icon);
    block-size: var(--_icon);
  }
  :host(:dir(rtl)) .step .glyph { transform: scaleX(-1); }

  .step-label { min-inline-size: 0; }

  /* Names an icon-only control for assistive technology without taking space. */
  .sr-only {
    position: absolute;
    inline-size: 2px;
    block-size: 2px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  @media (hover: hover) and (pointer: fine) {
    .control:hover:not([aria-disabled='true']) {
      border-color: var(--_border-hover);
      background: var(--_fill-hover);
      color: var(--_color-hover);
    }
  }
  .control:active:not([aria-disabled='true']) {
    border-color: var(--_border-active);
    background: var(--_fill-active);
    color: var(--_color-active);
    scale: ${pressScale};
  }

  @media (prefers-reduced-motion: reduce) {
    .control:active:not([aria-disabled='true']) { scale: none; }
  }

  /* The current page keeps its pressed surface under hover and press, so the state never flickers back. */
  .control[aria-current='page'] {
    --_fill: var(--sp-pagination-current-background);
    --_fill-hover: var(--sp-pagination-current-background);
    --_fill-active: var(--sp-pagination-current-background);
    --_color: var(--sp-pagination-current-foreground);
    --_color-hover: var(--sp-pagination-current-foreground);
    --_color-active: var(--sp-pagination-current-foreground);
    --_border: var(--sp-pagination-current-border);
    --_border-hover: var(--sp-pagination-current-border);
    --_border-active: var(--sp-pagination-current-border);
  }

  /* The ring sits outside the border edge, as on Button. It stays visible on a disabled end, which keeps
     focus. */
  .control:focus-visible { outline: none; }
  .control:focus-visible::after {
    content: '';
    position: absolute;
    inset: calc(-1 * (var(--_focus-offset) + var(--_border-width)));
    border: var(--_focus-width) solid var(--_focus-color);
    border-radius: var(--_focus-radius);
    pointer-events: none;
  }

  /* A disabled end or a disabled pagination stays in the tab order, so only the look and the cursor change. */
  .control[aria-disabled='true'] {
    --_fill: transparent;
    --_color: var(--_disabled-foreground);
    --_border: transparent;
    cursor: not-allowed;
  }
  .control[aria-current='page'][aria-disabled='true'] {
    --_fill: var(--_disabled-fill);
    --_border: var(--_disabled-border);
  }

  .ellipsis {
    display: flex;
    align-items: center;
    justify-content: center;
    inline-size: var(--_height);
    block-size: var(--_height);
    color: var(--_text-muted);
    user-select: none;
  }

  /* The compact view: Previous, "Page 3 of 20" and Next. The page entries stay in the DOM so ui-sdk keeps
     its range, but they leave the layout and the accessibility tree. */
  .status-item { display: none; }
  .status {
    display: flex;
    align-items: center;
    min-block-size: var(--_height);
    padding-inline: var(--_pad);
    color: var(--_foreground);
    font-size: var(--_font);
    line-height: var(--_line);
    font-weight: var(--sp-font-weight-emphasis);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  :host([data-collapsed]) .status-item { display: block; }
  :host([data-collapsed]) ui-pagination-item:has(> ui-pagination-link),
  :host([data-collapsed]) ui-pagination-item:has(> ui-pagination-ellipsis) { display: none; }
  :host([disabled]) .status { color: var(--_disabled-foreground); }

  /* Backgrounds are replaced in forced-colors mode, so mark the current page and the disabled state with
     system colors. */
  @media (forced-colors: active) {
    .control { forced-color-adjust: none; border-color: transparent; color: ButtonText; }
    .control[aria-current='page'] { border-color: Highlight; background: Highlight; color: HighlightText; }
    .control[aria-disabled='true'] { color: GrayText; }
    .control[aria-current='page'][aria-disabled='true'] { border-color: GrayText; background: Canvas; color: GrayText; }
    .control:focus-visible::after { border-color: Highlight; }
    .status, .ellipsis { color: CanvasText; }
    :host([disabled]) .status { color: GrayText; }
  }
`;
