import { css } from 'lit';
import { durationOf, motionEasing } from '../shared/motion.js';
import { elevationShadow } from '../shared/elevation.js';

const standard = motionEasing('standard');
const emphasized = motionEasing('emphasized');

// Styling for the `ui-toast-region` tree that `sp-toaster` renders in its own shadow root.
//
// ui-sdk writes its default region styles (position, z-index, list reset) into the document, which never
// reach a shadow root, and the region is a `popover="manual"` element whose UA styles (centered, bordered,
// opaque) apply instead. This sheet therefore does both jobs: it resets the popover and places the region.
//
// Token use: width, padding, gaps, stack peek and scale step, the surface (radius, fill, border), the icon,
// the close control, the action button, the loading ring and the move and fade durations are Toast Component
// tokens. The surface, border, radius and the two-layer overlay shadow follow the Style collection (Atlas
// draws a border, Helios adds a shadow). Type uses the label and body-small roles, the action is a small
// Button recipe from the Style button tokens, and the close control matches Icon Button extra small. Padding,
// gaps and icon size alias Density roles, so Compact density tightens the whole stack. The spinner ring
// aliases the Spinner geometry and timing tokens.
//
// Motion: the newest toast slides in from its screen edge and fades in, and the stack moves and resizes with
// it, all over the Toast move duration on the emphasized curve, so every toast in the stack travels as one.
// The strong ease-out puts most of that travel in the first frames. A leaving toast fades and slides toward
// its edge over the shorter Toast fade duration on the standard curve. Reduced motion keeps the fades and
// holds every toast in place.
//
// Layout uses logical properties, so an inherited or nested `dir` mirrors the region, the icon and the
// buttons. Region placement is the only physical-feeling rule (safe-area insets) and takes the larger side.
export const toasterStyles = css`
  :host {
    --_edge: var(--sp-toast-viewport-inset);
    --_peek: var(--sp-toast-stack-peek);
    --_scale-step: var(--sp-toast-stack-scale-step);
    --_width: var(--sp-toast-width);
    --_pad-x: var(--sp-toast-padding-x);
    --_pad-y: var(--sp-toast-padding-y);
    --_gap: var(--sp-toast-gap);
    --_content-gap: var(--sp-toast-content-gap);
    --_radius: var(--sp-toast-radius);
    --_background: var(--sp-toast-background);
    --_border: var(--sp-toast-border);
    --_border-width: var(--sp-toast-border-width);
    --_foreground: var(--sp-toast-foreground);
    --_muted: var(--sp-toast-description-foreground);
    --_icon-size: var(--sp-toast-icon-size);
    --_close-size: var(--sp-toast-close-size);
    --_close-icon: var(--sp-toast-close-icon-size);
    --_close-foreground: var(--sp-toast-close-foreground);
    --_close-hover-foreground: var(--sp-toast-close-hover-foreground);
    --_action-height: var(--sp-toast-action-height);
    --_action-pad: var(--sp-toast-action-padding-x);
    --_stroke: var(--sp-toast-spinner-stroke-width);
    --_focus-color: var(--sp-toast-focus-color);
    --_focus-width: var(--sp-toast-focus-width);
    --_focus-offset: var(--sp-toast-focus-offset);
    --_spin: ${durationOf('--sp-toast-spinner-duration')};
    --_pulse: ${durationOf('--sp-toast-spinner-reduced-motion-duration')};
    --_move: ${durationOf('--sp-toast-move-duration')};
    --_fade: ${durationOf('--sp-toast-fade-duration')};
    --_title-line: calc(var(--sp-type-label-size) * var(--sp-type-label-line-height));
    --_body-line: calc(var(--sp-type-body-small-size) * var(--sp-type-body-small-line-height));

    /* The host draws nothing: the region lives in the top layer. */
    display: contents;
  }

  :host([hidden]) {
    display: none;
  }

  * {
    box-sizing: border-box;
  }

  /* ---- Region: a popover reset, then placement ---- */
  ui-toast-region {
    --_dir: -1;
    /* The region carries an HTML align attribute for its placement, which browsers map to text-align. ui-sdk resets
       that for its part elements but not for this root element, so toast text would sit at the end edge. */
    text-align: start;
    position: fixed;
    inset: auto;
    display: block;
    inline-size: var(--_width);
    max-inline-size: calc(100% - 2 * var(--_edge));
    block-size: var(--toast-front-height, 0px);
    margin: 0;
    padding: 0;
    border: 0;
    overflow: visible;
    background: none;
    color: inherit;
    transition: block-size var(--_move) ${emphasized};
  }

  ui-toast-region[data-side='top'] {
    --_dir: 1;
    inset-block-start: calc(var(--_edge) + env(safe-area-inset-top, 0px));
  }

  ui-toast-region[data-side='bottom'] {
    inset-block-end: calc(var(--_edge) + var(--keyboard-inset, 0px) + env(safe-area-inset-bottom, 0px));
  }

  ui-toast-region[data-align='start'] {
    inset-inline-start: calc(var(--_edge) + max(env(safe-area-inset-left, 0px), env(safe-area-inset-right, 0px)));
  }

  ui-toast-region[data-align='end'] {
    inset-inline-end: calc(var(--_edge) + max(env(safe-area-inset-left, 0px), env(safe-area-inset-right, 0px)));
  }

  /* Both insets zero and auto margins center it in either direction. */
  ui-toast-region[data-align='center'] {
    inset-inline: 0;
    margin-inline: auto;
  }

  ui-toast-region[data-expanded] {
    block-size: calc(var(--toast-stack-height, 0px) + (var(--toast-count, 1) - 1) * var(--_peek));
  }

  [data-slot='toast-list'] {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  /* ---- One toast ---- */
  ui-toast {
    --_y: calc(var(--toast-index, 0) * var(--_peek) * var(--_dir));
    --_tone: var(--sp-color-foreground-muted);
    --_first-line: var(--_title-line);

    position: absolute;
    inset-inline: 0;
    z-index: calc(100 - var(--toast-index, 0));
    display: flex;
    align-items: flex-start;
    gap: var(--_gap);
    block-size: var(--toast-height, auto);
    padding-block: var(--_pad-y);
    padding-inline: var(--_pad-x);
    overflow: hidden;
    border: var(--_border-width) solid var(--_border);
    border-radius: var(--_radius);
    background: var(--_background);
    color: var(--_foreground);
    box-shadow: ${elevationShadow('popover')};
    font-family: var(--sp-type-body-small-family), system-ui, sans-serif;
    font-size: var(--sp-type-body-small-size);
    font-weight: var(--sp-type-body-small-weight);
    line-height: var(--sp-type-body-small-line-height);
    letter-spacing: var(--sp-type-body-small-letter-spacing);
    translate: var(--toast-swipe-x, 0px) calc(var(--_y) + var(--toast-swipe-y, 0px));
    scale: calc(1 - var(--toast-index, 0) * var(--_scale-step));
    transform-origin: 50% calc(50% - var(--_dir) * 50%);
    transition-property: translate, scale, opacity, block-size;
    transition-duration: var(--_move), var(--_move), var(--_fade), var(--_move);
    transition-timing-function: ${emphasized}, ${emphasized}, ${standard}, ${emphasized};
    user-select: none;
    -webkit-user-select: none;
    outline: none;
  }

  ui-toast-region[data-side='bottom'] ui-toast {
    inset-block-end: 0;
  }

  ui-toast-region[data-side='top'] ui-toast {
    inset-block-start: 0;
  }

  ui-toast:focus-visible {
    outline: var(--_focus-width) solid var(--_focus-color);
    outline-offset: var(--_focus-offset);
  }

  /* A toast without a title starts its text on the description's line. */
  ui-toast:not(:has(ui-toast-title:not([hidden]))) {
    --_first-line: var(--_body-line);
  }

  /* Stack: behind the newest toast a collapsed stack only peeks, so the toasts behind keep the front's height and hide their text. */
  ui-toast:not([data-front], [data-expanded]) {
    block-size: var(--toast-front-height, auto);
  }

  ui-toast:not([data-front], [data-expanded]) > * {
    opacity: 0;
  }

  ui-toast > * {
    transition: opacity var(--_fade) ${standard};
  }

  ui-toast[data-expanded] {
    --_y: calc(var(--_dir) * (var(--toast-offset, 0px) + var(--toast-index, 0) * var(--_peek)));
    scale: 1;
  }

  ui-toast[data-starting-style] {
    transition: none;
  }

  ui-toast[data-starting-style][data-front] {
    --_y: calc(var(--_dir) * -1 * 100%);
    opacity: 0;
  }

  ui-toast[data-starting-style]:not([data-front]) {
    opacity: 0;
  }

  ui-toast[data-ending-style] {
    opacity: 0;
    translate: var(--toast-swipe-x, 0px) calc(var(--_y) - var(--_dir) * 100%);
    transition-duration: var(--_fade);
    transition-timing-function: ${standard};
  }

  ui-toast[data-ending-style][data-swipe-direction='left'] {
    translate: calc(-1 * var(--_width)) var(--_y);
  }

  ui-toast[data-ending-style][data-swipe-direction='right'] {
    translate: var(--_width) var(--_y);
  }

  ui-toast[data-swiping] {
    transition: none;
  }

  /* ---- Tones ---- */
  ui-toast[data-type='info'] { --_tone: var(--sp-color-information-text); }
  ui-toast[data-type='success'] { --_tone: var(--sp-color-success-text); }
  ui-toast[data-type='warning'] { --_tone: var(--sp-color-warning-text); }
  ui-toast[data-type='error'] { --_tone: var(--sp-color-danger-text); }
  ui-toast[data-type='loading'] { --_tone: var(--sp-color-foreground-muted); }

  /* ---- Icon ---- */
  .media {
    display: none;
    flex: none;
    align-items: center;
    justify-content: center;
    inline-size: var(--_icon-size);
    block-size: var(--_first-line);
    color: var(--_tone);
  }

  ui-toast:not([data-type='default']) .media,
  ui-toast[data-custom-icon] .media {
    display: flex;
  }

  .media > * {
    display: none;
    flex: none;
  }

  .media svg {
    inline-size: var(--_icon-size);
    block-size: var(--_icon-size);
  }

  ui-toast[data-type='info'] [data-icon='info'],
  ui-toast[data-type='success'] [data-icon='success'],
  ui-toast[data-type='warning'] [data-icon='warning'],
  ui-toast[data-type='error'] [data-icon='danger'],
  ui-toast[data-type='loading'] [data-icon='loading'] {
    display: block;
  }

  /* A custom icon replaces the tone icon. */
  ui-toast[data-custom-icon] .media > :not([data-slot='custom-icon']) {
    display: none;
  }

  ui-toast[data-custom-icon] [data-slot='custom-icon'] {
    display: flex;
    inline-size: 100%;
    block-size: 100%;
    align-items: center;
    justify-content: center;
  }

  /* CSS-only loading ring: a faint track with one arc that turns. */
  .ring {
    inline-size: var(--_icon-size);
    block-size: var(--_icon-size);
    border: var(--_stroke) solid color-mix(in srgb, currentColor 25%, transparent);
    border-block-start-color: currentColor;
    border-radius: var(--sp-radius-pill);
    animation: spin var(--_spin) linear infinite;
  }

  @keyframes spin {
    to { rotate: 1turn; }
  }

  @keyframes pulse {
    50% { opacity: 0.4; }
  }

  /* ---- Text ---- */
  .content {
    display: grid;
    flex: 1 1 0;
    gap: var(--_content-gap);
    min-inline-size: 0;
    overflow-wrap: anywhere;
  }

  ui-toast-title,
  ui-toast-description {
    display: block;
    min-inline-size: 0;
  }

  ui-toast-title[hidden],
  ui-toast-description[hidden],
  ui-toast-action[hidden],
  ui-toast-close[hidden] {
    display: none;
  }

  ui-toast-title {
    font-family: var(--sp-type-label-family), system-ui, sans-serif;
    font-size: var(--sp-type-label-size);
    font-weight: var(--sp-type-label-weight);
    line-height: var(--sp-type-label-line-height);
    letter-spacing: var(--sp-type-label-letter-spacing);
  }

  ui-toast-description {
    color: var(--_muted);
  }

  ui-toast-title + ui-toast-description {
    margin-block-start: 0;
  }

  /* ---- Action: the small secondary Button recipe from the Style collection ---- */
  ui-toast-action {
    display: flex;
    flex: none;
    align-self: center;
  }

  ui-toast-action button {
    --_border: var(--sp-style-button-secondary-border-default);
    --_fill: var(--sp-style-button-secondary-background-default);
    --_color: var(--sp-style-button-secondary-foreground-default);

    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    block-size: var(--_action-height);
    margin: 0;
    padding-inline: var(--_action-pad);
    border: var(--sp-style-button-border-width) solid var(--_border);
    border-radius: var(--sp-style-button-radius);
    background: var(--_fill);
    color: var(--_color);
    font-family: var(--sp-font-family-body), system-ui, sans-serif;
    font-size: var(--sp-button-font-size-sm);
    font-weight: var(--sp-font-weight-emphasis);
    line-height: var(--sp-button-line-height-sm);
    white-space: nowrap;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  @media (hover: hover) {
    ui-toast-action button:hover:not([data-pending]) {
      --_border: var(--sp-style-button-secondary-border-hover);
      --_fill: var(--sp-style-button-secondary-background-hover);
      --_color: var(--sp-style-button-secondary-foreground-hover);
    }
  }

  ui-toast-action button:active:not([data-pending]) {
    --_border: var(--sp-style-button-secondary-border-pressed);
    --_fill: var(--sp-style-button-secondary-background-pressed);
    --_color: var(--sp-style-button-secondary-foreground-pressed);
  }

  ui-toast-action button[data-pending] {
    cursor: progress;
    opacity: 0.6;
  }

  /* ---- Close: the Icon Button extra small recipe, centered on the first text line ---- */
  ui-toast-close {
    display: flex;
    flex: none;
    align-self: flex-start;
    margin-block: calc((var(--_first-line) - var(--_close-size)) / 2);
  }

  ui-toast-close button {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    inline-size: var(--_close-size);
    block-size: var(--_close-size);
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: var(--sp-style-button-radius);
    background: transparent;
    color: var(--_close-foreground);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  ui-toast-close button svg {
    display: block;
    inline-size: var(--_close-icon);
    block-size: var(--_close-icon);
  }

  @media (hover: hover) {
    ui-toast-close button:hover {
      background: color-mix(in srgb, currentColor 12%, transparent);
      color: var(--_close-hover-foreground);
    }
  }

  ui-toast-close button:active {
    background: color-mix(in srgb, currentColor 20%, transparent);
  }

  ui-toast-action button:focus-visible,
  ui-toast-close button:focus-visible {
    outline: var(--_focus-width) solid var(--_focus-color);
    outline-offset: var(--_focus-offset);
  }

  /* The visible control stays Density sized; its hit area grows to the minimum target. */
  ui-toast-action button::before,
  ui-toast-close button::before {
    content: '';
    position: absolute;
    inset-block: min(0px, calc((100% - var(--sp-size-min-target)) / 2));
    inset-inline: min(0px, calc((100% - var(--sp-size-min-target)) / 2));
  }

  @media (prefers-reduced-motion: reduce) {
    ui-toast {
      transition-property: opacity;
      transition-duration: var(--_fade);
    }

    /* A leaving toast fades where it is instead of jumping to its exit position first. */
    ui-toast[data-ending-style],
    ui-toast[data-ending-style][data-swipe-direction] {
      translate: var(--toast-swipe-x, 0px) calc(var(--_y) + var(--toast-swipe-y, 0px));
    }

    ui-toast-region {
      transition: none;
    }

    .ring {
      border-color: currentColor;
      animation: pulse var(--_pulse) linear infinite;
    }
  }

  @media (forced-colors: active) {
    ui-toast {
      border-color: CanvasText;
      background: Canvas;
      color: CanvasText;
    }

    .media,
    ui-toast-description,
    ui-toast-close button {
      color: CanvasText;
    }

    ui-toast-action button {
      border-color: ButtonText;
      background: ButtonFace;
      color: ButtonText;
    }

    ui-toast:focus-visible,
    ui-toast-action button:focus-visible,
    ui-toast-close button:focus-visible {
      outline-color: Highlight;
    }
  }
`;
