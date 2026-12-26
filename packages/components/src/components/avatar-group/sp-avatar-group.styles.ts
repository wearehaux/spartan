import { css } from 'lit';
import { motionDuration, motionEasing, pressScale } from '../shared/motion.js';

// Avatar group. The group is a layout component: it overlaps avatars, draws a ring around each one in
// the surface color so overlaps read cleanly, and keeps the shared minimum target (44px) hit area on the
// optional overflow button. Avatar sizes are the Avatar Component tokens (read directly, so the group can
// never drift from the avatars it holds); ring, overlap, radius, focus and overflow type are Avatar Group
// Component tokens. The group follows sm, md, lg and xl. The overlap is a
// ratio of the avatar size (tight, default, loose), which keeps the proportion constant across sizes.
// The ring uses the Emphasis border width, so high contrast thickens it. Square avatars keep the Style
// field radius (clamped to a quarter of the size, as sp-avatar does), so Atlas, Selene and Ares follow and
// round avatars stay round in every Style. Layout uses logical properties, so `dir="rtl"` mirrors the
// stack and the overflow avatar.
//
// Slotted avatars are styled with ::slotted, which loses to document styles for the same property. Set the
// ring color on a surface that is not the page surface with `--avatar-group-ring-color`.
//
// Motion: the overflow button fills on hover over the Motion instant duration (fine pointers only) and
// presses down to the shared press scale over the fast duration, both on the standard curve. Reduced motion
// keeps the fill change and drops the press scale.
export const avatarGroupStyles = css`
  :host {
    --_avatar-size: var(--sp-avatar-size-40);
    --_overflow-font: var(--sp-avatar-group-overflow-font-size-40);
    --_overflow-line: var(--sp-avatar-group-overflow-line-height-40);
    --_overlap-ratio: var(--sp-avatar-group-overlap-ratio-default);
    --_overlap: calc(var(--_avatar-size) * var(--_overlap-ratio));
    --_ring-width: var(--sp-avatar-group-ring-width);
    --_ring-color: var(--avatar-group-ring-color, var(--sp-avatar-group-ring-color));
    --_radius: var(--sp-avatar-group-radius);
    --_field-radius: var(--sp-avatar-group-square-radius);
    --_square-radius: min(var(--_field-radius), calc(var(--_avatar-size) / 4));
    --_target: var(--sp-size-min-target);
    --_focus-color: var(--sp-avatar-group-focus-color);
    --_focus-width: var(--sp-avatar-group-focus-width);
    --_focus-offset: var(--sp-avatar-group-focus-offset);
    --_hover: var(--sp-avatar-group-overflow-hover-background);

    display: inline-flex;
    max-inline-size: 100%;
    min-inline-size: 0;
    vertical-align: middle;
    /* Per-avatar z-index values stay inside the group and never compete with page layers. */
    isolation: isolate;
    color: var(--sp-avatar-group-foreground);
    font-family: var(--sp-font-family-body), sans-serif;
  }

  :host([size='sm']) {
    --_avatar-size: var(--sp-avatar-size-32);
    --_overflow-font: var(--sp-avatar-group-overflow-font-size-32);
    --_overflow-line: var(--sp-avatar-group-overflow-line-height-32);
  }

  :host([size='lg']) {
    --_avatar-size: var(--sp-avatar-size-48);
    --_overflow-font: var(--sp-avatar-group-overflow-font-size-48);
    --_overflow-line: var(--sp-avatar-group-overflow-line-height-48);
  }

  :host([size='xl']) {
    --_avatar-size: var(--sp-avatar-size-64);
    --_overflow-font: var(--sp-avatar-group-overflow-font-size-64);
    --_overflow-line: var(--sp-avatar-group-overflow-line-height-64);
  }

  :host([spacing='tight']) {
    --_overlap-ratio: var(--sp-avatar-group-overlap-ratio-tight);
  }

  :host([spacing='loose']) {
    --_overlap-ratio: var(--sp-avatar-group-overlap-ratio-loose);
  }

  :host([hidden]) {
    display: none;
  }

  * {
    box-sizing: border-box;
  }

  /* Every item pulls itself back by the overlap, and the leading padding gives that room back, so the
     first avatar sits flush with the group edge in both directions. */
  .group {
    display: inline-flex;
    align-items: center;
    min-inline-size: 0;
    padding-inline-start: var(--_overlap);
  }

  .stack {
    display: inline-flex;
    align-items: center;
    min-inline-size: 0;
  }

  slot {
    display: contents;
  }

  /* An author display value on a child (a wrapper link, say) must not defeat "hidden", which is how the
     extras beyond max are removed. Important declarations from this inner tree beat document styles. */
  slot:not([name])::slotted([hidden]) {
    display: none !important;
  }

  .item,
  slot:not([name])::slotted(*) {
    margin-inline-start: calc(-1 * var(--_overlap));
    z-index: var(--_ag-z, auto);
  }

  /* The ring, on every slotted child so a wrapped avatar gets one too. Round avatars use the pill radius;
     square avatars use the same clamp as sp-avatar. The avatar's own custom property carries its real
     size, and falls back to the group size. A wrapper around a square avatar sets its own radius. */
  .avatar,
  slot::slotted(*) {
    border-radius: var(--_radius);
    box-shadow: 0 0 0 var(--_ring-width) var(--_ring-color);
  }

  .avatar[shape='square'],
  slot::slotted(sp-avatar[shape='square']) {
    border-radius: min(var(--_field-radius), calc(var(--_size, var(--_avatar-size)) / 4));
  }

  .overflow {
    position: relative;
    display: inline-flex;
    margin-inline-start: calc(-1 * var(--_overlap));
    z-index: var(--_ag-z, auto);
  }

  .overflow-text {
    font-size: var(--_overflow-font);
    line-height: var(--_overflow-line);
    font-weight: var(--sp-font-weight-emphasis);
    letter-spacing: var(--sp-type-caption-letter-spacing);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .overflow-button {
    position: relative;
    display: inline-flex;
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: var(--_radius);
    background: none;
    color: inherit;
    font: inherit;
    cursor: pointer;
    appearance: none;
    transition: scale ${motionDuration('fast')} ${motionEasing('standard')};
    -webkit-tap-highlight-color: transparent;
  }

  .overflow-button[data-shape='square'] {
    border-radius: var(--_square-radius);
  }

  /* Hit area: grows to the 44px target when the avatar is smaller, and adds nothing when it is larger. */
  .overflow-button::after {
    content: '';
    position: absolute;
    inset: min(0px, calc((var(--_avatar-size) - var(--_target)) / 2));
  }

  .overflow-button .avatar::part(frame) {
    transition: background-color ${motionDuration('instant')} ${motionEasing('standard')};
  }

  @media (hover: hover) and (pointer: fine) {
    .overflow-button:hover .avatar::part(frame) {
      background: var(--_hover);
    }
  }

  .overflow-button:active {
    scale: ${pressScale};
  }

  @media (prefers-reduced-motion: reduce) {
    .overflow-button:active {
      scale: none;
    }
  }

  .overflow-button:focus-visible {
    outline: var(--_focus-width) solid var(--_focus-color);
    outline-offset: var(--_focus-offset);
  }

  /* Visually hidden text that assistive technology still reads. */
  .sr {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    margin: -1px;
    padding: 0;
    border: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  @media (forced-colors: active) {
    /* box-shadow is dropped in forced colors, so the ring becomes an outline in the Canvas color. */
    .avatar,
    slot::slotted(*) {
      box-shadow: none;
      outline: var(--_ring-width) solid Canvas;
    }

    .overflow-button:hover .avatar::part(frame) {
      border-color: Highlight;
      background: Canvas;
    }

    .overflow-button:focus-visible {
      outline-color: Highlight;
    }
  }
`;
