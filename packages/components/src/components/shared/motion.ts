import { unsafeCSS } from 'lit';

/**
 * Motion values for component styles. Semantic Foundation holds durations as plain milliseconds and each
 * easing curve as four control-point numbers, so a consumer writes them through these helpers instead of
 * repeating the arithmetic. `standard` is the decelerating curve for state changes and `loop` is the
 * symmetric curve for repeating ambient animation.
 */
export const motionDuration = (role: 'fast' | 'base' | 'slow') => unsafeCSS(`calc(var(--sp-motion-duration-${role}) * 1ms)`);

/** A duration token that holds milliseconds, for example `--sp-spinner-ring-duration`. */
export const durationOf = (name: string) => unsafeCSS(`calc(var(${name}) * 1ms)`);

export const motionEasing = (curve: 'standard' | 'loop') =>
  unsafeCSS(
    `cubic-bezier(var(--sp-motion-easing-${curve}-x1), var(--sp-motion-easing-${curve}-y1), ` +
      `var(--sp-motion-easing-${curve}-x2), var(--sp-motion-easing-${curve}-y2))`,
  );
