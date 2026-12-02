import { css } from 'lit';
import { elevationShadow } from '../shared/elevation.js';
import { motionDuration, motionEasing } from '../shared/motion.js';

// Dialog. The surface is the Surface family (background, border, radius, content padding, so Style and
// Density apply) lifted with the overlay elevation recipe through the Popover shadow tokens. The width
// steps come from the Dialog maximum width, the dim from the Dialog backdrop color, and the sheet corner
// from the drawer radius. Type is the type roles and colors are Semantic roles, so scheme, contrast and
// hue apply. Layout uses logical properties, so `dir="rtl"` mirrors the close button and footer.
//
// ui-sdk puts the content in the browser's top layer and keeps it `display: none` until it opens. Entry
// and exit run through `data-starting-style` and `data-ending-style` with the Motion tokens. Reduced
// motion removes the transitions, so the dialog and its backdrop appear and disappear at once.
//
// Breakpoint: at 40em and below the dialog becomes a full-width sheet at the bottom (or the whole screen
// with `narrow="fullscreen"`). The component reads `(width <= 40em)` once with matchMedia and sets
// `data-narrow`, since a media query cannot read a token and the state stays testable.
export const dialogStyles = css`
  :host {
    --_width: var(--sp-dialog-max-width-default);
    --_inset: var(--sp-space-stack-gap);
    --_padding: var(--sp-surface-content-padding);
    --_gap: var(--sp-space-stack-gap);
    --_radius: var(--sp-surface-radius);
    --_sheet-radius: var(--sp-radius-drawer);
    --_background: var(--sp-surface-background);
    --_border: var(--sp-surface-border);
    --_border-width: var(--sp-surface-border-width);
    --_color: var(--sp-color-foreground-default);
    --_muted: var(--sp-color-foreground-muted);
    --_backdrop: var(--sp-dialog-backdrop-default);
    --_enter-scale: 0.96;
    --_enter-offset: var(--sp-space-stack-gap);
    --_duration: ${motionDuration('base')};
    --_duration-exit: ${motionDuration('fast')};
    --_ease: ${motionEasing('standard')};

    display: contents;
  }

  :host([hidden]) { display: none; }
  :host([size='sm']) { --_width: calc(var(--sp-dialog-max-width-default) * 0.75); }
  :host([size='lg']) { --_width: calc(var(--sp-dialog-max-width-default) * 1.5); }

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
  .content[data-ending-style] { transition-duration: var(--_duration-exit); }

  :host([size='fullscreen']) .content {
    inline-size: 100%;
    block-size: 100%;
    max-block-size: none;
    border-radius: 0;
    border-width: 0;
  }

  .header {
    display: grid;
    gap: var(--sp-space-control-gap);
    /* Leave the corner to the close button so a long title never runs under it. */
    padding-inline-end: calc(var(--sp-icon-button-size-sm) + var(--sp-space-control-gap));
    min-inline-size: 0;
  }
  .header[hidden], .footer[hidden] { display: none; }
  :host([hide-close]) .header,
  :host([alert]) .header { padding-inline-end: 0; }

  .title {
    margin: 0;
    color: var(--sp-color-foreground-default);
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
    gap: var(--sp-space-control-gap);
  }

  .close {
    position: absolute;
    inset-block-start: var(--sp-space-control-gap);
    inset-inline-end: var(--sp-space-control-gap);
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
    .backdrop,
    .content { transition: none; }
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
