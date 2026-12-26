import { css, unsafeCSS } from 'lit';
import { durationOf, motionEasing, pressScale } from '../shared/motion.js';

// The two-layer shadow of a Card family. `card` is the default surface shadow (flat in Atlas, Selene and
// Ares, lifted in Helios) and `card-elevated` is the md Elevation role, which lifts the elevated variant in
// every Style. Both read Card Component tokens, so a product can tune either without touching Surface.
const cardShadow = (family: 'card' | 'card-elevated') =>
  unsafeCSS(
    `0 var(--sp-${family}-shadow-offset-y) var(--sp-${family}-shadow-blur) var(--sp-${family}-shadow), ` +
      `0 var(--sp-${family}-shadow-ambient-offset-y) var(--sp-${family}-shadow-ambient-blur) var(--sp-${family}-shadow-ambient)`,
  );

// Surface treatment per variant:
//   default  : the Style surface recipe (background, border, radius and shadow from the surface tokens)
//   outline  : the default surface with a full semantic border and no shadow
//   filled   : the muted surface with a subtle border, which becomes visible in high contrast
//   elevated : the elevated surface, a subtle border and the md shadow
// Padding: `md` is the approved Card padding (--sp-card-padding-x and -y, 16 and 20 in both
// densities). `sm` and `lg` are Card Component tokens over the fixed density space roles. The gap between
// header, content and footer follows Density. Every value below is a Card Component token (radius,
// surface, shadow, padding, gaps, title type, variants, selection, focus, tints and duration). Selection
// is a selection role that follows Primary. All spacing is logical.
//
// Motion: only an interactive card moves. Its hover and pressed tints change over the Card duration, and
// while its title link or button is pressed the whole card settles to the shared press scale on the same
// timing, so a release mid-press glides back (the component marks the press with `data-pressed`). Pressing
// an action or footer control does not press the card.
// Reduced motion keeps the tints and drops the press scale.
export const cardStyles = css`
  :host {
    --_radius: var(--sp-card-radius);
    --_bg: var(--sp-card-background);
    --_border-color: var(--sp-card-border);
    --_border-width: var(--sp-card-border-width);
    --_shadow: ${cardShadow('card')};
    --_foreground: var(--sp-card-foreground);
    --_muted: var(--sp-card-description-foreground);
    --_pad-x: var(--sp-card-padding-x);
    --_pad-y: var(--sp-card-padding-y);
    --_gap: var(--sp-card-gap);
    --_title-gap: var(--sp-card-title-gap);
    --_action-gap: var(--sp-card-action-gap);
    --_media-size: var(--sp-card-media-size);
    --_body-min-size: var(--sp-card-body-min-size);
    --_select-color: var(--sp-card-selected-border);
    --_select-width: var(--sp-card-selected-border-width);
    --_focus-color: var(--sp-card-focus-color);
    --_focus-width: var(--sp-card-focus-width);
    --_focus-offset: var(--sp-card-focus-offset);
    --_hover-tint: color-mix(in srgb, var(--sp-card-foreground) var(--sp-card-hover-tint-opacity), transparent);
    --_press-tint: color-mix(in srgb, var(--sp-card-foreground) var(--sp-card-pressed-tint-opacity), transparent);
    --_duration: ${durationOf('--sp-card-duration')};
    --_ease: ${motionEasing('standard')};
    --_title-size: var(--sp-card-title-size);
    --_title-line-height: var(--sp-card-title-line-height);
    --_title-family: var(--sp-card-title-family);
    --_title-letter-spacing: var(--sp-card-title-letter-spacing);
    --_inner-radius: max(0px, calc(var(--_radius) - var(--_border-width)));

    display: block;
    box-sizing: border-box;
    min-inline-size: 0;
    color: var(--_foreground);
    font-family: var(--sp-type-body-family), system-ui, sans-serif;
  }

  :host([hidden]) {
    display: none;
  }

  :host([variant='outline']) {
    --_bg: var(--sp-card-outline-background);
    --_border-color: var(--sp-card-outline-border);
    --_border-width: var(--sp-card-variant-border-width);
    --_shadow: none;
  }

  :host([variant='filled']) {
    --_bg: var(--sp-card-filled-background);
    --_border-color: var(--sp-card-filled-border);
    --_border-width: var(--sp-card-variant-border-width);
    --_shadow: none;
  }

  :host([variant='elevated']) {
    --_bg: var(--sp-card-elevated-background);
    --_border-color: var(--sp-card-elevated-border);
    --_border-width: var(--sp-card-variant-border-width);
    --_shadow: ${cardShadow('card-elevated')};
  }

  :host([size='sm']) {
    --_pad-x: var(--sp-card-padding-x-sm);
    --_pad-y: var(--sp-card-padding-y-sm);
    --_gap: var(--sp-card-gap-sm);
    --_title-size: var(--sp-card-title-size-sm);
    --_title-line-height: var(--sp-card-title-line-height-sm);
    --_title-family: var(--sp-card-title-family-sm);
    --_title-letter-spacing: var(--sp-card-title-letter-spacing-sm);
  }

  :host([size='lg']) {
    --_pad-x: var(--sp-card-padding-x-lg);
    --_pad-y: var(--sp-card-padding-y-lg);
    --_gap: var(--sp-card-gap-lg);
  }

  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }

  [data-empty] {
    display: none !important;
  }

  .base {
    position: relative;
    min-inline-size: 0;
    border: var(--_border-width) solid var(--_border-color);
    border-radius: var(--_radius);
    background: var(--_bg);
    box-shadow: var(--_shadow);
  }

  /* The clip keeps media inside the rounded corners. The base itself does not clip, so the focus
     ring and the selection ring can paint outside it. */
  .clip {
    display: flex;
    flex-direction: column;
    min-inline-size: 0;
    overflow: clip;
    border-radius: var(--_inner-radius);
  }

  :host([orientation='horizontal']) .clip {
    flex-direction: row;
    flex-wrap: wrap;
  }

  .media {
    flex: none;
    min-inline-size: 0;
  }

  :host([orientation='horizontal']) .media {
    flex: 1 1 var(--_media-size);
  }

  .media ::slotted(*) {
    display: block;
    inline-size: 100%;
    block-size: 100%;
    margin: 0;
    object-fit: cover;
  }

  .body {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: var(--_gap);
    min-inline-size: 0;
    padding-block: var(--_pad-y);
  }

  :host([orientation='horizontal']) .body {
    flex: 2 1 var(--_body-min-size);
  }

  .header,
  .content,
  .footer {
    min-inline-size: 0;
    padding-inline: var(--_pad-x);
  }

  :host([flush-content]) .content {
    padding-inline: 0;
  }

  .header {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: start;
    column-gap: var(--_gap);
  }

  .heading-group {
    display: flex;
    flex-direction: column;
    gap: var(--_title-gap);
    min-inline-size: 0;
  }

  /* The heading wraps the slot. Reset the browser heading look so the Type role sets it. */
  .title {
    margin: 0;
    padding: 0;
    color: var(--_foreground);
    font-family: var(--_title-family), system-ui, sans-serif;
    font-size: var(--_title-size);
    font-weight: var(--sp-card-title-weight);
    line-height: var(--_title-line-height);
    letter-spacing: var(--_title-letter-spacing);
    overflow-wrap: anywhere;
  }

  .description {
    min-inline-size: 0;
    color: var(--_muted);
    font-family: var(--sp-type-body-small-family), system-ui, sans-serif;
    font-size: var(--sp-type-body-small-size);
    font-weight: var(--sp-type-body-small-weight);
    line-height: var(--sp-type-body-small-line-height);
    letter-spacing: var(--sp-type-body-small-letter-spacing);
    overflow-wrap: anywhere;
  }

  .action {
    display: flex;
    align-items: center;
    gap: var(--_action-gap);
    grid-column: 2;
  }

  .content {
    color: var(--_foreground);
    font-family: var(--sp-type-body-family), system-ui, sans-serif;
    font-size: var(--sp-type-body-size);
    font-weight: var(--sp-type-body-weight);
    line-height: var(--sp-type-body-line-height);
    letter-spacing: var(--sp-type-body-letter-spacing);
    overflow-wrap: anywhere;
  }

  .footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--_action-gap);
  }

  /* Selected: a System-colored ring painted over the border, so the card does not change size. */
  :host([selected]) .base::after {
    content: '';
    position: absolute;
    inset: calc(-1 * var(--_border-width));
    border: var(--_select-width) solid var(--_select-color);
    border-radius: var(--_radius);
    pointer-events: none;
  }

  /* Interactive: the slotted title link or button stretches over the card. Its pseudo-element is the
     hit area, hover and pressed tint, and focus ring. The containing block is the card (.base), so
     the target must stay position: static. Anything that must stay clickable sits above it. */
  :host([interactive]) ::slotted(:is(a, button)[slot='title']) {
    position: static;
    margin: 0;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    letter-spacing: inherit;
    text-align: start;
    text-decoration: none;
    cursor: pointer;
    /* Important: the ui-sdk document rule :is(a, summary):focus-visible would otherwise add a second ring. */
    outline: none !important;
    -webkit-tap-highlight-color: transparent;
  }

  :host([interactive]) ::slotted(:is(a, button)[slot='title'])::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: 0;
    border-radius: var(--_inner-radius);
    background: transparent;
    transition: background-color var(--_duration) var(--_ease);
  }

  :host([interactive]) .base {
    transition: scale var(--_duration) var(--_ease);
  }

  :host([interactive]) .base[data-pressed] {
    scale: ${pressScale};
  }

  :host([interactive]) .action,
  :host([interactive]) .footer {
    position: relative;
    z-index: 1;
  }

  :host([interactive]) ::slotted(:is(a, button, input, select, textarea, summary, [tabindex]):not([slot])) {
    position: relative;
    z-index: 1;
  }

  @media (hover: hover) {
    :host([interactive]) ::slotted(:is(a[href], button:not(:disabled))[slot='title']:hover)::after {
      background: var(--_hover-tint);
    }
  }

  :host([interactive]) ::slotted(:is(a[href], button:not(:disabled))[slot='title']:active)::after {
    background: var(--_press-tint);
  }

  :host([interactive]) ::slotted(:is(a, button)[slot='title']:focus-visible)::after {
    outline: var(--_focus-width) solid var(--_focus-color);
    outline-offset: calc(var(--_border-width) + var(--_focus-offset));
  }

  :host([interactive]) ::slotted(button:disabled[slot='title'])::after,
  :host([interactive]) ::slotted([aria-disabled='true'][slot='title'])::after {
    cursor: not-allowed;
  }

  @media (prefers-reduced-motion: reduce) {
    :host([interactive]) ::slotted(:is(a, button)[slot='title'])::after {
      transition: none;
    }

    :host([interactive]) .base[data-pressed] {
      scale: none;
    }
  }

  /* Backgrounds, shadows and tints are replaced in forced-colors mode, so draw the boundary, the
     selection and the focus ring with system colors. */
  @media (forced-colors: active) {
    :host {
      --_select-color: Highlight;
      --_focus-color: Highlight;
    }

    .base {
      border-color: CanvasText;
      box-shadow: none;
    }
  }
`;
