import { css, unsafeCSS } from 'lit';
import { elevationShadow } from '../shared/elevation.js';
import { motionDuration, motionEasing } from '../shared/motion.js';

const check = unsafeCSS(`url("${new URL('./assets/check.svg', import.meta.url).href}")`);
const chevron = unsafeCSS(`url("${new URL('./assets/chevron-right.svg', import.meta.url).href}")`);

/**
 * The child elements of a Dropdown Menu (content, items, groups, labels, separators, sub menus) are
 * carriers: they keep their tag names and attributes but draw nothing. The parent reads them and renders
 * the whole menu in its own shadow root, so ui-sdk binds its parts.
 */
export const carrierStyles = css`
  :host { display: none !important; }
`;

// Dropdown Menu. One shadow root holds the whole ui-sdk Menu: trigger, popup, rows, groups and sub menus.
// The popup is a Surface (Style owns radius, fill and border) lifted by the dropdown-menu Elevation role.
// Rows keep the 32/28px minimum height, padding and gap of the Menu Density roles, and the Style row
// radius. System owns the highlighted row and checked text, independent of Brand; Danger stays semantic and
// disabled wins. The popup and every sub menu enter from their trigger (fade, overlay scale and a short
// nudge away from the trigger, read from data-side) with the Motion base duration and emphasized curve, and
// leave faster and quieter (fade and scale, fast and standard). Row highlight never animates: keyboard and
// pointer share data-highlighted, and arrow-key travel must stay instant. Reduced motion keeps the fade
// only. ui-sdk writes position, inset, margin and the top layer; this file never
// sets them. Layout uses logical properties so an inherited or nested `dir` mirrors the menu.
export const dropdownMenuStyles = css`
  :host {
    --_gap: var(--sp-dropdown-menu-popup-gap);
    --_padding: var(--sp-dropdown-menu-popup-padding);
    --_border-width: var(--sp-dropdown-menu-border-width);
    --_radius: var(--sp-menu-radius);
    --_row-gap: var(--sp-dropdown-menu-item-gap);
    --_row-height: var(--sp-dropdown-menu-item-min-height);
    --_row-padding-y: var(--sp-dropdown-menu-item-padding-y);
    --_row-padding-x: var(--sp-dropdown-menu-item-padding-x);
    --_row-radius: var(--sp-dropdown-menu-item-radius);
    --_row-active-background: var(--sp-dropdown-menu-item-active-background);
    --_row-active-foreground: var(--sp-dropdown-menu-item-active-foreground);
    --_icon: var(--sp-dropdown-menu-icon-size);
    --_width: var(--sp-dropdown-menu-width-small);
    --_max-height: var(--sp-dropdown-menu-viewport-max-height);
    --_section-padding: var(--sp-dropdown-menu-section-padding);
    --_scale-from: var(--sp-motion-overlay-scale-from);
    --_nudge: var(--sp-prim-space-1);
    --_enter: ${motionDuration('base')};
    --_enter-ease: ${motionEasing('emphasized')};
    --_exit: ${motionDuration('fast')};
    --_exit-ease: ${motionEasing('standard')};

    display: inline-block;
    max-inline-size: 100%;
  }

  :host([hidden]) { display: none; }

  *, *::before, *::after { box-sizing: border-box; }

  .trigger { display: inline-flex; max-inline-size: 100%; }
  ui-menu, ui-menu-sub { display: contents; }

  ui-menu-content, ui-menu-sub-content {
    inline-size: var(--_width);
    max-inline-size: min(var(--available-width, 100vw), calc(100vw - var(--_gap) * 2));
    max-block-size: min(var(--_max-height), var(--available-height, 100vh));
    overflow: auto;
    overscroll-behavior: contain;
    padding: var(--_padding);
    border: var(--_border-width) solid var(--sp-surface-border);
    border-radius: var(--_radius);
    background: var(--sp-surface-background);
    color: var(--sp-color-foreground-default);
    box-shadow: ${elevationShadow('dropdown-menu')};
    font-family: var(--sp-font-family-body), sans-serif;
    font-size: var(--sp-dropdown-menu-font-size);
    line-height: var(--sp-dropdown-menu-line-height);
    transform-origin: var(--transform-origin);
    outline: none;
    transition: opacity var(--_enter) var(--_enter-ease), scale var(--_enter) var(--_enter-ease), translate var(--_enter) var(--_enter-ease);
  }
  ui-menu-content:focus, ui-menu-sub-content:focus { outline: none; }
  /* The first frame snaps to the start state, so data-side arriving during it never plays a reverse nudge. */
  :is(ui-menu-content, ui-menu-sub-content)[data-starting-style] { opacity: 0; scale: var(--_scale-from); transition: none; }
  :is(ui-menu-content, ui-menu-sub-content)[data-starting-style][data-side='bottom'] { translate: 0 calc(-1 * var(--_nudge)); }
  :is(ui-menu-content, ui-menu-sub-content)[data-starting-style][data-side='top'] { translate: 0 var(--_nudge); }
  :is(ui-menu-content, ui-menu-sub-content)[data-starting-style][data-side='left'] { translate: var(--_nudge) 0; }
  :is(ui-menu-content, ui-menu-sub-content)[data-starting-style][data-side='right'] { translate: calc(-1 * var(--_nudge)) 0; }
  :is(ui-menu-content, ui-menu-sub-content)[data-ending-style] {
    opacity: 0;
    scale: var(--_scale-from);
    transition-duration: var(--_exit);
    transition-timing-function: var(--_exit-ease);
  }
  [data-size='base'] { --_width: var(--sp-dropdown-menu-width-base); }
  [data-size='large'] { --_width: var(--sp-dropdown-menu-width-large); }

  .section { padding: var(--_section-padding); overflow-wrap: anywhere; }
  .section[part='header'] { font-weight: var(--sp-font-weight-emphasis); }
  .section[part='footer'] { color: var(--sp-color-foreground-muted); font-size: var(--sp-font-size-body-small); }

  .label, .group-label {
    display: block;
    padding: var(--_row-padding-y) var(--_row-padding-x);
    font-weight: var(--sp-font-weight-emphasis);
    color: var(--sp-color-foreground-muted);
    overflow-wrap: anywhere;
  }

  ui-menu-separator { display: block; padding-block: var(--_padding); }
  ui-menu-separator::before { content: ''; display: block; border-block-start: var(--_border-width) solid var(--sp-color-border-subtle); }

  ui-menu-group, ui-menu-radio-group { display: block; }

  .item {
    display: flex;
    align-items: center;
    gap: var(--_row-gap);
    min-block-size: var(--_row-height);
    padding: var(--_row-padding-y) var(--_row-padding-x);
    border-radius: var(--_row-radius);
    color: var(--sp-color-foreground-default);
    font: inherit;
    cursor: default;
    outline: none;
  }
  .item[data-checked] { color: var(--sp-color-system-text); }
  .item[data-variant='destructive'] { color: var(--sp-color-danger-text); }

  .copy { flex: 1; min-inline-size: 0; overflow-wrap: anywhere; }
  .description { display: block; color: var(--sp-color-foreground-muted); font-size: var(--sp-font-size-body-small); }
  .description:empty { display: none; }
  .icon { display: flex; flex: none; }
  .icon > * { inline-size: var(--_icon); block-size: var(--_icon); flex: none; }
  .mark, .arrow { display: block; flex: none; inline-size: var(--_icon); block-size: var(--_icon); background: currentColor; mask-size: contain; mask-position: center; mask-repeat: no-repeat; }
  .mark { mask-image: ${check}; visibility: hidden; }
  .mark[data-inset] { mask-image: none; }
  .item[data-checked] .mark:not([data-inset]) { visibility: visible; }
  .item[data-mixed] .mark:not([data-inset]) { visibility: visible; mask-image: none; block-size: var(--_border-width); }
  .arrow { mask-image: ${chevron}; }
  :host(:dir(rtl)) .arrow { transform: scaleX(-1); }
  .shortcut { flex: none; color: inherit; font-size: var(--sp-font-size-body-small); white-space: nowrap; }

  .item[data-highlighted], .item:focus-visible {
    background: var(--_row-active-background);
    color: var(--_row-active-foreground);
    outline: var(--_border-width) solid var(--sp-selection-focus-color);
    outline-offset: calc(-1 * var(--_border-width));
  }
  .item[data-highlighted] .description, .item:focus-visible .description { color: inherit; }
  .item[data-variant='destructive'][data-highlighted], .item[data-variant='destructive']:focus-visible {
    background: var(--sp-color-danger-subtle-hover);
    color: var(--sp-color-danger-text);
  }
  .item[data-disabled] { color: var(--sp-color-foreground-disabled); }
  .item[data-disabled] .description { color: inherit; }

  @media (prefers-reduced-motion: reduce) {
    ui-menu-content, ui-menu-sub-content { transition-property: opacity; }
    :is(ui-menu-content, ui-menu-sub-content):is([data-starting-style], [data-ending-style]) { scale: none; translate: none; }
  }

  @media (forced-colors: active) {
    ui-menu-content, ui-menu-sub-content { forced-color-adjust: none; background: Canvas; color: CanvasText; border-color: CanvasText; box-shadow: none; }
    .item { color: CanvasText; }
    .item[data-highlighted], .item:focus-visible, .item[data-variant='destructive'][data-highlighted], .item[data-variant='destructive']:focus-visible { forced-color-adjust: none; background: Highlight; color: HighlightText; outline-color: Highlight; }
    .item[data-disabled] { color: GrayText; }
    .mark, .arrow { forced-color-adjust: none; background: currentColor; }
    ui-menu-separator::before { border-color: CanvasText; }
  }
`;
