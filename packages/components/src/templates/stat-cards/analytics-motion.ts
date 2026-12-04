/**
 * Motion helpers shared by the analytics templates (stat cards, chart card, usage limit). Number rolls and
 * sparkline morphs interpolate in script, because a number and an SVG path cannot be CSS transitions that a
 * new target interrupts smoothly. Durations and curves still come from the motion tokens, read once per run
 * from the host's computed style, so a Style or a test that changes them is honored.
 */

export type MotionRole = 'instant' | 'fast' | 'base' | 'slow';
export type MotionCurve = 'standard' | 'emphasized' | 'loop';

export const prefersReducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

const read = (el: Element, name: string, fallback: number) => {
  const n = Number.parseFloat(getComputedStyle(el).getPropertyValue(name));
  return Number.isFinite(n) ? n : fallback;
};

/** The duration token in milliseconds, for example `slow` is 400. */
export const durationMs = (el: Element, role: MotionRole) =>
  read(el, `--sp-motion-duration-${role}`, { instant: 100, fast: 150, base: 200, slow: 400 }[role]);

/** A cubic bezier easing function from the curve token's four control points. */
export function easing(el: Element, curve: MotionCurve): (t: number) => number {
  const [x1, y1, x2, y2] = (['x1', 'y1', 'x2', 'y2'] as const).map((k, i) => read(el, `--sp-motion-easing-${curve}-${k}`, [0.2, 0, 0, 1][i]));
  const at = (a: number, b: number, t: number) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    // Bisection on the x curve: monotonic between 0 and 1, so 20 steps settle well under a pixel.
    let lo = 0, hi = 1, t = x;
    for (let i = 0; i < 20; i++) { t = (lo + hi) / 2; if (at(x1, x2, t) < x) lo = t; else hi = t; }
    return at(y1, y2, t);
  };
}

/**
 * Runs `frame(progress)` from 0 to 1 over `ms`, eased. Returns a cancel function. A zero duration, or a page
 * without requestAnimationFrame, calls `frame(1)` at once so keyboard and reduced-motion changes are instant.
 */
export function tween(ms: number, ease: (t: number) => number, frame: (p: number) => void, delay = 0): () => void {
  if (ms <= 0 || typeof requestAnimationFrame !== 'function') { frame(1); return () => {}; }
  let id = 0, start = 0, done = false;
  const step = (now: number) => {
    if (!start) start = now + delay;
    const t = Math.min(1, Math.max(0, (now - start) / ms));
    frame(ease(t));
    if (t < 1) id = requestAnimationFrame(step); else done = true;
  };
  id = requestAnimationFrame(step);
  return () => { if (!done) cancelAnimationFrame(id); done = true; };
}

export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

/** Resamples a series to `n` evenly spaced points with linear interpolation, so two series can morph. */
export function resample(values: readonly number[], n: number): number[] {
  if (!values.length) return Array.from({ length: n }, () => 0);
  if (values.length === 1) return Array.from({ length: n }, () => values[0]);
  return Array.from({ length: n }, (_, i) => {
    const x = (i / (n - 1)) * (values.length - 1);
    const lo = Math.floor(x), hi = Math.min(values.length - 1, lo + 1);
    return lerp(values[lo], values[hi], x - lo);
  });
}

/** Parses a JSON attribute into a value, or `fallback` when the text is missing or not valid JSON. */
export const jsonConverter = <T>(fallback: () => T) => ({
  fromAttribute: (text: string | null): T => {
    if (!text) return fallback();
    try { return JSON.parse(text) as T; } catch { return fallback(); }
  },
});
