import { css } from 'lit';
import { elevationShadow } from '../shared/elevation.js';
import { motionDuration, motionEasing } from '../shared/motion.js';

// Dialog. The surface is the Dialog Component tokens over the Surface family (background, border, radius,
// content padding, so Style and Density apply) lifted with the overlay elevation recipe through the Popover
// shadow tokens. The width steps come from the Dialog maximum width tokens, the dim from the Dialog backdrop
// color, the sheet corner from the Dialog sheet radius (the drawer radius), and the enter scale from the
// Dialog enter scale (the Motion overlay scale). Type is the type roles and colors are Semantic roles, so scheme, contrast and
// hue apply. Layout uses logical properties, so `dir="rtl"` mirrors the close button and footer.
//
// ui-sdk puts the content in the browser's top layer and keeps it `display: none` until it opens. Entry
// and exit run through `data-starting-style` and `data-ending-style`: the panel fades and scales in over the
// Motion base duration on the emphasized curve and leaves over the fast duration on the standard curve. The
// backdrop is paired with the panel, so it uses the same duration and curve in both directions. Reduced
// motion keeps the fade and drops the scale and the sheet slide.
//
// Breakpoint: at 40em and below the dialog becomes a full-width sheet at the bottom (or the whole screen
// with `narrow="fullscreen"`). The component reads `(width <= 40em)` once with matchMedia and sets
// `data-narrow`, since a media query cannot read a token and the state stays testable.
export const dialogStyles = css`
  :host {
    --_width: var(--sp-dialog-max-width-default);
    --_inset: var(--sp-dialog-inset);
    --_padding: var(--sp-dialog-padding);
    --_gap: var(--sp-dialog-gap);
    --_header-gap: var(--sp-dialog-header-gap);
    --_footer-gap: var(--sp-dialog-footer-gap);
    --_close-inset: var(--sp-dialog-close-inset);
    --_close-size: var(--sp-dialog-close-size);
    --_radius: var(--sp-dialog-radius);
    --_sheet-radius: var(--sp-dialog-sheet-radius);
    --_background: var(--sp-dialog-background);
    --_border: var(--sp-dialog-border);
    --_border-width: var(--sp-dialog-border-width);
    --_color: var(--sp-dialog-foreground);
    --_muted: var(--sp-dialog-description-foreground);
    --_backdrop: var(--sp-dialog-backdrop-default);
    --_enter-scale: var(--sp-dialog-enter-scale);
    --_enter-offset: var(--sp-dialog-enter-offset);
    --_duration: ${motionDuration('base')};
    --_duration-exit: ${motionDuration('fast')};
    --_ease: ${motionEasing('emphasized')};
    --_ease-exit: ${motionEasing('standard')};

    display: contents;
  }

  :host([hidden]) { display: none; }
  :host([size='sm']) { --_width: var(--sp-dialog-max-width-sm); }
  :host([size='lg']) { --_width: var(--sp-dialog-max-width-lg); }

  * { box-sizing: border-box; }

  .root { display: contents; }
  .trigger { display: contents; }

  /* The backdrop is a popover too, so it resets the browser's popover box (fit-content, border, padding). */
  .backdrop {
    position: fixed;
    inset: 0;
    inline-size: 100%;
    block-size: 100%;
    max-inline-size: none;
    max-block-size: none;
    margin: 0;
    padding: 0;
    border: 0;
    background: var(--_backdrop);
    opacity: 1;
    transition: opacity var(--_duration) var(--_ease);
  }
  .backdrop[hidden] { display: none; }
  .backdrop:is([data-starting-style], [data-ending-style]) { opacity: 0; }
  .backdrop[data-ending-style] { transition-duration: var(--_duration-exit); transition-timing-function: var(--_ease-exit); }

  .content {
    position: fixed;
    inset: 0;
    margin: auto;
    display: grid;
    grid-template-rows: auto minmax(0, 1fr) auto;
    inline-size: min(var(--_width), calc(100% - 2 * var(--_inset)));
    block-size: fit-content;
    max-block-size: calc(100dvh - 2 * var(--_inset));
    padding: var(--_padding);
    gap: var(--_gap);
    overflow: hidden;
    border: var(--_border-width) solid var(--_border);
    border-radius: var(--_radius);
    background: var(--_background);
    color: var(--_color);
    box-shadow: ${elevationShadow('popover')};
    font-family: var(--sp-type-body-family), system-ui, sans-serif;
    font-size: var(--sp-type-body-size);
    font-weight: var(--sp-type-body-weight);
    line-height: var(--sp-type-body-line-height);
    letter-spacing: var(--sp-type-body-letter-spacing);
    opacity: 1;
    scale: 1;
    translate: 0 0;
    transition: opacity var(--_duration) var(--_ease), scale var(--_duration) var(--_ease), translate var(--_duration) var(--_ease);
  }
  .content[hidden] { display: none; }
  .content:focus { outline: none; }
  .content:is([data-starting-style], [data-ending-style]) {
    opacity: 0;
    scale: var(--_enter-scale);
  }
  .content[data-ending-style] { transition-duration: var(--_duration-exit); transition-timing-function: var(--_ease-exit); }

  :host([size='fullscreen']) .content {
    inline-size: 100%;
    block-size: 100%;
    max-block-size: none;
    border-radius: 0;
    border-width: 0;
  }

  .header {
    display: grid;
    gap: var(--_header-gap);
    /* Leave the corner to the close button so a long title never runs under it. */
    padding-inline-end: calc(var(--_close-size) + var(--_close-inset));
    min-inline-size: 0;
  }
  .header[hidden], .footer[hidden] { display: none; }
  :host([hide-close]) .header,
  :host([alert]) .header { padding-inline-end: 0; }

  .title {
    margin: 0;
    color: var(--_color);
    font-family: var(--sp-type-title-family), system-ui, sans-serif;
    font-size: var(--sp-type-title-size);
    font-weight: var(--sp-type-title-weight);
    line-height: var(--sp-type-title-line-height);
    letter-spacing: var(--sp-type-title-letter-spacing);
    overflow-wrap: anywhere;
  }
  .title[hidden] { display: none; }

  .description {
    margin: 0;
    color: var(--_muted);
    font-family: var(--sp-type-body-small-family), system-ui, sans-serif;
    font-size: var(--sp-type-body-small-size);
    font-weight: var(--sp-type-body-small-weight);
    line-height: var(--sp-type-body-small-line-height);
    letter-spacing: var(--sp-type-body-small-letter-spacing);
    overflow-wrap: anywhere;
  }

  .body {
    min-block-size: 0;
    min-inline-size: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  .footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: var(--_footer-gap);
  }

  .close {
    position: absolute;
    inset-block-start: var(--_close-inset);
    inset-inline-end: var(--_close-inset);
  }

  /* Narrow: the component sets data-narrow from matchMedia('(width <= 40em)'). */
  :host([data-narrow]:not([size='fullscreen'])[narrow='bottom']) .content {
    inset-block: auto 0;
    inset-inline: 0;
    margin: 0;
    inline-size: 100%;
    max-block-size: calc(100dvh - var(--_inset));
    border-block-end-width: 0;
    border-end-start-radius: 0;
    border-end-end-radius: 0;
    border-start-start-radius: var(--_sheet-radius);
    border-start-end-radius: var(--_sheet-radius);
    padding-block-end: calc(var(--_padding) + env(safe-area-inset-bottom, 0px));
  }
  :host([data-narrow]:not([size='fullscreen'])[narrow='bottom']) .content:is([data-starting-style], [data-ending-style]) {
    scale: 1;
    translate: 0 100%;
  }
  :host([data-narrow][narrow='fullscreen']) .content {
    inset: 0;
    margin: 0;
    inline-size: 100%;
    block-size: 100%;
    max-block-size: none;
    border-radius: 0;
    border-width: 0;
  }
  :host([data-narrow][narrow='fullscreen']) .content:is([data-starting-style], [data-ending-style]) {
    scale: 1;
    translate: 0 var(--_enter-offset);
  }
  :host([data-narrow]) .footer { justify-content: stretch; }
  :host([data-narrow]) .footer ::slotted(*) { flex: 1 1 auto; }

  @media (prefers-reduced-motion: reduce) {
    .content { transition-property: opacity; }
    .content:is([data-starting-style], [data-ending-style]),
    :host([data-narrow]:not([size='fullscreen'])[narrow='bottom']) .content:is([data-starting-style], [data-ending-style]),
    :host([data-narrow][narrow='fullscreen']) .content:is([data-starting-style], [data-ending-style]) { scale: 1; translate: 0 0; }
  }

  /* Backgrounds and shadows are replaced in forced-colors mode, so draw the surface with system colors. */
  @media (forced-colors: active) {
    .content {
      border-color: CanvasText;
      border-style: solid;
      background: Canvas;
      color: CanvasText;
      box-shadow: none;
    }
    .backdrop { background: Canvas; opacity: 0.7; }
  }
`;
