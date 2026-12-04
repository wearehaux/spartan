import type { DemoStep } from '@/lib/preview-demo';

/**
 * Plays a preview demo on the live components, after designme.dev's stories: a drawn pointer glides to each target
 * (420 ms on a strong ease-out), presses it (the arrow shrinks and a ring spreads under it) and the component gets the
 * real pointer events and click a person would cause. Steps run on half-second beats.
 *
 * The pointer is a manual popover, so it shows above menus and dialogs, which open in the top layer too. It is raised
 * again before each move, since a popup opened by the last step sits above it.
 *
 * The visitor takes over with their first real press or key in the preview: the demo stops where it is and the
 * components stay theirs. With reduced motion the pointer jumps instead of gliding.
 */
export const BEAT = 500;
const GLIDE = 420;
const PRESS = 160;

export class StopDemo extends Error {}
/** A step that cannot run: its target is missing or never appeared. The preview reports it on the stage. */
class BrokenStep extends StopDemo {}

/**
 * Finds a target: a CSS selector where ` >>> ` steps into the shadow root of the element matched so far. Every
 * selector is matched inside its scope only (`:scope`), so `div:nth-of-type(2) sp-dialog` cannot match through an
 * ancestor of the preview.
 */
export function resolve(root: Element, target: string): Element | null {
  let scope: Element | ShadowRoot | null = root;
  let found: Element | null = null;
  for (const part of target.split(/\s*>>>\s*/)) {
    if (!scope) return null;
    found = scope instanceof ShadowRoot ? scope.querySelector(part) : scope.querySelector(`:scope ${part}`);
    scope = found?.shadowRoot ?? found;
  }
  return found;
}

/** The element that really has focus, through shadow roots. */
const deepActive = () => {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el;
};

const visible = (el: Element) => {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
};

/** Inner controls a pointer can press, looked for in an element's shadow root so the press reaches the real control. */
const PRESSABLE = 'button:not([type=submit]):not([type=reset]), [role=switch], [role=checkbox], [role=radio], [role=tab], input[type=checkbox], input[type=radio]';
const MAX_AUTO = 5;

/**
 * A demo for an example that has none of its own: the pointer visits the components in the example one after another,
 * pressing the ones that are safe to press (not links, not form submits, not disabled) and resting on the rest. Built from
 * the live stage when Animate is pressed, so every preview has an Animate button.
 */
export function autoDemo(stage: HTMLElement): DemoStep[] {
  stage.querySelectorAll('[data-demo-auto]').forEach(e => e.removeAttribute('data-demo-auto'));
  const canvas = stage.querySelector('.sp-preview-canvas') ?? stage;
  // The outermost components: sp-* elements not inside another one, or the canvas's own children when there are none.
  const inside = (el: Element) => {
    for (let a = el.parentElement; a && a !== canvas; a = a.parentElement) if (a.localName.startsWith('sp-')) return true;
    return false;
  };
  let units = [...canvas.querySelectorAll('*')].filter(e => e.localName.startsWith('sp-') && !inside(e));
  if (!units.length) units = [...canvas.children];
  units = units.filter(visible).slice(0, MAX_AUTO);
  const steps: DemoStep[] = [];
  units.forEach((el, i) => {
    const tag = String(i + 1);
    el.setAttribute('data-demo-auto', tag);
    const base = `[data-demo-auto="${tag}"]`;
    const pressable = el.shadowRoot?.querySelector(PRESSABLE);
    const off = el.hasAttribute('disabled') || el.hasAttribute('loading') || el.hasAttribute('href') || el.getAttribute('aria-disabled') === 'true';
    steps.push(pressable && !off ? { op: 'tap', target: `${base} >>> ${PRESSABLE}` } : { op: 'point', target: base });
    steps.push({ op: 'beat', n: 1 });
  });
  if (steps.length) steps.push({ op: 'away' });
  return steps;
}

export type DemoRun = { stop: () => void; done: Promise<void> };

export function playDemo(stage: HTMLElement, steps: DemoStep[], opts: { reduce: boolean; onEnd?: (finished: boolean, problem?: string) => void }): DemoRun {
  let stopped = false;
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const sleep = (ms: number) =>
    new Promise<void>((res, rej) => {
      if (stopped) return rej(new StopDemo());
      const t = setTimeout(() => {
        timers.delete(t);
        if (stopped) rej(new StopDemo());
        else res();
      }, ms);
      timers.add(t);
    });

  // The pointer: an arrow with a ring for the press, in the top layer.
  const hand = document.createElement('div');
  hand.className = 'sp-preview-hand';
  hand.setAttribute('popover', 'manual');
  hand.setAttribute('aria-hidden', 'true');
  hand.innerHTML = '<svg viewBox="0 0 18 18"><path d="M3 2l11.5 6.1-5 1.5-2.4 5z"/></svg>';
  if (opts.reduce) hand.dataset.reduce = '';
  document.body.append(hand);
  let at: { x: number; y: number } | null = null;
  let hovered: Element | null = null;

  const place = (x: number, y: number, glide: boolean) => {
    if (!glide) hand.style.transition = 'none';
    hand.style.transform = `translate(${x}px, ${y}px)`;
    if (!glide) {
      void hand.offsetWidth;
      hand.style.transition = '';
    }
  };
  // Showing it again puts it above anything opened since; the jump back to where it was is not animated.
  const raise = () => {
    if (hand.matches(':popover-open')) hand.hidePopover();
    hand.showPopover();
    if (at) place(at.x, at.y, false);
  };

  const fire = (el: Element, type: string, x: number, y: number) => {
    const init = { bubbles: true, composed: true, cancelable: true, clientX: x, clientY: y, button: 0, buttons: type.endsWith('down') ? 1 : 0, view: window };
    const event = type.startsWith('pointer') ? new PointerEvent(type, { ...init, pointerId: 1, pointerType: 'mouse', isPrimary: true }) : new MouseEvent(type, init);
    el.dispatchEvent(event);
  };

  const unhover = () => {
    if (!hovered) return;
    const r = hovered.getBoundingClientRect();
    for (const type of ['pointerout', 'pointerleave', 'mouseout', 'mouseleave']) fire(hovered, type, r.right + 40, r.bottom + 40);
    hovered = null;
  };

  const need = async (target: string) => {
    const el = resolve(stage, target);
    if (!el) {
      console.warn(`[preview demo] no element for "${target}"`);
      throw new BrokenStep(`no element for "${target}"`);
    }
    return el;
  };

  /** Glides to the element; with hover, the element gets the events a pointer arriving over it causes. */
  const point = async (el: Element, hover: boolean) => {
    raise();
    const r = el.getBoundingClientRect();
    const vx = r.left + Math.min(r.width * 0.62, Math.max(r.width - 10, r.width / 2));
    const vy = r.top + r.height * 0.58;
    const x = vx + scrollX;
    const y = vy + scrollY;
    if (!hand.classList.contains('on')) {
      // The first move comes in from just below and to the side, the way a hand reaches for the screen.
      place(x + 26, y + 30, false);
      void hand.offsetWidth;
      hand.classList.add('on');
    }
    place(x, y, !opts.reduce);
    at = { x, y };
    await sleep(opts.reduce ? 0 : GLIDE);
    if (hover && hovered !== el) {
      unhover();
      for (const type of ['pointerover', 'pointerenter', 'mouseover', 'mouseenter', 'pointermove', 'mousemove']) fire(el, type, vx, vy);
      hovered = el;
    }
    return { vx, vy };
  };

  // A press or key that a person makes in the preview, or anywhere the preview's popups are, ends the demo.
  const takeOver = (e: Event) => {
    if (!e.isTrusted) return;
    const inside = e.composedPath().some(n => n === stage);
    const focused = e.type === 'keydown' && stage.contains(document.activeElement);
    if (inside || focused) stop(false);
  };
  addEventListener('pointerdown', takeOver, true);
  addEventListener('keydown', takeOver, true);

  const keepScroll = <T,>(fn: () => T) => {
    const x = scrollX;
    const y = scrollY;
    try {
      return fn();
    } finally {
      if (scrollX !== x || scrollY !== y) scrollTo(x, y);
    }
  };

  async function run(step: DemoStep) {
    switch (step.op) {
      case 'beat':
        return sleep(step.n * BEAT);
      case 'away':
        unhover();
        hand.classList.remove('on', 'down');
        return sleep(opts.reduce ? 0 : 160);
      case 'until': {
        for (let t = 0; t < 3000; t += 100) {
          const el = resolve(stage, step.target);
          if (el && visible(el)) return;
          await sleep(100);
        }
        console.warn(`[preview demo] "${step.target}" did not appear`);
        throw new BrokenStep(`"${step.target}" did not appear`);
      }
      case 'point':
        await point(await need(step.target), true);
        return;
      case 'tap':
      case 'click': {
        const el = await need(step.target);
        const { vx, vy } = await point(el, true);
        hand.classList.remove('down');
        void hand.offsetWidth;
        hand.classList.add('down');
        if (step.op === 'tap') {
          fire(el, 'pointerdown', vx, vy);
          fire(el, 'mousedown', vx, vy);
        }
        await sleep(opts.reduce ? 0 : PRESS);
        keepScroll(() => {
          if (step.op === 'tap') {
            fire(el, 'pointerup', vx, vy);
            fire(el, 'mouseup', vx, vy);
          }
          (el as HTMLElement).click();
        });
        const t = setTimeout(() => hand.classList.remove('down'), 340);
        timers.add(t);
        return;
      }
      case 'focus': {
        const el = await need(step.target);
        keepScroll(() => (el as HTMLElement).focus({ preventScroll: true }));
        return;
      }
      case 'type': {
        const el = (await need(step.target)) as HTMLInputElement;
        await point(el, false);
        keepScroll(() => el.focus({ preventScroll: true }));
        const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')?.set;
        for (const ch of step.text) {
          await sleep(opts.reduce ? 0 : 70);
          const next = el.value + ch;
          if (setter) setter.call(el, next);
          else el.value = next;
          el.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, data: ch, inputType: 'insertText' }));
        }
        el.dispatchEvent(new Event('change', { bubbles: true }));
        return;
      }
      case 'key': {
        const el = step.target ? await need(step.target) : deepActive();
        if (!el) return;
        for (const type of ['keydown', 'keyup']) el.dispatchEvent(new KeyboardEvent(type, { key: step.key, code: step.key, bubbles: true, composed: true, cancelable: true }));
        return;
      }
      case 'set': {
        const el = await need(step.target);
        (el as unknown as Record<string, unknown>)[step.prop] = step.value;
        return;
      }
      case 'call': {
        const el = await need(step.target);
        // A dotted path calls a method of a property, such as toaster.success() on sp-toaster.
        const path = step.method.split('.');
        const name = path.pop()!;
        const self = path.reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], el) as Record<string, unknown> | undefined;
        const fn = self?.[name];
        if (typeof fn === 'function') await (fn as (...a: unknown[]) => unknown).apply(self, step.args);
        else {
          console.warn(`[preview demo] ${step.target} has no method ${step.method}`);
          throw new BrokenStep(`${step.target} has no method ${step.method}`);
        }
        return;
      }
    }
  }

  let settle!: () => void;
  const done = new Promise<void>(res => (settle = res));
  let ended = false;
  function stop(finished: boolean, problem?: string) {
    if (ended) return;
    ended = true;
    stopped = true;
    timers.forEach(clearTimeout);
    removeEventListener('pointerdown', takeOver, true);
    removeEventListener('keydown', takeOver, true);
    hovered = null;
    hand.classList.remove('on', 'down');
    setTimeout(() => hand.remove(), 200);
    opts.onEnd?.(finished, problem);
    settle();
  }

  (async () => {
    try {
      for (const step of steps) await run(step);
      unhover();
      hand.classList.remove('on', 'down');
      await sleep(200);
      stop(true);
    } catch (e) {
      if (!(e instanceof StopDemo)) console.error(e);
      stop(false, e instanceof BrokenStep ? e.message : e instanceof StopDemo ? undefined : String(e));
    }
  })();

  return { stop: () => stop(false), done };
}
