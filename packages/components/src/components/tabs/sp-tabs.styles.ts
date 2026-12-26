import { css } from 'lit';
import { elevationShadow } from '../shared/elevation.js';
import { motionDuration, motionEasing } from '../shared/motion.js';

// Tabs. Sizes, type and spacing are Tabs Component tokens over the Button and Density variables, so
// Relaxed and Compact change them. The Style collection owns the tab and track radius (Button radius), so
// Atlas, Selene, Helios and Ares change the shape. Colors are Semantic roles, so scheme, contrast and hue
// apply. The selected pill lifts with the shared raised-control elevation. Layout uses logical properties and
// the indicator is positioned from ui-sdk's measured box, so `dir="rtl"` mirrors the list and the arrow keys.
//
// Motion. A tab chosen with a pointer slides the indicator to it with `translate` (its size follows with
// width and height, because a scale would stretch the pill radius and shadow) over the Motion base
// duration and the symmetric loop curve, since the indicator is already on screen and moves. The new panel
// fades in over the fast duration. A tab chosen with the keyboard moves the indicator and shows the panel
// at once, so arrow-key navigation never lags behind the key. The first placement never animates. Tab
// text and hover fill change color over the instant duration. Reduced motion keeps the panel fade and the
// color changes and drops the slide.
const raised = elevationShadow('raised');

export const tabsStyles = css`
  :host {
    --_height: var(--sp-tabs-height-base);
    --_padding-x: var(--sp-tabs-padding-x-base);
    --_font: var(--sp-tabs-font-size-base);
    --_line: var(--sp-tabs-line-height-base);
    --_gap: var(--sp-tabs-gap);
    --_panel-gap: var(--sp-tabs-panel-gap);
    --_radius: var(--sp-tabs-radius);
    --_focus-color: var(--sp-tabs-focus-color);
    --_focus-width: var(--sp-tabs-focus-width);
    --_baseline-color: var(--sp-tabs-baseline-color);
    --_baseline-width: var(--sp-tabs-baseline-width);
    --_bar-color: var(--sp-tabs-bar-color);
    --_bar-width: var(--sp-tabs-bar-width);
    --_track-background: var(--sp-tabs-track-background);
    --_track-padding: var(--sp-tabs-track-padding);
    --_pill-background: var(--sp-tabs-pill-background);
    --_fade: var(--sp-tabs-fade-size);
    --_text: var(--sp-tabs-text);
    --_text-hover: var(--sp-tabs-text-hover);
    --_text-selected: var(--sp-tabs-text-selected);
    --_duration: ${motionDuration('base')};
    --_ease: ${motionEasing('loop')};
    --_panel-duration: ${motionDuration('fast')};
    --_color-duration: ${motionDuration('instant')};
    --_ease-color: ${motionEasing('standard')};

    display: block;
    min-inline-size: 0;
    color: var(--sp-color-foreground-default);
    font-family: var(--sp-font-family-body), system-ui, sans-serif;
  }

  :host([hidden]) { display: none; }
  :host([size='sm']) {
    --_height: var(--sp-tabs-height-sm);
    --_padding-x: var(--sp-tabs-padding-x-sm);
    --_font: var(--sp-tabs-font-size-sm);
    --_line: var(--sp-tabs-line-height-sm);
  }

  * { box-sizing: border-box; }

  ui-tabs { display: flex; flex-direction: column; min-inline-size: 0; }
  /* A vertical list fills the height it is given and scrolls inside it. Without a height it is as tall as its tabs. */
  :host([orientation='vertical']) ui-tabs { flex-direction: row; align-items: flex-start; block-size: 100%; }
  ui-tabs-tab { display: contents; }

  /* The frame does not scroll. It draws the baseline under the scrolling list so the selected
     bar can sit on it, and it keeps the track surface of the pill variant. */
  .frame { position: relative; flex: none; display: flex; flex-direction: column; min-inline-size: 0; min-block-size: 0; max-inline-size: 100%; }
  :host([orientation='vertical']) .frame { max-block-size: 100%; }

  .list {
    position: relative;
    z-index: 1;
    display: flex;
    flex: 1 1 auto;
    gap: var(--_gap);
    min-inline-size: 0;
    min-block-size: 0;
    overflow: auto;
    overscroll-behavior: contain;
    scrollbar-width: none;
    scroll-behavior: auto;
  }
  .list::-webkit-scrollbar { display: none; }
  :host(:not([orientation='vertical'])) .list { flex-direction: row; overflow-y: hidden; }
  :host([orientation='vertical']) .list { flex-direction: column; overflow-x: hidden; }

  /* Fade the clipped edge so a hidden tab is visible as overflow. */
  :host(:not([orientation='vertical'])) .list[data-fade-start] { mask-image: linear-gradient(to right, transparent, black var(--_fade)); }
  :host(:not([orientation='vertical'])) .list[data-fade-end] { mask-image: linear-gradient(to right, black calc(100% - var(--_fade)), transparent); }
  :host(:not([orientation='vertical'])) .list[data-fade-start][data-fade-end] { mask-image: linear-gradient(to right, transparent, black var(--_fade), black calc(100% - var(--_fade)), transparent); }
  :host([orientation='vertical']) .list[data-fade-start] { mask-image: linear-gradient(to bottom, transparent, black var(--_fade)); }
  :host([orientation='vertical']) .list[data-fade-end] { mask-image: linear-gradient(to bottom, black calc(100% - var(--_fade)), transparent); }
  :host([orientation='vertical']) .list[data-fade-start][data-fade-end] { mask-image: linear-gradient(to bottom, transparent, black var(--_fade), black calc(100% - var(--_fade)), transparent); }

  button {
    position: relative;
    z-index: 1;
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--_gap);
    block-size: var(--_height);
    min-inline-size: 0;
    margin: 0;
    padding-block: 0;
    padding-inline: var(--_padding-x);
    border: 0;
    border-radius: var(--_radius);
    background: transparent;
    color: var(--_text);
    font: inherit;
    font-size: var(--_font);
    line-height: var(--_line);
    font-weight: var(--sp-font-weight-emphasis);
    white-space: nowrap;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition-property: color, background-color;
    transition-duration: var(--_color-duration);
    transition-timing-function: var(--_ease-color);
  }
  :host([orientation='vertical']) button { justify-content: flex-start; inline-size: 100%; }

  @media (hover: hover) {
    button:hover:not([data-disabled]):not([data-selected]) { color: var(--_text-hover); }
  }
  button[data-selected] { color: var(--_text-selected); }
  button:active:not([data-disabled]) { color: var(--_text-selected); }

  /* The ring sits inside the tab. The list scrolls, so an outside ring would be clipped. */
  button:focus-visible { outline: var(--_focus-width) solid var(--_focus-color); outline-offset: calc(-1 * var(--_focus-width)); }

  button[data-disabled] { color: var(--sp-tabs-text-disabled); cursor: not-allowed; }

  slot[name^='tab-'] { display: contents; }

  /* Underline: a baseline under the whole list and a bar under the selected tab. */
  :host(:not([variant='pill'])) .frame::before {
    content: '';
    position: absolute;
    inset-inline: 0;
    inset-block-end: 0;
    block-size: var(--_baseline-width);
    background: var(--_baseline-color);
  }
  :host(:not([variant='pill'])[orientation='vertical']) .frame::before {
    inset-inline: auto 0;
    inset-block: 0;
    block-size: auto;
    inline-size: var(--_baseline-width);
  }
  :host(:not([variant='pill'])) button { --_radius: var(--sp-tabs-underline-radius); }
  @media (hover: hover) {
    :host(:not([variant='pill'])) button:hover:not([data-disabled]):not([data-selected]) { background: var(--sp-style-button-ghost-background-hover); }
  }
  :host(:not([variant='pill'])) button:active:not([data-disabled]) { background: var(--sp-style-button-ghost-background-pressed); }

  /* The indicator sits at the list origin and moves with translate, which the compositor animates. The
     measured offsets are physical, so the origin and the translate are physical too. */
  ui-tabs-indicator { position: absolute; pointer-events: none; z-index: 0; left: 0; top: 0; }
  :host(:not([variant='pill'])) ui-tabs-indicator {
    top: auto;
    bottom: 0;
    translate: var(--active-tab-left) 0;
    width: var(--active-tab-width);
    height: var(--_bar-width);
    background: var(--_bar-color);
  }
  :host(:not([variant='pill'])[orientation='vertical']) ui-tabs-indicator {
    left: auto;
    right: 0;
    top: 0;
    bottom: auto;
    translate: 0 var(--active-tab-top);
    width: var(--_bar-width);
    height: var(--active-tab-height);
  }
  :host(:not([variant='pill'])[orientation='vertical']:dir(rtl)) ui-tabs-indicator { left: 0; right: auto; }

  /* Pill: a muted track with a raised pill behind the selected tab. */
  :host([variant='pill']) .frame { border-radius: var(--_radius); background: var(--_track-background); }
  :host([variant='pill']) .list { padding: var(--_track-padding); border-radius: var(--_radius); }
  :host([variant='pill'][orientation='vertical']) .frame { inline-size: max-content; }
  :host([variant='pill']) ui-tabs-indicator {
    translate: var(--active-tab-left) var(--active-tab-top);
    width: var(--active-tab-width);
    height: var(--active-tab-height);
    border-radius: var(--_radius);
    background: var(--_pill-background);
    box-shadow: ${raised};
  }

  @media (prefers-reduced-motion: no-preference) {
    ui-tabs-indicator { transition-property: translate, width, height; transition-duration: var(--_duration); transition-timing-function: var(--_ease); }
    ui-tabs-indicator[data-activation-direction='none'],
    .tabs[data-input='keyboard'] ui-tabs-indicator { transition: none; }
  }

  /* Only a pointer choice fades the new panel in. The leaving panel hides at once, so the two never stack. */
  .tabs[data-input='pointer'] ui-tabs-panel { transition: opacity var(--_panel-duration) var(--_ease-color); }
  .tabs[data-input='pointer'] ui-tabs-panel[data-starting-style] { opacity: 0; }
  .tabs ui-tabs-panel[data-ending-style] { transition: none; }

  ui-tabs-panel { display: block; min-inline-size: 0; flex: 1 1 auto; color: var(--sp-color-foreground-default); font-size: var(--sp-type-body-size); line-height: var(--sp-type-body-line-height); }
  ui-tabs-panel[hidden] { display: none; }
  :host(:not([orientation='vertical'])) ui-tabs-panel { margin-block-start: var(--_panel-gap); }
  :host([orientation='vertical']) ui-tabs-panel { margin-inline-start: var(--_panel-gap); }
  ui-tabs-panel:focus-visible { outline: var(--_focus-width) solid var(--_focus-color); outline-offset: calc(-1 * var(--_focus-width)); border-radius: var(--_radius); }
  ::slotted(sp-tab) { display: block; }

  /* Backgrounds are replaced in forced-colors mode, so mark the selection with system colors. */
  @media (forced-colors: active) {
    .frame::before { forced-color-adjust: none; background: CanvasText; }
    ui-tabs-indicator { forced-color-adjust: none; }
    :host(:not([variant='pill'])) ui-tabs-indicator { background: Highlight; }
    :host([variant='pill']) ui-tabs-indicator { background: Canvas; outline: var(--_bar-width) solid Highlight; box-shadow: none; }
    :host([variant='pill']) .frame { outline: var(--_baseline-width) solid CanvasText; }
    button { forced-color-adjust: none; color: ButtonText; transition: none; }
    button[data-disabled] { color: GrayText; }
    button:focus-visible { outline-color: Highlight; }
  }
`;
