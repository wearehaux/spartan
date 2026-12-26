import { html, nothing, svg, type TemplateResult } from 'lit';
import { unsafeSVG } from 'lit/directives/unsafe-svg.js';
import icons from './icons.json';
export { html, svg };
/** Icon from Lucide (the docs site's set), drawn with the 1.5 stroke Spartan uses. */
export const icon = (name: string, slot?: string) => html`<svg class="ic" slot=${slot ?? nothing} viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${unsafeSVG((icons as Record<string, string>)[name] ?? '')}</svg>`;

type Target = () => { x: number; y: number };
export interface Step { t: number; move?: Target; dur?: number; click?: boolean; run?: () => void; swap?: () => void }
export interface Shot { viewport: [number, number]; dpr: number; duration: number; cursor?: { x: number; y: number; scale?: number }; render: () => TemplateResult; ready?: () => void | Promise<void>; steps: Step[]; theme?: Record<string, string> }

const deep = (root: ParentNode, sel: string): Element | null => {
  const hit = root.querySelector(sel); if (hit) return hit;
  for (const el of root.querySelectorAll('*')) if (el.shadowRoot) { const r = deep(el.shadowRoot, sel); if (r) return r; }
  return null;
};
/** Resolves `host >>> inner` across shadow roots to the centre of the element, plus an offset. */
export const at = (path: string, dx = 0, dy = 0): Target => () => {
  let root: ParentNode = document, el: Element | null = null;
  for (const part of path.split('>>>')) { el = deep(root, part.trim()); if (!el) throw new Error(`No match for ${path}`); root = el.shadowRoot ?? el; }
  const r = el!.getBoundingClientRect(); return { x: r.x + r.width / 2 + dx, y: r.y + r.height / 2 + dy };
};
export const $ = <T extends HTMLElement = any>(s: string) => document.querySelector(s) as T;

const inOut = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);
let shot: Shot, pos = { x: 0, y: 0 }, done = new Set<Step>(), move: any = null, press = -1;
export function start(s: Shot) { shot = s; pos = { x: s.cursor?.x ?? -60, y: s.cursor?.y ?? -60 }; paint(0); }
function paint(T: number) {
  const c = $('#cursor'); const k = (shot.cursor?.scale ?? 1) * (press >= 0 && T - press < 0.12 ? 0.9 : 1);
  c.style.display = shot.cursor ? '' : 'none'; c.style.transform = `translate(${pos.x - 3}px, ${pos.y - 2}px) scale(${k})`;
}
/** Runs everything due at T. Returns the pointer state for the recorder to replay as real input. */
export function frame(T: number) {
  let click = false, swap = false;
  for (const s of shot.steps) {
    if (done.has(s) || s.t > T + 1e-6) continue;
    done.add(s);
    if (s.move) move = { from: { ...pos }, to: s.move(), t: s.t, d: s.dur ?? 0.55 };
    if (s.click) { click = true; press = T; }
    if (s.run) s.run();
    if (s.swap) swap = true;
  }
  if (move) {
    const p = Math.min(1, (T - move.t) / move.d), e = inOut(p), dx = move.to.x - move.from.x, dy = move.to.y - move.from.y;
    const arc = Math.sin(Math.PI * e) * Math.min(26, Math.hypot(dx, dy) * 0.07), len = Math.hypot(dx, dy) || 1;
    pos = { x: move.from.x + dx * e + (dy / len) * arc, y: move.from.y + dy * e - (dx / len) * arc };
    if (p >= 1) move = null;
  }
  paint(T); return { x: pos.x, y: pos.y, click, swap };
}
export function applySwap(T: number) { for (const s of shot.steps) if (s.swap && Math.abs(s.t - T) < 0.02 && !(s as any)._s) { (s as any)._s = 1; s.swap(); } }

const clock = new Map<Animation, number>();
const all = (root: Document | ShadowRoot, out: Set<Animation>) => { for (const a of root.getAnimations()) out.add(a); for (const el of root.querySelectorAll('*')) if (el.shadowRoot) all(el.shadowRoot, out); return out; };
/** Drives every CSS and Web Animation by hand, so a frame never depends on how long the last one took. */
export function tick(dt: number) {
  for (const a of all(document, new Set())) {
    if (a.playState === 'finished' || a.playState === 'idle') continue;
    if (!clock.has(a)) { clock.set(a, 0); a.pause(); } 
    const now = clock.get(a)! + dt, end = Number(a.effect?.getComputedTiming().endTime ?? 0); clock.set(a, now);
    if (now >= end) { a.finish(); clock.delete(a); } else a.currentTime = now;
  }
}
