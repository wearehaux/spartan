import { unsafeCSS } from 'lit';

/**
 * Motion values for component styles. Semantic Foundation holds durations as plain milliseconds and each
 * easing curve as four control-point numbers, so a consumer writes them through these helpers instead of
 * repeating the arithmetic.
 *
 * Durations: `instant` (100 ms) for press feedback and hover color, `fast` (150 ms) for small state changes
 * and every exit, `base` (200 ms) for popup and panel enters, `slow` (400 ms) for long travel.
 *
 * Curves: `standard` is the decelerating curve for state changes and exits, `emphasized` is the strong
 * ease-out for elements entering the screen (popups, menus, panels), and `loop` is the symmetric curve for
 * repeating ambient animation and for elements already on screen that move or resize.
 */
export const motionDuration = (role: 'instant' | 'fast' | 'base' | 'slow') =>
  unsafeCSS(`calc(var(--sp-motion-duration-${role}) * 1ms)`);

/** A duration token that holds milliseconds, for example `--sp-spinner-ring-duration`. */
export const durationOf = (name: string) => unsafeCSS(`calc(var(${name}) * 1ms)`);

export const motionEasing = (curve: 'standard' | 'emphasized' | 'loop') =>
  unsafeCSS(
    `cubic-bezier(var(--sp-motion-easing-${curve}-x1), var(--sp-motion-easing-${curve}-y1), ` +
      `var(--sp-motion-easing-${curve}-x2), var(--sp-motion-easing-${curve}-y2))`,
  );

/** The pressed scale for press feedback on buttons and pressable surfaces (0.97). */
export const pressScale = unsafeCSS('var(--sp-motion-press-scale)');
