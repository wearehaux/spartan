import { css } from 'lit';
import { durationOf, motionEasing } from '../shared/motion.js';

const loop = motionEasing('loop');

/*
 * Spinner geometry comes from the Spinner Component tokens, which alias the Density control icon sizes,
 * so Relaxed and Compact density scale it. Color is currentColor, so the spinner follows its container
 * (button label, muted text, status color) in every Style, color scheme, contrast and hue. Cycle times
 * are Spinner Component tokens and the dot and pulse curves use the Motion loop easing. The ring turns
 * at a constant speed, so it keeps the plain linear keyword.
 */
export const spinnerStyles = css`
  :host {
    --_size: var(--sp-spinner-size-md);
    --_stroke: var(--sp-spinner-stroke-width);
    --_rotate-duration: ${durationOf('--sp-spinner-ring-duration')};
    --_dot-duration: ${durationOf('--sp-spinner-dots-duration')};
    --_pulse-duration: ${durationOf('--sp-spinner-reduced-motion-duration')};
    display: inline-flex;
    flex: none;
    vertical-align: middle;
    color: currentColor;
    line-height: 1;
  }

  :host([size='sm']) { --_size: var(--sp-spinner-size-sm); }
  :host([size='lg']) { --_size: var(--sp-spinner-size-lg); }
  :host([hidden]) { display: none; }

  * { box-sizing: border-box; }

  .base {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    block-size: var(--_size);
    min-inline-size: var(--_size);
  }

  .indicator {
    display: block;
    flex: none;
  }

  /* Ring: a faint full track with one solid arc that rotates. */
  .ring {
    inline-size: var(--_size);
    block-size: var(--_size);
    border: var(--_stroke) solid color-mix(in srgb, currentColor 25%, transparent);
    border-block-start-color: currentColor;
    border-radius: var(--sp-radius-pill);
    animation: rotate var(--_rotate-duration) linear infinite;
  }

  /* Dots: three dots in a row that rise and fade in turn, like a typing indicator. */
  .dots {
    display: inline-flex;
    align-items: center;
    gap: calc(var(--_size) / 8);
    block-size: var(--_size);
  }

  .dot {
    inline-size: calc(var(--_size) / 4);
    block-size: calc(var(--_size) / 4);
    border-radius: var(--sp-radius-pill);
    background: currentColor;
    animation: bounce var(--_dot-duration) ${loop} infinite;
  }

  .dot:nth-child(2) { animation-delay: calc(var(--_dot-duration) / -6); }
  .dot:nth-child(3) { animation-delay: calc(var(--_dot-duration) / -3); }

  /* Visually hidden label that stays in the accessibility tree. */
  .label {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
    border: 0;
  }

  @keyframes rotate {
    to { transform: rotate(360deg); }
  }

  @keyframes bounce {
    0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
    30% { transform: translateY(-25%); opacity: 1; }
  }

  @keyframes pulse {
    0%, 100% { opacity: 0.35; }
    50% { opacity: 1; }
  }

  /* Reduced motion: no rotation or movement. A slow opacity pulse keeps the busy signal. */
  @media (prefers-reduced-motion: reduce) {
    .ring {
      animation: pulse var(--_pulse-duration) ${loop} infinite;
    }

    .dot {
      animation: pulse var(--_pulse-duration) ${loop} infinite;
    }

    .dot:nth-child(2) { animation-delay: calc(var(--_pulse-duration) / -6); }
    .dot:nth-child(3) { animation-delay: calc(var(--_pulse-duration) / -3); }
  }

  @media (forced-colors: active) {
    .ring {
      forced-color-adjust: none;
      border-color: GrayText;
      border-block-start-color: CanvasText;
    }

    .dot {
      forced-color-adjust: none;
      background: CanvasText;
    }
  }
`;
