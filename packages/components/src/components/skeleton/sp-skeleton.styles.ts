import { css } from 'lit';
import { durationOf, motionEasing } from '../shared/motion.js';

// The fill is the subtle border role, so it stays visible on every surface, in dark mode, and in
// High contrast (where the role strengthens). The shimmer is a translucent sweep of the default
// surface color: it lightens the fill in Light and darkens it in Dark. Fill, shimmer, cycle time,
// text height, gap and the last-line ratio are Component tokens; the sweep eases with the Motion loop curve.
export const skeletonStyles = css`
  :host {
    --_fill: var(--sp-skeleton-fill);
    --_shine: var(--sp-skeleton-shine);
    --_duration: ${durationOf('--sp-skeleton-duration')};
    --_last-line: var(--sp-skeleton-last-line-width);
    --_gap: var(--sp-skeleton-gap);

    /* Variant defaults. width and height props win, then the custom property hooks. */
    --_default-width: 100%;
    --_default-height: var(--sp-density-space-16);
    --_radius: var(--sp-surface-radius);

    display: block;
  }

  :host([hidden]) {
    display: none;
  }

  :host([variant='text']) {
    --_default-height: var(--sp-skeleton-text-height);
    --_radius: var(--sp-radius-control);
  }

  :host([variant='circle']) {
    --_default-width: var(--sp-avatar-size-40);
    --_radius: var(--sp-radius-pill);
  }

  .base {
    position: relative;
    --_width: var(--_w, var(--skeleton-width, var(--_default-width)));
    --_height: var(--_h, var(--skeleton-height, var(--_default-height)));
  }

  .shapes {
    display: flex;
    flex-direction: column;
    gap: var(--_gap);
    inline-size: var(--_width);
    max-inline-size: 100%;
  }

  .shape {
    display: block;
    flex: none;
    inline-size: 100%;
    block-size: var(--_height);
    border-radius: var(--_radius);
    background-color: var(--_fill);
    background-image: linear-gradient(90deg, transparent 0, var(--_shine) 50%, transparent 100%);
    background-repeat: no-repeat;
    background-size: 200% 100%;
    animation: shimmer var(--_duration) ${motionEasing('loop')} infinite;
  }

  /* A single circle is square: size it by whichever of width or height is given. */
  :host([variant='circle']) .base {
    --_size: var(--_w, var(--skeleton-width, var(--_h, var(--skeleton-height, var(--_default-width)))));
  }

  :host([variant='circle']) .shapes {
    inline-size: var(--_size);
  }

  :host([variant='circle']) .shape {
    block-size: auto;
    aspect-ratio: 1;
  }

  /* The last line of a multi-line text block is shorter, as a paragraph ends short. */
  :host([variant='text']) .shape:last-child:not(:first-child) {
    inline-size: var(--_last-line);
  }

  /* The sweep starts on the leading side: left to right in LTR, right to left in RTL. */
  :host(:dir(rtl)) .shape {
    animation-direction: reverse;
  }

  .label {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    border: 0;
    white-space: nowrap;
    clip-path: inset(50%);
  }

  @keyframes shimmer {
    from {
      background-position: 100% 0;
    }
    to {
      background-position: 0 0;
    }
  }

  /* Reduced motion keeps the placeholder visible as a static fill. */
  @media (prefers-reduced-motion: reduce) {
    .shape {
      animation: none;
      background-image: none;
    }
  }

  @media (forced-colors: active) {
    .shape {
      forced-color-adjust: none;
      background-color: GrayText;
      background-image: none;
      animation: none;
    }
  }
`;
