import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import './define.js';
import { createToaster, toast, TOAST_ACTION_MIN_DURATION } from './define.js';
import type { SpToaster, ToasterPlacement, ToastTone, Toaster } from './define.js';

type Args = {
  tone: ToastTone;
  placement: ToasterPlacement;
  limit: number;
  expanded: boolean;
  hotkey: string;
  closeButton: boolean;
  persistent: boolean;
  withAction: boolean;
  title: string;
  description: string;
  onDismiss: (event: Event) => void;
};

const tones: ToastTone[] = ['neutral', 'info', 'success', 'warning', 'danger', 'loading'];
const placements: ToasterPlacement[] = ['top-start', 'top-center', 'top-end', 'bottom-start', 'bottom-center', 'bottom-end'];
const label = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const row = 'display:flex;gap:12px;flex-wrap:wrap;align-items:center';
const button = 'font:inherit;padding:8px 12px;cursor:pointer';

const meta: Meta<Args> = {
  title: 'Components/Toast',
  component: 'sp-toaster',
  args: { tone: 'success', placement: 'bottom-end', limit: 3, expanded: false, hotkey: 'F6', closeButton: false, persistent: false, withAction: false, title: 'Changes saved', description: 'Your settings were updated.', onDismiss: fn() },
  argTypes: {
    tone: { control: 'select', options: tones },
    placement: { control: 'select', options: placements },
    limit: { control: { type: 'number', min: 1, max: 8 }, description: 'How many toasts show at once; the rest wait.' },
    expanded: { control: 'boolean', description: 'Keeps the stack stacked out. Otherwise it expands on hover or focus.' },
    hotkey: { control: 'text', description: 'Key that moves focus to the newest toast and back. `none` turns it off.' },
    closeButton: { control: 'boolean', description: 'Shows a close button on every dismissible toast.' },
    persistent: { control: 'boolean', description: '`duration: Infinity`. The toast stays until dismissed and shows a close button.' },
    withAction: { control: 'boolean', description: 'Adds an Undo action. A toast with an action stays at least 10 seconds.' },
    onDismiss: { table: { disable: true } },
  },
  render: a => html`
    <sp-toaster placement=${a.placement} limit=${a.limit} ?expanded=${a.expanded} hotkey=${a.hotkey} ?close-button=${a.closeButton} @sp-toast-dismiss=${a.onDismiss}></sp-toaster>
    <div style=${row}>
      <button id="show" type="button" style=${button} @click=${() =>
        toast(a.title ? { title: a.title, description: a.description || undefined, tone: a.tone, duration: a.persistent ? Infinity : undefined, action: a.withAction ? { label: 'Undo' } : undefined } : { description: a.description, tone: a.tone })}>Show toast</button>
      <button type="button" style=${button} @click=${() => toast.dismiss()}>Dismiss all</button>
    </div>
  `,
  parameters: {
    layout: 'padded',
    docs: {
      story: { inline: false, iframeHeight: 420 },
      description: {
        component:
          'A stack of transient messages on ui-sdk Toast. Place one `<sp-toaster>` near the root of the page and call `toast()` from anywhere; a toast is data (`title`, `description`, `tone`, `action`), so no per-toast markup is needed. Tones: `neutral` (no icon), `info`, `success`, `warning`, `danger` (announced assertively) and `loading` (stays until updated). `toast.promise()` turns a loading toast into a result. The newest toast is in front and older ones peek behind it; the stack expands on hover or focus. Timers pause while the pointer or focus is in the stack, the window loses focus, or the page is hidden. Swipe toward the edge to dismiss, Escape dismisses the focused toast, and the hotkey (F6) moves focus to the stack and back. A toast with an action stays at least 10 seconds; `duration: Infinity` keeps one until dismissed and shows a close button. `sp-toast-dismiss` is cancelable. The whole ui-sdk tree renders in the element\'s shadow root, so no `<ui-overlay-host>` is needed. Surface, border and shadow follow Style; spacing, type and icon size follow Density; colors follow scheme, contrast and hue; placement and layout follow `dir`.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<Args>;

const toasterOf = (root: Element, selector = 'sp-toaster') => root.querySelector<SpToaster>(selector)!;
const regionOf = (host: SpToaster) => host.shadowRoot!.querySelector<HTMLElement>('ui-toast-region')!;
const toastsOf = (host: SpToaster) => [...host.shadowRoot!.querySelectorAll<HTMLElement>('ui-toast')];
// "Shown" is about what a person sees: laid out, painted, opaque and inside the viewport.
const shown = (el: Element) => {
  const rect = el.getBoundingClientRect();
  const style = getComputedStyle(el);
  return rect.width > 0 && rect.height > 0 && style.visibility === 'visible' && style.display !== 'none' && Number(style.opacity) > 0.9 && rect.right > 0 && rect.left < innerWidth && rect.bottom > 0 && rect.top < innerHeight;
};
const ready = async (host: SpToaster) => {
  await host.updateComplete;
  await waitFor(() => expect(regionOf(host)?.getAttribute('data-slot')).toBe('toast-region'));
};
const count = (host: SpToaster) => toastsOf(host).filter(el => !el.hasAttribute('data-ending-style')).length;
const settled = async (host: SpToaster, n: number) => {
  await waitFor(() => expect(toastsOf(host).length).toBe(n), { timeout: 3000 });
  await waitFor(() => expect(toastsOf(host).every(el => !el.hasAttribute('data-starting-style'))).toBe(true));
  await sleep(450);
};
const part = (el: Element, selector: string) => el.querySelector<HTMLElement>(selector)!;
const titleOf = (el: Element) => part(el, 'ui-toast-title').textContent;
const iconOf = (el: Element, name: string) => part(el, `[data-icon="${name}"]`);
// A real touch-style drag, dispatched on the toast: down, a run of moves, then up.
async function drag(el: HTMLElement, dx: number, dy: number) {
  const rect = el.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const fire = (type: string, px: number, py: number, target: EventTarget) =>
    target.dispatchEvent(new PointerEvent(type, { bubbles: true, composed: true, clientX: px, clientY: py, pointerId: 7, pointerType: 'touch', isPrimary: true, button: 0, buttons: type === 'pointerup' ? 0 : 1 }));
  fire('pointerdown', x, y, el);
  for (let step = 1; step <= 10; step++) {
    fire('pointermove', x + (dx * step) / 10, y + (dy * step) / 10, document);
    await sleep(16);
  }
  fire('pointerup', x + dx, y + dy, document);
}
const undo = fn();
const stage = (inner: unknown) => html`<div style="display:grid;gap:12px;min-height:240px">${inner}<button id="outside" type="button" style=${button}>Outside</button></div>`;

export const Playground: Story = {
  play: async ({ canvasElement, args }) => {
    toast.dismiss();
    const host = toasterOf(canvasElement);
    await ready(host);
    await userEvent.click(canvasElement.querySelector('#show')!);
    await waitFor(() => expect(toastsOf(host).length).toBe(1));
    await sleep(500);
    const el = toastsOf(host)[0];
    await expect(shown(el)).toBe(true);
    await expect(titleOf(el)).toBe(args.title);
    await expect(el.getAttribute('data-type')).toBe(args.tone === 'danger' ? 'error' : args.tone === 'neutral' ? 'default' : args.tone);
    await expect(el.getAttribute('role')).toBe('listitem');
    // The landmark that names the stack appears only while it has toasts.
    await expect(regionOf(host).getAttribute('role')).toBe('region');
    await expect(regionOf(host).getAttribute('aria-label')).toBe('Notifications');
    toast.dismiss();
  },
};

export const Tones: Story = {
  render: () => {
    const t = createToaster();
    for (const tone of tones) t[tone]({ title: label(tone), description: `A ${tone} toast.`, duration: Infinity });
    return html`<sp-toaster .toaster=${t} expanded limit="6" placement="top-end"></sp-toaster>`;
  },
  parameters: { docs: { story: { inline: false, iframeHeight: 640 } } },
  play: async ({ canvasElement }) => {
    const host = toasterOf(canvasElement);
    await ready(host);
    await settled(host, 6);
    const byType = (type: string) => toastsOf(host).find(el => el.getAttribute('data-type') === type)!;
    for (const el of toastsOf(host)) await expect(shown(el)).toBe(true);
    // Each tone shows exactly its own icon, named for assistive technology; neutral shows none.
    const expected: Record<string, string | null> = { default: null, info: 'info', success: 'success', warning: 'warning', error: 'danger', loading: 'loading' };
    const names: Record<string, string> = { info: 'Information', success: 'Success', warning: 'Warning', danger: 'Error', loading: 'Loading' };
    for (const [type, icon] of Object.entries(expected)) {
      const el = byType(type);
      const visibleIcons = [...el.querySelectorAll<HTMLElement>('.media [data-icon]')].filter(i => getComputedStyle(i).display !== 'none' && i.getBoundingClientRect().width > 0);
      if (!icon) {
        await expect(visibleIcons.length).toBe(0);
        await expect(getComputedStyle(part(el, '.media')).display).toBe('none');
      } else {
        await expect(visibleIcons.map(i => i.dataset.icon)).toEqual([icon]);
        await expect(visibleIcons[0].getAttribute('aria-label')).toBe(names[icon]);
      }
    }
    await expect(getComputedStyle(iconOf(byType('loading'), 'loading')).animationName).toBe('spin');
    // Tone colors differ, so the status is not only a shape.
    const colors = ['success', 'warning', 'error', 'info'].map(type => getComputedStyle(part(byType(type), '.media')).color);
    await expect(new Set(colors).size).toBe(4);
    // Danger is announced assertively, so it queues as a high-priority toast.
    await expect(host.toaster!.toasts().find(item => item.type === 'error')!.priority).toBe('assertive');
    await expect(host.toaster!.toasts().find(item => item.type === 'success')!.priority).toBe('polite');
  },
};

export const TitleOrDescriptionOnly: Story = {
  render: () => {
    const t = createToaster();
    t({ description: 'Only a description.', duration: Infinity });
    t.info({ title: 'Only a title', duration: Infinity });
    return html`<sp-toaster .toaster=${t} expanded></sp-toaster>`;
  },
  play: async ({ canvasElement }) => {
    const host = toasterOf(canvasElement);
    await ready(host);
    await settled(host, 2);
    const [titleOnly, descriptionOnly] = toastsOf(host);
    await expect(shown(titleOnly)).toBe(true);
    await expect(shown(descriptionOnly)).toBe(true);
    await expect(part(titleOnly, 'ui-toast-description').hidden).toBe(true);
    await expect(getComputedStyle(part(titleOnly, 'ui-toast-description')).display).toBe('none');
    await expect(part(descriptionOnly, 'ui-toast-title').hidden).toBe(true);
    await expect(titleOnly.getAttribute('aria-labelledby')).toBeTruthy();
    await expect(titleOnly.hasAttribute('aria-describedby')).toBe(false);
  },
};

export const RichContent: Story = {
  render: () => {
    const t = createToaster();
    const strong = document.createElement('strong');
    strong.textContent = 'Rich title';
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.setAttribute('aria-hidden', 'true');
    icon.innerHTML = '<circle cx="12" cy="12" r="8" fill="currentColor"/>';
    t({ title: strong, description: 'With a custom icon node.', icon, duration: Infinity });
    return html`<sp-toaster .toaster=${t}></sp-toaster>`;
  },
  play: async ({ canvasElement }) => {
    const host = toasterOf(canvasElement);
    await ready(host);
    await settled(host, 1);
    const el = toastsOf(host)[0];
    await expect(part(el, 'ui-toast-title strong').textContent).toBe('Rich title');
    await expect(el.hasAttribute('data-custom-icon')).toBe(true);
    const custom = part(el, '[data-slot="custom-icon"] svg');
    await expect(custom.getBoundingClientRect().width).toBeGreaterThan(0);
    // The tone icons stay hidden behind the custom one.
    for (const icon of el.querySelectorAll<HTMLElement>('.media > [data-icon]')) await expect(getComputedStyle(icon).display).toBe('none');
  },
};

export const WithAction: Story = {
  render: () => {
    const t = createToaster();
    return stage(html`<sp-toaster .toaster=${t} placement="bottom-end"></sp-toaster><button id="archive" type="button" style=${button} @click=${() => t({ title: 'Message archived', description: 'Moved to the archive.', action: { label: 'Undo', onAction: (event, details) => undo(event, details) } })}>Archive</button>`);
  },
  play: async ({ canvasElement }) => {
    undo.mockClear();
    const host = toasterOf(canvasElement);
    await ready(host);
    host.toaster!.dismiss();
    await userEvent.click(canvasElement.querySelector('#archive')!);
    await settled(host, 1);
    const el = toastsOf(host)[0];
    const action = part(el, 'ui-toast-action button');
    await expect(shown(action)).toBe(true);
    await expect(action.textContent).toBe('Undo');
    // An actionable toast gets the minimum time, not the 5 second default.
    await expect(host.toaster!.toasts()[0].duration).toBe(TOAST_ACTION_MIN_DURATION);
    // The control is Density sized but its hit area reaches the 44px minimum target.
    const hit = getComputedStyle(action, '::before');
    await expect(parseFloat(hit.height)).toBeGreaterThanOrEqual(44 - 1);
    await userEvent.click(action);
    await expect(undo).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(toastsOf(host).length).toBe(0), { timeout: 3000 });
  },
};

export const ActionMinimumDuration: Story = {
  render: () => html`<sp-toaster .toaster=${createToaster()}></sp-toaster>`,
  play: async ({ canvasElement }) => {
    const host = toasterOf(canvasElement);
    await ready(host);
    const t = host.toaster!;
    const short = t('Undo me', { duration: 1000, action: { label: 'Undo' } });
    const plain = t('Plain', { duration: 1000 });
    const forever = t('Stays', { duration: Infinity, action: { label: 'Undo' } });
    const longer = t('Longer', { duration: 30000, action: { label: 'Undo' } });
    const durations = Object.fromEntries(t.toasts().map(item => [item.id, item.duration]));
    await expect(durations[short]).toBe(TOAST_ACTION_MIN_DURATION);
    await expect(durations[plain]).toBe(1000);
    await expect(durations[forever]).toBe(Infinity);
    await expect(durations[longer]).toBe(30000);
    // Adding an action to a toast later raises it too.
    await expect(t.update(plain, { action: { label: 'Retry' } })).toBe(true);
    await expect(t.toasts().find(item => item.id === plain)!.duration).toBe(TOAST_ACTION_MIN_DURATION);
    t.dismiss();
  },
};

export const AsyncAction: Story = {
  render: () => html`<sp-toaster .toaster=${createToaster()}></sp-toaster>`,
  play: async ({ canvasElement }) => {
    const host = toasterOf(canvasElement);
    await ready(host);
    let finish!: () => void;
    host.toaster!.info({ title: 'File deleted', action: { label: 'Undo', onAction: () => new Promise<void>(resolve => (finish = resolve)) } });
    await settled(host, 1);
    const action = part(toastsOf(host)[0], 'ui-toast-action button');
    await userEvent.click(action);
    // While the promise runs the button is pending and the toast stays open.
    await waitFor(() => expect(action.hasAttribute('data-pending')).toBe(true));
    await sleep(200);
    await expect(toastsOf(host).length).toBe(1);
    finish();
    await waitFor(() => expect(toastsOf(host).length).toBe(0), { timeout: 3000 });
  },
};

export const Persistent: Story = {
  render: () => html`${stage(html`<sp-toaster .toaster=${createToaster()}></sp-toaster>`)}`,
  play: async ({ canvasElement }) => {
    const host = toasterOf(canvasElement);
    await ready(host);
    const t = host.toaster!;
    const events: string[] = [];
    host.addEventListener('sp-toast-dismiss', e => events.push((e as CustomEvent).detail.reason));
    t.warning({ title: 'Session expires soon', description: 'Save your work.', duration: Infinity });
    await settled(host, 1);
    const el = toastsOf(host)[0];
    const close = part(el, 'ui-toast-close button');
    await expect(shown(close)).toBe(true);
    await expect(close.getAttribute('aria-label')).toBe('Dismiss');
    await expect(parseFloat(getComputedStyle(close, '::before').height)).toBeGreaterThanOrEqual(44 - 1);
    // Nothing closes it by itself.
    await sleep(800);
    await expect(toastsOf(host).length).toBe(1);
    await userEvent.click(close);
    await waitFor(() => expect(toastsOf(host).length).toBe(0), { timeout: 3000 });
    await expect(events).toEqual(['close-press']);
  },
};

export const CloseButton: Story = {
  render: () => html`<sp-toaster .toaster=${createToaster()}></sp-toaster>`,
  play: async ({ canvasElement }) => {
    const host = toasterOf(canvasElement);
    await ready(host);
    const t = host.toaster!;
    t('Timed', { duration: 60000 });
    t('Forced', { duration: 60000, closeButton: true });
    t('Locked', { duration: Infinity, dismissible: false });
    await waitFor(() => expect(toastsOf(host).length).toBe(3));
    const byTitle = (title: string) => toastsOf(host).find(el => titleOf(el) === title)!;
    const closeOf = (title: string) => part(byTitle(title), 'ui-toast-close');
    // Timed toasts have no close button by default, a forced one has, and a toast that cannot be dismissed never has.
    await expect(closeOf('Timed').hidden).toBe(true);
    await expect(getComputedStyle(closeOf('Timed')).display).toBe('none');
    await expect(closeOf('Forced').hidden).toBe(false);
    await expect(closeOf('Locked').hidden).toBe(true);
    host.closeButton = true;
    await host.updateComplete;
    t('Later', { duration: 60000 });
    await waitFor(() => expect(toastsOf(host).length).toBe(3));
    await expect(closeOf('Later').hidden).toBe(false);
    t.dismiss();
  },
};

export const NotDismissible: Story = {
  render: () => stage(html`<sp-toaster .toaster=${createToaster()}></sp-toaster>`),
  play: async ({ canvasElement }) => {
    const host = toasterOf(canvasElement);
    await ready(host);
    host.toaster!.info({ title: 'Cannot dismiss', duration: Infinity, dismissible: false });
    await settled(host, 1);
    const el = toastsOf(host)[0];
    // Neither Escape nor a swipe closes it; only a timer or dismiss() does.
    el.focus();
    press(host, 'Escape');
    await drag(el, 300, 0);
    await sleep(500);
    await expect(toastsOf(host).length).toBe(1);
    host.toaster!.dismiss();
    await waitFor(() => expect(toastsOf(host).length).toBe(0), { timeout: 3000 });
  },
};

export const DismissCanceled: Story = {
  render: () => html`<sp-toaster .toaster=${createToaster()}></sp-toaster>`,
  play: async ({ canvasElement }) => {
    const host = toasterOf(canvasElement);
    await ready(host);
    let veto = true;
    const reasons: string[] = [];
    host.addEventListener('sp-toast-dismiss', e => {
      reasons.push((e as CustomEvent).detail.reason);
      if (veto) e.preventDefault();
    });
    host.toaster!.info({ title: 'Keep me', duration: Infinity, closeButton: true });
    await settled(host, 1);
    await userEvent.click(part(toastsOf(host)[0], 'ui-toast-close button'));
    await sleep(500);
    await expect(toastsOf(host).length).toBe(1);
    await expect(shown(toastsOf(host)[0])).toBe(true);
    veto = false;
    await userEvent.click(part(toastsOf(host)[0], 'ui-toast-close button'));
    await waitFor(() => expect(toastsOf(host).length).toBe(0), { timeout: 3000 });
    await expect(reasons).toEqual(['close-press', 'close-press']);
  },
};

export const Timers: Story = {
  render: () => stage(html`<sp-toaster .toaster=${createToaster({ duration: 600 })}></sp-toaster>`),
  play: async ({ canvasElement }) => {
    const host = toasterOf(canvasElement);
    await ready(host);
    const t = host.toaster!;
    const present = () => toastsOf(host).length;
    // Pointer: hovering the stack pauses the countdown; leaving resumes it.
    t('Hover');
    await settled(host, 1);
    await userEvent.hover(toastsOf(host)[0]);
    await sleep(1400);
    await expect(present()).toBe(1);
    await userEvent.unhover(toastsOf(host)[0]);
    await waitFor(() => expect(present()).toBe(0), { timeout: 3000 });
    // Focus: a toast the keyboard is in does not expire.
    t('Focus', { closeButton: true });
    await settled(host, 1);
    toastsOf(host)[0].focus();
    await sleep(1400);
    await expect(present()).toBe(1);
    (canvasElement.querySelector('#outside') as HTMLElement).focus();
    await waitFor(() => expect(present()).toBe(0), { timeout: 3000 });
    // A hidden page pauses timers and a visible one resumes them.
    t('Hidden');
    await settled(host, 1);
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
    await sleep(1400);
    await expect(present()).toBe(1);
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
    document.dispatchEvent(new Event('visibilitychange'));
    await waitFor(() => expect(present()).toBe(0), { timeout: 3000 });
  },
};

export const Stacking: Story = {
  render: () => {
    const t = createToaster();
    for (let i = 1; i <= 5; i++) t.info({ title: `Notification ${i}`, description: 'Detail text for the stack.', duration: Infinity });
    return stage(html`<sp-toaster .toaster=${t} limit="3"></sp-toaster>`);
  },
  play: async ({ canvasElement }) => {
    const host = toasterOf(canvasElement);
    await ready(host);
    await settled(host, 3);
    // Only `limit` toasts show; the others wait in the queue.
    await expect(host.toaster!.toasts().length).toBe(5);
    const [front, second, third] = toastsOf(host);
    await expect(titleOf(front)).toBe('Notification 5');
    await expect(front.hasAttribute('data-front')).toBe(true);
    await expect(second.hasAttribute('data-front')).toBe(false);
    await expect(shown(front)).toBe(true);
    // Collapsed: the toasts behind peek out above the front one, scaled down, with their text hidden.
    const fr = front.getBoundingClientRect();
    const sr = second.getBoundingClientRect();
    await expect(sr.top).toBeLessThan(fr.top);
    await expect(sr.width).toBeLessThan(fr.width);
    await expect(getComputedStyle(part(second, '.content')).opacity).toBe('0');
    await expect(third.getBoundingClientRect().top).toBeLessThan(sr.top);
    // Hover expands the stack: every toast is fully visible and none overlaps another.
    await userEvent.hover(front);
    await waitFor(() => expect(regionOf(host).hasAttribute('data-expanded')).toBe(true));
    await sleep(600);
    const rects = toastsOf(host).map(el => el.getBoundingClientRect());
    for (const el of toastsOf(host)) await expect(shown(el)).toBe(true);
    await expect(rects[1].bottom).toBeLessThanOrEqual(rects[0].top + 1);
    await expect(rects[2].bottom).toBeLessThanOrEqual(rects[1].top + 1);
    await expect(getComputedStyle(part(second, '.content')).opacity).toBe('1');
    await userEvent.unhover(front);
    await waitFor(() => expect(regionOf(host).hasAttribute('data-expanded')).toBe(false));
    // Dismissing the front toast brings the next waiting one into the stack.
    host.toaster!.dismiss(host.toaster!.toasts()[0].id);
    await waitFor(() => expect(toastsOf(host).map(titleOf)).toContain('Notification 2'), { timeout: 3000 });
    await waitFor(() => expect(toastsOf(host).length).toBe(3), { timeout: 3000 });
    host.toaster!.dismiss();
  },
};

export const AlwaysExpanded: Story = {
  render: () => {
    const t = createToaster();
    for (let i = 1; i <= 3; i++) t({ title: `Toast ${i}`, duration: Infinity });
    return html`<sp-toaster .toaster=${t} expanded></sp-toaster>`;
  },
  play: async ({ canvasElement }) => {
    const host = toasterOf(canvasElement);
    await ready(host);
    await settled(host, 3);
    await expect(regionOf(host).hasAttribute('data-expanded')).toBe(true);
    const rects = toastsOf(host).map(el => el.getBoundingClientRect());
    await expect(rects[1].bottom).toBeLessThanOrEqual(rects[0].top + 1);
    for (const el of toastsOf(host)) await expect(shown(el)).toBe(true);
  },
};

// Key presses go to the element that has focus inside the shadow root. user-event dispatches to the shadow host
// and cannot move focus with Tab across a shadow boundary, so these dispatch the key on the focused toast and
// leave real Tab traversal to the Playwright e2e suite.
const press = (host: SpToaster, key: string) => {
  const target = host.shadowRoot!.activeElement ?? host;
  target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, composed: true, cancelable: true }));
  target.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true, composed: true, cancelable: true }));
};
const tabStops = (el: HTMLElement) => [el, ...el.querySelectorAll<HTMLElement>('button')].filter(e => e.tabIndex >= 0 && e.getClientRects().length > 0);

export const Keyboard: Story = {
  render: () => {
    const t = createToaster();
    t.info({ title: 'First', duration: Infinity, action: { label: 'Open' } });
    t.success({ title: 'Second', duration: Infinity, closeButton: true });
    return stage(html`<sp-toaster .toaster=${t} expanded></sp-toaster>`);
  },
  play: async ({ canvasElement }) => {
    const host = toasterOf(canvasElement);
    await ready(host);
    await settled(host, 2);
    const outside = canvasElement.querySelector<HTMLElement>('#outside')!;
    outside.focus();
    // F6 moves focus to the newest toast, and again back to where it was.
    await userEvent.keyboard('{F6}');
    await waitFor(() => expect(host.shadowRoot!.activeElement).toBe(toastsOf(host)[0]));
    await expect(regionOf(host).getAttribute('aria-keyshortcuts')).toBe('F6');
    // Each toast is a tab stop, followed by its buttons in reading order: action, then close.
    const [second, first] = toastsOf(host);
    await expect(tabStops(second).map(e => e.tagName === 'BUTTON' ? e.closest('ui-toast-close') ? 'close' : 'action' : 'toast')).toEqual(['toast', 'close']);
    await expect(tabStops(first).map(e => e.tagName === 'BUTTON' ? e.closest('ui-toast-close') ? 'close' : 'action' : 'toast')).toEqual(['toast', 'action', 'close']);
    // Buttons take focus and show a focus ring.
    const open = part(first, 'ui-toast-action button');
    open.focus();
    await expect(host.shadowRoot!.activeElement).toBe(open);
    await expect(getComputedStyle(open).outlineStyle).not.toBe('none');
    // Escape dismisses the focused toast; focus moves to the next toast rather than falling to the page.
    toastsOf(host)[0].focus();
    press(host, 'Escape');
    await waitFor(() => expect(toastsOf(host).map(titleOf)).toEqual(['First']), { timeout: 3000 });
    await waitFor(() => expect(host.shadowRoot!.activeElement).toBe(toastsOf(host)[0]));
    await userEvent.keyboard('{F6}');
    await waitFor(() => expect(document.activeElement).toBe(outside));
    // The element's own method does the same for an app with its own shortcut.
    await expect(host.focusToasts()).toBe(true);
    await expect(host.shadowRoot!.activeElement).toBe(toastsOf(host)[0]);
    host.toaster!.dismiss();
  },
};

export const Hotkey: Story = {
  render: () => {
    const t = createToaster();
    t.info({ title: 'Custom hotkey', duration: Infinity });
    return stage(html`<sp-toaster .toaster=${t} hotkey="alt+t"></sp-toaster>`);
  },
  play: async ({ canvasElement }) => {
    const host = toasterOf(canvasElement);
    await ready(host);
    await settled(host, 1);
    const outside = canvasElement.querySelector<HTMLElement>('#outside')!;
    outside.focus();
    await userEvent.keyboard('{F6}');
    await sleep(200);
    await expect(document.activeElement).toBe(outside);
    await userEvent.keyboard('{Alt>}t{/Alt}');
    await waitFor(() => expect(host.shadowRoot!.activeElement).toBe(toastsOf(host)[0]));
    // `none` turns the hotkey off.
    host.hotkey = 'none';
    await host.updateComplete;
    outside.focus();
    await sleep(100);
    await userEvent.keyboard('{Alt>}t{/Alt}');
    await sleep(200);
    await expect(document.activeElement).toBe(outside);
  },
};

export const Swipe: Story = {
  render: () => {
    const t = createToaster();
    for (const id of ['a', 'b', 'c', 'd']) t({ id, title: `Swipe ${id}`, duration: Infinity });
    return html`<sp-toaster .toaster=${t} expanded limit="4" placement="bottom-end"></sp-toaster>`;
  },
  play: async ({ canvasElement }) => {
    const host = toasterOf(canvasElement);
    await ready(host);
    await settled(host, 4);
    const ids = () => host.toaster!.toasts().map(item => item.id);
    const el = (id: string) => toastsOf(host).find(e => titleOf(e) === `Swipe ${id}`)!;
    // A short swipe snaps back.
    await drag(el('d'), 20, 0);
    await sleep(600);
    await expect(ids()).toContain('d');
    // A swipe away from the aligned edge (toward the start edge) never dismisses.
    await drag(el('d'), -300, 0);
    await sleep(600);
    await expect(ids()).toContain('d');
    // A swipe toward the aligned edge (end) dismisses, and a swipe toward the side (down) does too.
    await drag(el('d'), 300, 0);
    await waitFor(() => expect(ids()).not.toContain('d'), { timeout: 3000 });
    await drag(el('c'), 0, 200);
    await waitFor(() => expect(ids()).not.toContain('c'), { timeout: 3000 });
    // Swiping up, away from a bottom stack, snaps back.
    await drag(el('b'), 0, -200);
    await sleep(600);
    await expect(ids()).toContain('b');
    host.toaster!.dismiss();
  },
};

export const Promise_: Story = {
  name: 'Promise',
  render: () => stage(html`<sp-toaster .toaster=${createToaster()}></sp-toaster>`),
  play: async ({ canvasElement }) => {
    const host = toasterOf(canvasElement);
    await ready(host);
    const t = host.toaster!;
    let resolve!: (v: string) => void;
    let reject!: (e: Error) => void;
    const first = new Promise<string>((res, rej) => ((resolve = res), (reject = rej)));
    const id = t.promise(first, { loading: 'Saving changes', success: value => `Saved ${value}`, error: { title: 'Could not save', description: 'Check your connection.', action: { label: 'Retry' } } });
    await settled(host, 1);
    const el = toastsOf(host)[0];
    await expect(el.getAttribute('data-type')).toBe('loading');
    await expect(shown(part(el, '.ring'))).toBe(true);
    await expect(titleOf(el)).toBe('Saving changes');
    // A loading toast stays until it settles.
    await expect(t.toasts()[0].duration).toBe(Infinity);
    resolve('draft');
    await waitFor(() => expect(el.getAttribute('data-type')).toBe('success'));
    await expect(titleOf(el)).toBe('Saved draft');
    await expect(shown(iconOf(el, 'success'))).toBe(true);
    await expect(t.toasts()[0].id).toBe(id);
    t.dismiss();
    await waitFor(() => expect(toastsOf(host).length).toBe(0), { timeout: 3000 });
    // A rejection becomes a danger toast with its own message and action, which gets the minimum duration.
    const second = new Promise<string>((_, rej) => (reject = rej));
    t.promise(second, { loading: 'Saving again', success: 'Saved', error: { title: 'Could not save', description: 'Check your connection.', action: { label: 'Retry' } } });
    await settled(host, 1);
    reject(new Error('offline'));
    const failed = () => toastsOf(host)[0];
    await waitFor(() => expect(failed().getAttribute('data-type')).toBe('error'));
    await expect(titleOf(failed())).toBe('Could not save');
    await expect(part(failed(), 'ui-toast-action button').textContent).toBe('Retry');
    await expect(t.toasts()[0].duration).toBe(TOAST_ACTION_MIN_DURATION);
    await expect(t.toasts()[0].priority).toBe('assertive');
    // Dismissed while loading stays closed.
    let late!: (v: string) => void;
    const pending = new Promise<string>(res => (late = res));
    t.dismiss();
    const lateId = t.promise(pending, { loading: 'Working', success: 'Done' });
    await settled(host, 1);
    t.dismiss(lateId);
    late('x');
    await sleep(300);
    await expect(t.toasts().length).toBe(0);
  },
};

export const UpdateAndDismiss: Story = {
  render: () => html`<sp-toaster .toaster=${createToaster()}></sp-toaster>`,
  play: async ({ canvasElement }) => {
    const host = toasterOf(canvasElement);
    await ready(host);
    const t = host.toaster!;
    const id = t.loading('Uploading 0%', { id: 'upload' });
    await expect(id).toBe('upload');
    await settled(host, 1);
    await expect(t.update('upload', { title: 'Uploading 60%' })).toBe(true);
    await waitFor(() => expect(titleOf(toastsOf(host)[0])).toBe('Uploading 60%'));
    // Reusing the id updates in place instead of adding a second toast.
    t.loading('Uploading 80%', { id: 'upload' });
    await sleep(200);
    await expect(toastsOf(host).length).toBe(1);
    await expect(t.update('upload', { title: 'Uploaded', tone: 'success', duration: 800 })).toBe(true);
    await waitFor(() => expect(toastsOf(host)[0].getAttribute('data-type')).toBe('success'));
    await expect(shown(iconOf(toastsOf(host)[0], 'success'))).toBe(true);
    await expect(t.update('missing', 'nope')).toBe(false);
    await waitFor(() => expect(toastsOf(host).length).toBe(0), { timeout: 4000 });
    // An update after the toast closed never brings it back.
    await expect(t.update('upload', 'late')).toBe(false);
    await sleep(200);
    await expect(toastsOf(host).length).toBe(0);
  },
};

export const Announcements: Story = {
  render: () => html`<sp-toaster .toaster=${createToaster()}></sp-toaster>`,
  play: async ({ canvasElement }) => {
    const host = toasterOf(canvasElement);
    await ready(host);
    const live = (priority: string) => document.querySelector<HTMLElement>(`[data-ui-sdk-announcer][aria-live="${priority}"], [aria-live="${priority}"][data-ui-sdk-announcer]`)!;
    // The live regions exist before the first toast, so the first message is spoken.
    await expect(live('polite')).toBeTruthy();
    await expect(live('assertive')).toBeTruthy();
    const t = host.toaster!;
    t.success({ title: 'Profile saved', description: 'Everything is up to date.', duration: Infinity });
    await waitFor(() => expect(live('polite').textContent).toBe('Profile saved. Everything is up to date.'), { timeout: 3000 });
    await expect(live('assertive').textContent).not.toContain('Profile saved');
    t.danger({ title: 'Upload failed', description: 'The file is too large.', duration: Infinity });
    await waitFor(() => expect(live('assertive').textContent).toBe('Upload failed. The file is too large.'), { timeout: 3000 });
    await expect(live('assertive').getAttribute('role')).toBe('alert');
    await expect(live('polite').getAttribute('role')).toBe('status');
    // The visible stack is not itself a live region, so nothing is read twice.
    await expect(regionOf(host).hasAttribute('aria-live')).toBe(false);
    await expect(toastsOf(host)[0].closest('[aria-live]')).toBeNull();
    t.dismiss();
  },
};

export const Placements: Story = {
  render: () => html`${placements.map(p => html`<sp-toaster .toaster=${(() => { const t = createToaster(); t({ title: p, duration: Infinity }); return t; })()} placement=${p}></sp-toaster>`)}`,
  parameters: { docs: { story: { inline: false, iframeHeight: 420 } } },
  play: async ({ canvasElement }) => {
    const hosts = [...canvasElement.querySelectorAll<SpToaster>('sp-toaster')];
    for (const host of hosts) { await ready(host); await settled(host, 1); }
    const rectOf = (p: string) => toastsOf(hosts.find(h => h.placement === p)!)[0].getBoundingClientRect();
    for (const p of placements) await expect(shown(toastsOf(hosts.find(h => h.placement === p)!)[0])).toBe(true);
    const edge = 16;
    await expect(Math.round(rectOf('top-start').left)).toBe(edge);
    await expect(Math.round(innerWidth - rectOf('top-end').right)).toBeLessThanOrEqual(edge + 20);
    await expect(Math.abs(rectOf('top-center').left + rectOf('top-center').width / 2 - innerWidth / 2)).toBeLessThan(2);
    await expect(rectOf('top-start').top).toBeLessThan(innerHeight / 2);
    await expect(rectOf('bottom-start').bottom).toBeGreaterThan(innerHeight / 2);
    await expect(rectOf('bottom-end').left).toBeGreaterThan(rectOf('bottom-start').left);
  },
};

export const Directions: Story = {
  render: () => html`
    <div dir="ltr"><sp-toaster .toaster=${(() => { const t = createToaster(); t.success({ title: 'Left to right', description: 'End is on the right.', duration: Infinity, closeButton: true }); return t; })()} placement="top-end"></sp-toaster></div>
    <div dir="rtl"><sp-toaster .toaster=${(() => { const t = createToaster(); t.success({ title: 'من اليمين إلى اليسار', description: 'End is on the left.', duration: Infinity, closeButton: true }); return t; })()} placement="bottom-end"></sp-toaster></div>
  `,
  play: async ({ canvasElement }) => {
    const ltr = toasterOf(canvasElement, '[dir=ltr] sp-toaster');
    const rtl = toasterOf(canvasElement, '[dir=rtl] sp-toaster');
    for (const host of [ltr, rtl]) { await ready(host); await settled(host, 1); }
    const a = toastsOf(ltr)[0].getBoundingClientRect();
    const b = toastsOf(rtl)[0].getBoundingClientRect();
    // "End" follows the writing direction: right in LTR, left in RTL.
    await expect(a.left).toBeGreaterThan(innerWidth / 2 - a.width / 2);
    await expect(b.left).toBeLessThan(innerWidth / 2);
    const parts = (host: SpToaster) => {
      const el = toastsOf(host)[0];
      return { icon: part(el, '.media').getBoundingClientRect(), content: part(el, '.content').getBoundingClientRect(), close: part(el, 'ui-toast-close').getBoundingClientRect() };
    };
    const l = parts(ltr);
    const r = parts(rtl);
    await expect(l.icon.right).toBeLessThanOrEqual(l.content.left + 1);
    await expect(l.close.left).toBeGreaterThanOrEqual(l.content.right - 1);
    await expect(r.icon.left).toBeGreaterThanOrEqual(r.content.right - 1);
    await expect(r.close.right).toBeLessThanOrEqual(r.content.left + 1);
  },
};


// Style, scheme, contrast, hue and density are attributes that re-resolve tokens in a subtree. The region is a
// descendant of its sp-toaster, so a wrapper's attributes apply to its stack even though it sits in the top layer.
const themed = (p: ToasterPlacement, attrs: Record<string, string>, title: string) => {
  const t = createToaster();
  t.warning({ title, description: 'Review before continuing.', duration: Infinity, closeButton: true, action: { label: 'Review' } });
  const wrapper = document.createElement('div');
  wrapper.style.display = 'contents';
  for (const [k, v] of Object.entries(attrs)) wrapper.setAttribute(k, v);
  const host = document.createElement('sp-toaster') as SpToaster;
  host.placement = p;
  host.toaster = t;
  wrapper.append(host);
  return wrapper;
};
const styleOf = (host: SpToaster) => getComputedStyle(toastsOf(host)[0]);

export const Styles: Story = {
  render: () => html`${themed('top-start', { 'data-sp-mode-style': 'Atlas' }, 'Atlas')}${themed('top-end', { 'data-sp-mode-style': 'Selene' }, 'Selene')}${themed('bottom-start', { 'data-sp-mode-style': 'Helios' }, 'Helios')}${themed('bottom-end', { 'data-sp-mode-style': 'Ares' }, 'Ares')}`,
  play: async ({ canvasElement }) => {
    const hosts = [...canvasElement.querySelectorAll<SpToaster>('sp-toaster')];
    for (const host of hosts) { await ready(host); await settled(host, 1); await expect(shown(toastsOf(host)[0])).toBe(true); }
    const [atlas, selene, helios, ares] = hosts.map(styleOf);
    // Ares is square, Helios is the only Style with an overlay shadow, and the rounded Styles differ from Ares.
    await expect(parseFloat(ares.borderTopLeftRadius)).toBe(0);
    await expect(parseFloat(atlas.borderTopLeftRadius)).toBeGreaterThan(0);
    await expect(parseFloat(selene.borderTopLeftRadius)).toBeGreaterThan(0);
    await expect(helios.boxShadow).not.toBe(atlas.boxShadow);
  },
};

export const Appearance: Story = {
  render: () => html`${themed('top-start', { 'data-sp-mode-color-scheme': 'Light', 'data-sp-mode-contrast': 'Normal' }, 'Light')}${themed('top-end', { 'data-sp-mode-color-scheme': 'Dark', 'data-sp-mode-contrast': 'Normal' }, 'Dark')}${themed('bottom-start', { 'data-sp-mode-color-scheme': 'Light', 'data-sp-mode-contrast': 'High' }, 'Light high contrast')}${themed('bottom-end', { 'data-sp-mode-color-scheme': 'Dark', 'data-sp-mode-contrast': 'High' }, 'Dark high contrast')}`,
  play: async ({ canvasElement }) => {
    const hosts = [...canvasElement.querySelectorAll<SpToaster>('sp-toaster')];
    for (const host of hosts) { await ready(host); await settled(host, 1); await expect(shown(toastsOf(host)[0])).toBe(true); }
    const [light, dark, lightHigh] = hosts.map(styleOf);
    await expect(light.backgroundColor).not.toBe(dark.backgroundColor);
    await expect(light.color).not.toBe(dark.color);
    await expect(light.borderTopColor).not.toBe(lightHigh.borderTopColor);
  },
};

export const Hues: Story = {
  render: () => html`${themed('top-start', { 'data-sp-mode-primary': 'Blue' }, 'Blue')}${themed('top-end', { 'data-sp-mode-primary': 'Purple' }, 'Purple')}${themed('bottom-start', { 'data-sp-mode-primary': 'Orange' }, 'Orange')}${themed('bottom-end', { 'data-sp-mode-primary': 'Sky' }, 'Sky')}`,
  play: async ({ canvasElement }) => {
    const hosts = [...canvasElement.querySelectorAll<SpToaster>('sp-toaster')];
    for (const host of hosts) { await ready(host); await settled(host, 1); await expect(shown(toastsOf(host)[0])).toBe(true); }
    // Status tones are Semantic roles, so the Brand hue never recolors the warning icon; the focus ring is System.
    const colors = hosts.map(h => getComputedStyle(part(toastsOf(h)[0], '.media')).color);
    await expect(new Set(colors).size).toBe(1);
  },
};

export const Density: Story = {
  render: () => html`${themed('top-start', { 'data-sp-mode-density': 'Relaxed' }, 'Relaxed')}${themed('bottom-start', { 'data-sp-mode-density': 'Compact' }, 'Compact')}`,
  play: async ({ canvasElement }) => {
    const [relaxed, compact] = [...canvasElement.querySelectorAll<SpToaster>('sp-toaster')];
    for (const host of [relaxed, compact]) { await ready(host); await settled(host, 1); }
    const height = (host: SpToaster) => toastsOf(host)[0].getBoundingClientRect().height;
    await expect(height(compact)).toBeLessThanOrEqual(height(relaxed));
    await expect(parseFloat(styleOf(compact).paddingTop)).toBeLessThanOrEqual(parseFloat(styleOf(relaxed).paddingTop));
  },
};

export const ThemeContract: Story = {
  render: () => html`${themed('bottom-end', { 'data-sp-mode-style': 'Helios', 'data-sp-mode-primary': 'Purple', 'data-sp-mode-density': 'Compact', 'data-sp-mode-color-scheme': 'Dark', 'data-sp-mode-contrast': 'High', dir: 'rtl' }, 'Helios Purple Compact Dark High RTL')}`,
  play: async ({ canvasElement }) => {
    const host = toasterOf(canvasElement);
    await ready(host);
    await settled(host, 1);
    const el = toastsOf(host)[0];
    await expect(shown(el)).toBe(true);
    await expect(el.getBoundingClientRect().left).toBeLessThan(innerWidth / 2);
    await expect(getComputedStyle(el).direction).toBe('rtl');
  },
};

export const ReducedMotion: Story = {
  render: () => html`<sp-toaster .toaster=${createToaster()}></sp-toaster>`,
  play: async ({ canvasElement }) => {
    const host = toasterOf(canvasElement);
    await ready(host);
    // Playwright cannot flip the media query here, so check the sheet carries the rule that drops movement and spinning.
    const rules = [...host.shadowRoot!.adoptedStyleSheets].flatMap(sheet => [...sheet.cssRules]);
    const media = rules.find(rule => rule instanceof CSSMediaRule && rule.conditionText.includes('prefers-reduced-motion'));
    await expect(media).toBeTruthy();
    const text = (media as CSSMediaRule).cssText;
    await expect(text).toContain('transition-property: opacity');
    await expect(text).toContain('animation: pulse');
  },
};

export const Api: Story = {
  render: () => html`<sp-toaster .toaster=${createToaster()}></sp-toaster>`,
  play: async ({ canvasElement }) => {
    const host = toasterOf(canvasElement);
    await ready(host);
    const t: Toaster = host.toaster!;
    const ids = [t('one', { duration: Infinity }), t.success('two', { duration: Infinity }), t.error('three', { duration: Infinity })];
    await expect(new Set(ids).size).toBe(3);
    // Tones map onto ui-sdk types: danger is `error` and neutral is `default`.
    await expect(t.toasts().map(item => item.type)).toEqual(['error', 'success', 'default']);
    await expect(t.toasts().map(item => item.priority)).toEqual(['assertive', 'polite', 'polite']);
    const events: string[] = [];
    const onDismiss = fn();
    t('with callback', { duration: Infinity, onDismiss });
    host.addEventListener('sp-toast-dismiss', e => events.push((e as CustomEvent).detail.reason));
    t.dismiss(ids[0]);
    await expect(events).toContain('imperative');
    t.dismiss();
    await expect(onDismiss).toHaveBeenCalled();
    await expect(t.toasts().length).toBe(0);
    await waitFor(() => expect(toastsOf(host).length).toBe(0), { timeout: 3000 });
    // Two queues are independent.
    const other = createToaster();
    other('elsewhere', { duration: Infinity });
    await expect(t.toasts().length).toBe(0);
    await expect(other.toasts().length).toBe(1);
    other.dismiss();
  },
};
