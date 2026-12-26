import { css, unsafeCSS } from 'lit';
import { elevationShadow } from '../shared/elevation.js';
import { durationOf, motionDuration, motionEasing, pressScale } from '../shared/motion.js';

// Breadcrumb. One shadow root holds the whole trail: the list, the separators and the overflow menu, so
// ui-sdk Menu binds its parts. Sizes, colors, focus and duration are Breadcrumb Component tokens that alias
// the Density control roles (the Button and menu metrics), so Relaxed and Compact change them. Link radius and the hover surface follow Style through the
// Button radius, so Atlas, Selene, Helios and Ares change the shape. Colors are Semantic roles, so scheme,
// contrast and hue apply. The overflow menu is a Dropdown Menu surface: it consumes the Dropdown Menu
// Component tokens and the dropdown-menu Elevation role (only its width and enter scale are Breadcrumb tokens).
// Every interactive target keeps the shared minimum target (--sp-size-min-target, 44px) hit area
// without changing the visual size, through an invisible ::after. Layout uses logical properties, and the
// chevron and slash separators are mirrored in right-to-left text.
//
// The chevron and the three dots are masks over currentColor, so they follow the text color in every
// scheme and contrast. They are inlined as data URIs so the package needs no asset copy step.
const chevron = unsafeCSS(`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M9 5l7 7-7 7'/%3E%3C/svg%3E")`);
const dots = unsafeCSS(`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Ccircle cx='5' cy='12' r='1.75' fill='black'/%3E%3Ccircle cx='12' cy='12' r='1.75' fill='black'/%3E%3Ccircle cx='19' cy='12' r='1.75' fill='black'/%3E%3C/svg%3E")`);

export const breadcrumbStyles = css`
  :host {
    --_font: var(--sp-breadcrumb-font-size-md);
    --_line: var(--sp-breadcrumb-line-height-md);
    --_icon: var(--sp-breadcrumb-icon-size-md);
    --_gap: var(--sp-breadcrumb-gap-md);
    --_item-gap: var(--sp-breadcrumb-item-gap);
    --_ellipsis-size: var(--sp-breadcrumb-ellipsis-size-md);
    --_target: var(--sp-size-min-target);
    --_radius: var(--sp-breadcrumb-radius);
    --_link: var(--sp-breadcrumb-link-color);
    --_link-hover: var(--sp-breadcrumb-link-hover-color);
    --_page: var(--sp-breadcrumb-page-color);
    --_page-weight: var(--sp-breadcrumb-page-weight);
    --_separator: var(--sp-breadcrumb-separator-color);
    --_hover-surface: var(--sp-breadcrumb-hover-background);
    --_pressed-surface: var(--sp-breadcrumb-pressed-background);
    --_focus-color: var(--sp-breadcrumb-focus-color);
    --_focus-width: var(--sp-breadcrumb-focus-width);
    --_focus-offset: var(--sp-breadcrumb-focus-offset);
    --_underline-offset: var(--sp-breadcrumb-underline-offset);
    --_menu-width: var(--sp-breadcrumb-menu-width);
    --_scale-from: var(--sp-breadcrumb-menu-scale-from);
    --_duration: ${durationOf('--sp-breadcrumb-duration')};
    --_ease: ${motionEasing('emphasized')};
    --_exit-duration: ${motionDuration('instant')};
    --_hover-duration: ${motionDuration('instant')};
    --_standard: ${motionEasing('standard')};

    display: block;
    min-inline-size: 0;
    max-inline-size: 100%;
    color: var(--_page);
    font-family: var(--sp-type-body-family), system-ui, sans-serif;
    font-size: var(--_font);
    line-height: var(--_line);
    letter-spacing: var(--sp-type-body-letter-spacing);
  }

  :host([hidden]) { display: none; }

  :host([size='sm']) {
    --_font: var(--sp-breadcrumb-font-size-sm);
    --_line: var(--sp-breadcrumb-line-height-sm);
    --_icon: var(--sp-breadcrumb-icon-size-sm);
    --_gap: var(--sp-breadcrumb-gap-sm);
    --_ellipsis-size: var(--sp-breadcrumb-ellipsis-size-sm);
  }

  *, *::before, *::after { box-sizing: border-box; }

  nav { display: block; min-inline-size: 0; }

  /* One column per item, each between nothing and its natural width. When the row is too narrow the grid
     shares the space out evenly, so short labels keep their full text and only long labels truncate. */
  ol {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(0, max-content);
    justify-content: start;
    align-items: center;
    column-gap: var(--_gap);
    min-inline-size: 0;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  /* An item is the link or page plus the separator that follows it. */
  li {
    display: flex;
    align-items: center;
    gap: var(--_gap);
    min-inline-size: 0;
  }

  .link, .page, .text {
    display: inline-flex;
    align-items: center;
    gap: var(--_item-gap);
    min-inline-size: 0;
    max-inline-size: 100%;
  }

  .link {
    position: relative;
    border-radius: var(--_radius);
    color: var(--_link);
    text-decoration: none;
    -webkit-tap-highlight-color: transparent;
  }
  .text { color: var(--_link); }
  .page { color: var(--_page); font-weight: var(--_page-weight); }

  /* Enlarge the hit area to the target size without changing the layout. Links grow in height only, so
     neighbouring links never overlap along the row. */
  .link::after, .ellipsis::after {
    content: '';
    position: absolute;
    inset-block: calc((100% - var(--_target)) / 2);
    inset-inline: 0;
  }
  .ellipsis::after { inset-inline: calc((100% - var(--_target)) / 2); }

  .label {
    min-inline-size: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .icon { display: none; flex: none; align-items: center; justify-content: center; }
  .icon[data-filled] { display: inline-flex; }
  .icon ::slotted(*) { inline-size: var(--_icon); block-size: var(--_icon); flex: none; }

  @media (hover: hover) and (pointer: fine) {
    .link:hover { color: var(--_link-hover); text-decoration: underline; text-underline-offset: var(--_underline-offset); }
  }
  .link:active { color: var(--_link-hover); }

  .link:focus-visible, .ellipsis:focus-visible {
    outline: var(--_focus-width) solid var(--_focus-color);
    outline-offset: var(--_focus-offset);
  }

  /* Separators are decorative. The chevron and slash mirror in right-to-left text; custom text does not. */
  .separator {
    display: inline-flex;
    flex: none;
    align-items: center;
    color: var(--_separator);
    pointer-events: none;
    user-select: none;
  }
  .separator[data-kind='chevron']::before {
    content: '';
    display: block;
    inline-size: var(--_icon);
    block-size: var(--_icon);
    background: currentColor;
    mask: ${chevron} center / contain no-repeat;
  }
  .separator[data-kind='slash']::before { content: '/'; }
  :host(:dir(rtl)) .separator[data-kind='chevron'],
  :host(:dir(rtl)) .separator[data-kind='slash'] { transform: scaleX(-1); }
  .separator > * { inline-size: var(--_icon); block-size: var(--_icon); }

  /* The overflow control. */
  ui-menu-trigger { display: contents; }
  .ellipsis {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    inline-size: var(--_ellipsis-size);
    block-size: var(--_ellipsis-size);
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: var(--_radius);
    background: transparent;
    color: var(--_link);
    font: inherit;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .dots {
    display: block;
    inline-size: var(--_icon);
    block-size: var(--_icon);
    background: currentColor;
    mask: ${dots} center / contain no-repeat;
  }
  @media (hover: hover) and (pointer: fine) {
    .ellipsis:hover { background: var(--_hover-surface); color: var(--_link-hover); }
  }
  .ellipsis:active, .ellipsis[aria-expanded='true'] { background: var(--_pressed-surface); color: var(--_link-hover); }

  /* The hidden items. ui-sdk Menu places the panel in the top layer and owns focus, Escape and the arrow
     keys. Menu content keeps the browser popover chrome, so the surface is drawn here. */
  ui-menu-content {
    inline-size: var(--_menu-width);
    max-inline-size: var(--available-width, 100vw);
    max-block-size: var(--available-height, 100vh);
    overflow: auto;
    overscroll-behavior: contain;
    padding: var(--sp-dropdown-menu-popup-padding);
    border: var(--sp-dropdown-menu-border-width) solid var(--sp-surface-border);
    border-radius: var(--sp-menu-radius);
    background: var(--sp-surface-background);
    color: var(--sp-color-foreground-default);
    box-shadow: ${elevationShadow('dropdown-menu')};
    font-family: var(--sp-type-body-family), system-ui, sans-serif;
    font-size: var(--sp-dropdown-menu-font-size);
    line-height: var(--sp-dropdown-menu-line-height);
    transform-origin: var(--transform-origin);
    opacity: 1;
  }
  ui-menu-content:focus { outline: none; }

  ui-menu-item { display: block; }
  ui-menu-item > a, ui-menu-item:not([as-child]) {
    display: flex;
    align-items: center;
    gap: var(--sp-dropdown-menu-item-gap);
    min-block-size: var(--sp-dropdown-menu-item-min-height);
    padding-block: var(--sp-dropdown-menu-item-padding-y);
    padding-inline: var(--sp-dropdown-menu-item-padding-x);
    border-radius: var(--sp-dropdown-menu-item-radius);
    color: var(--sp-color-foreground-default);
    text-decoration: none;
    cursor: default;
    outline: none;
  }
  ui-menu-item > a > span { min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  ui-menu-item[data-highlighted],
  ui-menu-item > a[data-highlighted],
  ui-menu-item:focus-visible,
  ui-menu-item > a:focus-visible {
    background: var(--sp-dropdown-menu-item-active-background);
    color: var(--sp-dropdown-menu-item-active-foreground);
    outline: var(--sp-dropdown-menu-border-width) solid var(--sp-selection-focus-color);
    outline-offset: calc(-1 * var(--sp-dropdown-menu-border-width));
  }
  ui-menu-item[data-disabled], ui-menu-item[data-disabled] > a { color: var(--sp-color-foreground-disabled); }

  /* Motion. Links and the ellipsis change color over the instant duration and the ellipsis presses to the
     shared press scale. The menu fades and scales in from the ellipsis (--transform-origin) over the
     Breadcrumb duration on the emphasized curve and leaves over the instant duration on the standard curve.
     Reduced motion keeps the color changes and the menu fade and drops the press and the scale. */
  .link, .ellipsis { transition: color var(--_hover-duration) var(--_standard), background-color var(--_hover-duration) var(--_standard), scale var(--_duration) var(--_standard); }
  .ellipsis:active { scale: ${pressScale}; }
  ui-menu-content { transition: opacity var(--_duration) var(--_ease), scale var(--_duration) var(--_ease); }
  ui-menu-content[data-starting-style],
  ui-menu-content[data-ending-style] { opacity: 0; scale: var(--_scale-from); }
  ui-menu-content[data-ending-style] { transition-duration: var(--_exit-duration); transition-timing-function: var(--_standard); }

  @media (prefers-reduced-motion: reduce) {
    .ellipsis:active { scale: none; }
    ui-menu-content { transition-property: opacity; }
    ui-menu-content[data-starting-style],
    ui-menu-content[data-ending-style] { scale: 1; }
  }

  /* Backgrounds are replaced in forced-colors mode, so keep the masks visible and use system colors. */
  @media (forced-colors: active) {
    .link { color: LinkText; }
    .text { color: CanvasText; }
    .page { color: CanvasText; }
    .separator { color: CanvasText; }
    .separator[data-kind='chevron']::before, .dots { forced-color-adjust: none; background: currentColor; }
    .ellipsis { forced-color-adjust: none; color: ButtonText; }
    .ellipsis:hover, .ellipsis[aria-expanded='true'] { background: Highlight; color: HighlightText; }
    .link:focus-visible, .ellipsis:focus-visible { outline-color: Highlight; }
    ui-menu-content { forced-color-adjust: none; background: Canvas; color: CanvasText; border-color: CanvasText; box-shadow: none; }
    ui-menu-item[data-highlighted], ui-menu-item > a[data-highlighted], ui-menu-item > a:focus-visible { forced-color-adjust: none; background: Highlight; color: HighlightText; outline-color: Highlight; }
    ui-menu-item[data-disabled], ui-menu-item[data-disabled] > a { color: GrayText; }
  }
`;
