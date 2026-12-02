import { css } from 'lit';
import { elevationShadow } from '../shared/elevation.js';
import { motionDuration, motionEasing } from '../shared/motion.js';

// Drawer. ui-sdk lays its parts out with a document stylesheet that cannot reach this shadow root, so the
// viewport, backdrop and sheet geometry are written here. ui-sdk still owns the top layer, the translate
// and the backdrop opacity (spring motion, fading under reduced motion), so none of those are styled.
// Width comes from the Density drawer width roles, the surface from the Style surface recipe, the dim from
// the drawer backdrop role, and the lift from the overlay elevation. `data-side` is the physical edge, with
// start and end already resolved for the writing direction, so corners and margins are physical on purpose
// and a `dir="rtl"` drawer opens from the right without a second rule. Everything inside the sheet uses
// logical properties.
const overlay = elevationShadow('popover');

export const drawerStyles = css`
  :host {
    --_background: var(--sp-surface-background);
    --_border-color: var(--sp-surface-border);
    --_border-width: var(--sp-surface-border-width);
    --_radius: var(--sp-surface-radius);
    --_backdrop: var(--sp-color-backdrop-drawer);
    --_padding: var(--sp-surface-content-padding);
    --_gap: var(--sp-space-stack-gap);
    --_title-gap: var(--sp-density-space-1);
    --_width-small: var(--sp-density-drawer-width-small);
    --_width-medium: var(--sp-density-drawer-width-medium);
    --_width-large: var(--sp-density-drawer-width-large);
    --_edge-gap: var(--sp-density-space-12);
    --_close-size: var(--sp-density-control-height-small);
    --_close-icon: var(--sp-density-control-icon-size-base);
    --_close-radius: var(--sp-style-selection-radius);
    --_grip-width: var(--sp-density-space-10);
    --_grip-height: var(--sp-density-space-1);
    --_focus-color: var(--sp-button-focus-color);
    --_focus-width: var(--sp-button-focus-width);
    --_focus-offset: var(--sp-button-focus-offset);
    --_duration: ${motionDuration('fast')};
    --_ease: ${motionEasing('standard')};
    --_size: var(--_width-small);

    display: inline-block;
    max-inline-size: 100%;
    font-family: var(--sp-font-family-body), system-ui, sans-serif;
  }

  :host([hidden]) { display: none; }
  :host([size='medium']) { --_size: var(--_width-medium); }
  :host([size='large']) { --_size: var(--_width-large); }

  * { box-sizing: border-box; }

  ui-drawer { display: contents; }

  /* The backdrop and viewport are popovers, which the browser sizes to fit their content: take the full screen back. */
  ui-drawer-backdrop {
    position: fixed;
    inset: 0;
    inline-size: auto;
    block-size: auto;
    max-inline-size: none;
    max-block-size: none;
    margin: 0;
    padding: 0;
    border: 0;
    background: var(--_backdrop);
  }
  /* A non-modal drawer sits beside a usable page, so nothing dims or covers it. */
  :host([non-modal]) ui-drawer-backdrop,
  ui-drawer-backdrop[hidden],
  ui-drawer-backdrop[data-hidden],
  ui-drawer-backdrop[data-interactive] { display: none; }
  ui-drawer-backdrop[data-interactive] { pointer-events: none; }

  ui-drawer-viewport {
    position: fixed;
    inset: 0;
    inline-size: auto;
    block-size: auto;
    max-inline-size: none;
    max-block-size: none;
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
    color: inherit;
    overflow: visible;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    pointer-events: none;
  }
  ui-drawer-viewport[data-side='top'] { justify-content: flex-start; }
  ui-drawer-viewport[data-side='left'],
  ui-drawer-viewport[data-side='right'] { flex-direction: row; }
  ui-drawer-viewport > * { pointer-events: auto; }
  ui-drawer-viewport[data-side='left'] > * { margin-right: auto; }
  ui-drawer-viewport[data-side='right'] > * { margin-left: auto; }

  .sheet {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: var(--_gap);
    min-inline-size: 0;
    min-block-size: 0;
    padding: var(--_padding);
    border: var(--_border-width) solid var(--_border-color);
    background: var(--_background);
    box-shadow: ${overlay};
    color: var(--sp-color-foreground-default);
    outline: none;
  }
  .sheet[hidden] { display: none; }

  /* Side drawers fill the height and take a fixed width. Top and bottom sheets span the width, cap
     their height, and otherwise size to their content. */
  .sheet[data-side='left'],
  .sheet[data-side='right'] {
    inline-size: var(--_size);
    max-inline-size: calc(100vw - var(--_edge-gap));
    block-size: 100%;
  }
  .sheet[data-side='top'],
  .sheet[data-side='bottom'] {
    inline-size: 100%;
    block-size: fit-content;
    max-block-size: min(var(--_size), calc(100dvh - var(--_edge-gap)));
  }

  /* Only the corners that face the page are rounded, and the edge against the screen has no border. */
  .sheet[data-side='left'] {
    border-inline-start-width: 0;
    border-start-end-radius: var(--_radius);
    border-end-end-radius: var(--_radius);
  }
  .sheet[data-side='right'] {
    border-inline-end-width: 0;
    border-start-start-radius: var(--_radius);
    border-end-start-radius: var(--_radius);
  }
  .sheet[data-side='top'] {
    border-block-start-width: 0;
    border-end-start-radius: var(--_radius);
    border-end-end-radius: var(--_radius);
  }
  .sheet[data-side='bottom'] {
    border-block-end-width: 0;
    border-start-start-radius: var(--_radius);
    border-start-end-radius: var(--_radius);
  }

  /* A drag past the edge would open a gap; this strip carries the surface across it. */
  .sheet::after {
    content: '';
    position: absolute;
    background: inherit;
    pointer-events: none;
  }
  .sheet[data-side='left']::after { inset-block: 0; inline-size: var(--_size); right: 100%; }
  .sheet[data-side='right']::after { inset-block: 0; inline-size: var(--_size); left: 100%; }
  .sheet[data-side='top']::after { inset-inline: 0; block-size: var(--_size); bottom: 100%; }
  .sheet[data-side='bottom']::after { inset-inline: 0; block-size: var(--_size); top: 100%; }

  .grip {
    display: none;
    flex: none;
    inline-size: var(--_grip-width);
    block-size: var(--_grip-height);
    margin-inline: auto;
    border-radius: var(--sp-radius-pill);
    background: var(--sp-color-border-strong);
  }
  .sheet[data-side='bottom'] .grip,
  .sheet[data-side='top'] .grip { display: block; }
  .sheet[data-side='top'] .grip { order: 99; }

  .header {
    display: flex;
    flex: none;
    align-items: flex-start;
    gap: var(--_gap);
    min-inline-size: 0;
  }
  .header[hidden] { display: none; }
  .heading { flex: 1 1 auto; display: grid; gap: var(--_title-gap); min-inline-size: 0; }

  ui-drawer-title {
    display: block;
    margin: 0;
    font-size: var(--sp-type-subheading-size);
    line-height: var(--sp-type-subheading-line-height);
    font-weight: var(--sp-type-subheading-weight);
    letter-spacing: var(--sp-type-subheading-letter-spacing);
    overflow-wrap: anywhere;
  }
  ui-drawer-description {
    display: block;
    margin: 0;
    color: var(--sp-color-foreground-muted);
    font-size: var(--sp-type-body-size);
    line-height: var(--sp-type-body-line-height);
    font-weight: var(--sp-type-body-weight);
    overflow-wrap: anywhere;
  }
  ui-drawer-title[hidden],
  ui-drawer-description[hidden] { display: none; }

  .close {
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    inline-size: var(--_close-size);
    block-size: var(--_close-size);
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: var(--_close-radius);
    background: transparent;
    color: var(--sp-color-foreground-muted);
    font: inherit;
    cursor: pointer;
    transition: color var(--_duration) var(--_ease), background-color var(--_duration) var(--_ease);
  }
  .close:hover { background: var(--sp-color-surface-muted); color: var(--sp-color-foreground-default); }
  .close:focus-visible { outline: var(--_focus-width) solid var(--_focus-color); outline-offset: var(--_focus-offset); }
  .close svg { inline-size: var(--_close-icon); block-size: var(--_close-icon); }
  ::slotted([slot='close']) { flex: none; }

  .body {
    flex: 1 1 auto;
    min-block-size: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    color: var(--sp-color-foreground-default);
    font-size: var(--sp-type-body-size);
    line-height: var(--sp-type-body-line-height);
    font-weight: var(--sp-type-body-weight);
  }

  .footer {
    display: flex;
    flex: none;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: var(--sp-space-control-gap);
  }
  .footer[hidden] { display: none; }

  @media (prefers-reduced-motion: reduce) {
    .close { transition: none; }
  }

  @media (forced-colors: active) {
    .sheet { background: Canvas; color: CanvasText; border-color: CanvasText; box-shadow: none; }
    .grip { background: CanvasText; forced-color-adjust: none; }
    .close { color: ButtonText; }
    .close:focus-visible { outline-color: Highlight; }
  }
`;
