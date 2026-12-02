import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { iconNode } from '../../../.storybook/icons.js';
import './define.js';
import '../button/define.js';
import '../icon-button/define.js';
import '../kbd/define.js';
import type { SpTooltip, TooltipOpenChangeDetail, TooltipPlacement } from './sp-tooltip.js';

type Args = { content: string; placement: TooltipPlacement; openDelay: number; closeDelay: number; disabled: boolean; offset: number; arrow: boolean; onOpenChange: (event: Event) => void };

const placements: TooltipPlacement[] = ['top', 'top-start', 'top-end', 'bottom', 'bottom-start', 'bottom-end', 'left', 'left-start', 'left-end', 'right', 'right-start', 'right-end', 'start', 'end'];

const meta: Meta<Args> = {
  title: 'Components/Tooltip',
  component: 'sp-tooltip',
  args: { content: 'Add to library', placement: 'top', openDelay: 600, closeDelay: 0, disabled: false, offset: 4, arrow: false, onOpenChange: fn() },
  argTypes: {
    placement: { control: 'select', options: placements },
    openDelay: { control: { type: 'number', min: 0, step: 100 } },
    closeDelay: { control: { type: 'number', min: 0, step: 100 } },
    offset: { control: { type: 'number', min: 0, step: 2 } },
    onOpenChange: { table: { disable: true } },
  },
  render: a => html`<div style=${pad}>
    <sp-tooltip content=${a.content} placement=${a.placement} open-delay=${a.openDelay} close-delay=${a.closeDelay} offset=${a.offset} ?disabled=${a.disabled} ?arrow=${a.arrow} @sp-open-change=${a.onOpenChange}>
      <sp-icon-button label="Add to library" variant="secondary">${iconNode('IconPlusMedium')}</sp-icon-button>
    </sp-tooltip>
  </div>`,
  parameters: { layout: 'fullscreen', docs: { description: { component: 'A short, non-interactive label for its trigger, shown on hover and keyboard focus, on ui-sdk Tooltip. The whole ui-tooltip tree renders in the shadow root. The default slot is the trigger (any control); the text is `content`, or inline markup in the `content` slot. The trigger gets `aria-describedby`; an icon-only trigger still needs its own name. It opens after `open-delay` on hover and at once on keyboard focus, stays open while the pointer is over it, and closes on Escape, on pointer or focus leaving, and when the trigger is pressed. A touch-only press shows nothing, so never put essential information in a tooltip. `sp-open-change` is cancelable. Style sets the corner radius and elevation, scheme, contrast and hue set the colors, and motion follows reduced motion.' } } },
};
export default meta;
type Story = StoryObj<Args>;

const pad = 'padding:7rem 12rem;display:flex;justify-content:center';
const row = 'display:flex;gap:var(--sp-space-control-gap);flex-wrap:wrap;align-items:center';

// ui-sdk opens from `pointerenter` and closes from `pointerleave`, which a browser fires on every element the
// pointer enters or leaves, including the wrapper around the slotted trigger. A test-library hover reaches only
// the target element, so these stories send the wrapper the same events a real pointer would.
const anchorOf = (host: SpTooltip) => host.shadowRoot!.querySelector<HTMLElement>('.anchor')!;
const contentOf = (host: SpTooltip) => host.shadowRoot!.querySelector<HTMLElement>('ui-tooltip-content')!;
const arrowOf = (host: SpTooltip) => host.shadowRoot!.querySelector<HTMLElement>('ui-tooltip-arrow');
const textOf = (host: SpTooltip) => host.shadowRoot!.querySelector<HTMLElement>('.text')!;
const mirrorOf = (host: SpTooltip) => host.querySelector<HTMLElement>('[data-sp-tooltip-description]')!;
const triggerOf = (host: SpTooltip) => host.firstElementChild as HTMLElement;
const point = (el: Element) => { const r = el.getBoundingClientRect(); return { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }; };
const pointer = (target: Element, type: 'pointerenter' | 'pointerleave', at: { clientX: number; clientY: number }, pointerType = 'mouse') =>
  target.dispatchEvent(new PointerEvent(type, { pointerType, bubbles: false, composed: true, ...at }));
const hoverTrigger = (host: SpTooltip, pointerType = 'mouse') => pointer(anchorOf(host), 'pointerenter', point(anchorOf(host)), pointerType);
const leaveTrigger = (host: SpTooltip, pointerType = 'mouse') => pointer(anchorOf(host), 'pointerleave', { clientX: 1, clientY: 1 }, pointerType);
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const ui = (host: SpTooltip) => host.shadowRoot!.querySelector<HTMLElement & { open: boolean }>('ui-tooltip')!;

/** Open and actually showing: in the top layer, with a box, fully opaque, and not hidden. */
const isShown = (host: SpTooltip) => {
  const el = contentOf(host), box = el.getBoundingClientRect(), style = getComputedStyle(el);
  return el.matches(':popover-open') && box.width > 0 && box.height > 0 && style.visibility !== 'hidden' && style.display !== 'none' && Number(style.opacity) > 0.99;
};
const isGone = (host: SpTooltip) => { const el = contentOf(host); return !el.matches(':popover-open') && getComputedStyle(el).display === 'none'; };
const ready = async (...hosts: SpTooltip[]) => {
  for (const host of hosts) {
    await host.updateComplete;
    await customElements.whenDefined('ui-tooltip');
    await waitFor(() => expect(contentOf(host).getAttribute('role')).toBe('tooltip'));
    // The controller is connected after ui-sdk loads; focus opening needs it.
    await waitFor(() => expect((ui(host) as unknown as { controller: unknown }).controller).toBeTruthy());
    if (!host.disabled) await waitFor(() => expect(mirrorOf(host)).toBeTruthy());
  }
};
// ui-sdk keeps one tooltip open at a time, so a story that shows several walks through them with these.
const show = async (host: SpTooltip) => { host.open = true; await waitFor(() => expect(isShown(host)).toBe(true)); };
const hide = async (host: SpTooltip) => { host.open = false; await waitFor(() => expect(isGone(host)).toBe(true)); };
// A shadow-hosted trigger such as sp-button is not reachable by a test-library Tab, so focus its control directly.
// `focusVisible` makes the focus count as keyboard focus, which is what opens the tooltip.
const focusTrigger = (host: SpTooltip) => { triggerOf(host).focus({ focusVisible: true } as FocusOptions); };
const hostOf = (canvas: HTMLElement, selector = 'sp-tooltip') => canvas.querySelector<SpTooltip>(selector)!;

export const Playground: Story = {
  play: async ({ canvasElement, args }) => {
    const host = hostOf(canvasElement);
    await ready(host);
    await expect(isGone(host)).toBe(true);
    // Keyboard focus opens it at once, with no delay, and nothing takes focus.
    focusTrigger(host);
    await waitFor(() => expect(isShown(host)).toBe(true));
    await expect(document.activeElement).toBe(triggerOf(host));
    await expect(args.onOpenChange).toHaveBeenCalledTimes(1);
    const detail = (args.onOpenChange as ReturnType<typeof fn>).mock.calls[0][0].detail as TooltipOpenChangeDetail;
    await expect(detail).toEqual({ open: true, reason: 'trigger-focus' });
    await expect(textOf(host).getBoundingClientRect().width).toBeGreaterThan(0);
    await expect(textOf(host).textContent!.trim()).toBe('Add to library');
    // It sits above the trigger, centered on it.
    const trigger = triggerOf(host).getBoundingClientRect(), tip = contentOf(host).getBoundingClientRect();
    await expect(tip.bottom).toBeLessThanOrEqual(trigger.top);
    await expect(Math.abs(tip.left + tip.width / 2 - (trigger.left + trigger.width / 2))).toBeLessThan(2);
    // Escape dismisses it and leaves focus on the trigger.
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(isGone(host)).toBe(true));
    await expect(document.activeElement).toBe(triggerOf(host));
    await expect(host.open).toBe(false);
  },
};

export const Hover: Story = {
  args: { openDelay: 150 },
  play: async ({ canvasElement, args }) => {
    const host = hostOf(canvasElement);
    await ready(host);
    hoverTrigger(host);
    // Resting on the trigger opens it only after the delay.
    await expect(isShown(host)).toBe(false);
    await waitFor(() => expect(isShown(host)).toBe(true));
    await expect((args.onOpenChange as ReturnType<typeof fn>).mock.calls.at(-1)![0].detail).toEqual({ open: true, reason: 'trigger-hover' });
    await expect(host.open).toBe(true);
    // Hovering does not move focus.
    await expect(document.activeElement).not.toBe(triggerOf(host));
    leaveTrigger(host);
    await waitFor(() => expect(isGone(host)).toBe(true));
    await expect(host.open).toBe(false);
  },
};

export const DelayAndLeave: Story = {
  render: () => html`<div style=${pad}><sp-tooltip content="Archive" open-delay="400"><sp-icon-button label="Archive" variant="secondary">${iconNode('IconPlusMedium')}</sp-icon-button></sp-tooltip></div>`,
  play: async ({ canvasElement }) => {
    const host = hostOf(canvasElement);
    await ready(host);
    // Leaving before the delay keeps it closed.
    hoverTrigger(host); await sleep(150); leaveTrigger(host); await sleep(450);
    await expect(isGone(host)).toBe(true);
    // Resting past the delay opens it, not before.
    hoverTrigger(host); await sleep(150);
    await expect(isShown(host)).toBe(false);
    await waitFor(() => expect(isShown(host)).toBe(true), { timeout: 2000 });
    leaveTrigger(host);
    await waitFor(() => expect(isGone(host)).toBe(true));
  },
};

export const HoverableContent: Story = {
  args: { openDelay: 0, closeDelay: 0, offset: 12 },
  play: async ({ canvasElement }) => {
    const host = hostOf(canvasElement);
    await ready(host);
    hoverTrigger(host);
    await waitFor(() => expect(isShown(host)).toBe(true));
    // The pointer crosses the gap and lands on the tooltip: it stays open.
    const tip = contentOf(host), trigger = anchorOf(host).getBoundingClientRect(), box = tip.getBoundingClientRect();
    const gap = { clientX: trigger.left + trigger.width / 2, clientY: (trigger.top + box.bottom) / 2 };
    pointer(anchorOf(host), 'pointerleave', gap);
    tip.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse', bubbles: false, composed: true, ...point(tip) }));
    await sleep(300);
    await expect(isShown(host)).toBe(true);
    // Leaving the tooltip for the rest of the page closes it.
    tip.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse', bubbles: false, composed: true, clientX: 1, clientY: 1 }));
    await waitFor(() => expect(isGone(host)).toBe(true));
  },
};

export const CloseDelay: Story = {
  args: { openDelay: 0, closeDelay: 400 },
  play: async ({ canvasElement }) => {
    const host = hostOf(canvasElement);
    await ready(host);
    hoverTrigger(host);
    await waitFor(() => expect(isShown(host)).toBe(true));
    leaveTrigger(host);
    await sleep(150);
    await expect(isShown(host)).toBe(true);
    await waitFor(() => expect(isGone(host)).toBe(true), { timeout: 2000 });
  },
};

export const Touch: Story = {
  args: { openDelay: 0 },
  play: async ({ canvasElement, args }) => {
    const host = hostOf(canvasElement);
    await ready(host);
    // A touch pointer has no hover, so pressing the trigger only presses it.
    const press = fn();
    triggerOf(host).addEventListener('click', press);
    hoverTrigger(host, 'touch');
    await userEvent.click(triggerOf(host), { pointerEventsCheck: 0 });
    await sleep(300);
    await expect(press).toHaveBeenCalled();
    await expect(isGone(host)).toBe(true);
    await expect(args.onOpenChange).not.toHaveBeenCalled();
  },
};

export const PressCloses: Story = {
  args: { openDelay: 0 },
  play: async ({ canvasElement }) => {
    const host = hostOf(canvasElement);
    await ready(host);
    hoverTrigger(host);
    await waitFor(() => expect(isShown(host)).toBe(true));
    const press = fn();
    triggerOf(host).addEventListener('click', press);
    await userEvent.click(triggerOf(host), { pointerEventsCheck: 0 });
    // Pressing runs the control and closes the tooltip so it does not cover what the press changed.
    await expect(press).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(isGone(host)).toBe(true));
  },
};

const toolbar = (native: boolean) => html`<div style=${pad}><div role="toolbar" aria-label="Formatting" style=${row}>
  ${['Bold', 'Italic', 'Underline'].map(label => html`<sp-tooltip content=${label} open-delay="0">${native ? html`<button type="button">${label}</button>` : html`<sp-icon-button label=${label} variant="ghost">${iconNode('IconPlusMedium')}</sp-icon-button>`}</sp-tooltip>`)}
</div></div>`;
const walk = async (canvasElement: HTMLElement, next: () => Promise<void> | void, back: () => Promise<void> | void) => {
  const [first, second, third] = [...canvasElement.querySelectorAll<SpTooltip>('sp-tooltip')];
  await ready(first, second, third);
  await next();
  await waitFor(() => expect(isShown(first)).toBe(true));
  // Moving to the next trigger closes the first tooltip and shows the next one, one at a time.
  await next();
  await waitFor(() => expect(isShown(second)).toBe(true));
  await waitFor(() => expect(isGone(first)).toBe(true));
  await next();
  await waitFor(() => expect(isShown(third)).toBe(true));
  await waitFor(() => expect(isGone(second)).toBe(true));
  await expect(textOf(third).textContent!.trim()).toBe('Underline');
  // Back again, and Escape closes without losing focus.
  await back();
  await waitFor(() => expect(isShown(second)).toBe(true));
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(isGone(second)).toBe(true));
  await expect(document.activeElement).toBe(triggerOf(second));
  // Tabbing away from a trigger whose tooltip was dismissed shows the next one afresh.
  await next();
  await waitFor(() => expect(isShown(third)).toBe(true));
};
export const KeyboardFocus: Story = {
  render: () => toolbar(true),
  play: ({ canvasElement }) => walk(canvasElement, () => userEvent.tab(), () => userEvent.tab({ shift: true })),
};
export const KeyboardFocusOnComponents: Story = {
  render: () => toolbar(false),
  play: ({ canvasElement }) => {
    const triggers = [...canvasElement.querySelectorAll<SpTooltip>('sp-tooltip')].map(triggerOf);
    let at = -1;
    const go = (to: number) => { at = to; triggers[at].focus({ focusVisible: true } as FocusOptions); };
    return walk(canvasElement, () => go(at + 1), () => go(at - 1));
  },
};

export const MouseFocusDoesNotOpen: Story = {
  args: { openDelay: 5000 },
  play: async ({ canvasElement }) => {
    const host = hostOf(canvasElement);
    await ready(host);
    // A pointer press that focuses the trigger does not count as keyboard focus.
    await userEvent.click(triggerOf(host), { pointerEventsCheck: 0 });
    await sleep(200);
    await expect(isGone(host)).toBe(true);
  },
};

export const Placements: Story = {
  render: () => html`<div style="padding:5rem 12rem;display:grid;grid-template-columns:repeat(4,max-content);gap:5.5rem 7rem;justify-content:center">
    ${(['top', 'bottom', 'left', 'right', 'top-start', 'bottom-end', 'left-start', 'right-end'] as const).map(side => html`<sp-tooltip content=${side} placement=${side}><sp-button variant="secondary">${side}</sp-button></sp-tooltip>`)}
  </div>`,
  parameters: { layout: 'fullscreen' },
  play: async ({ canvasElement }) => {
    const hosts = [...canvasElement.querySelectorAll<SpTooltip>('sp-tooltip')];
    await ready(...hosts);
    const [top, bottom, left, right, topStart, bottomEnd, leftStart, rightEnd] = hosts;
    const measure = async (host: SpTooltip) => { await show(host); return { tip: contentOf(host).getBoundingClientRect(), trigger: triggerOf(host).getBoundingClientRect(), side: contentOf(host).getAttribute('data-side') }; };
    const t = await measure(top), b = await measure(bottom), l = await measure(left), r = await measure(right);
    await expect(t.tip.bottom).toBeLessThanOrEqual(t.trigger.top);
    await expect(b.tip.top).toBeGreaterThanOrEqual(b.trigger.bottom);
    await expect(l.tip.right).toBeLessThanOrEqual(l.trigger.left);
    await expect(r.tip.left).toBeGreaterThanOrEqual(r.trigger.right);
    // The gap is the offset, 4px by default.
    await expect(Math.abs(t.trigger.top - t.tip.bottom - 4)).toBeLessThan(1.5);
    await expect(Math.abs(r.tip.left - r.trigger.right - 4)).toBeLessThan(1.5);
    // `-start` lines up with the start edge of the trigger and `-end` with the end edge.
    const ts = await measure(topStart), be = await measure(bottomEnd), ls = await measure(leftStart), re = await measure(rightEnd);
    await expect(Math.abs(ts.tip.left - ts.trigger.left)).toBeLessThan(1.5);
    await expect(Math.abs(be.tip.right - be.trigger.right)).toBeLessThan(1.5);
    await expect(Math.abs(ls.tip.top - ls.trigger.top)).toBeLessThan(1.5);
    await expect(Math.abs(re.tip.bottom - re.trigger.bottom)).toBeLessThan(1.5);
    await expect([t.side, b.side, l.side, r.side, ts.side, be.side, ls.side, re.side]).toEqual(['top', 'bottom', 'left', 'right', 'top', 'bottom', 'left', 'right']);
    // Opening another one closes the one before it, and the property follows without an event.
    await expect(rightEnd.open).toBe(true);
    await expect(leftStart.open).toBe(false);
    await expect(isGone(leftStart)).toBe(true);
  },
};

export const Arrow: Story = {
  render: () => html`<div style="padding:5rem 12rem;display:grid;grid-template-columns:repeat(4,max-content);gap:5.5rem 7rem;justify-content:center">
    ${(['top', 'bottom', 'left', 'right'] as const).map(side => html`<sp-tooltip arrow content=${side} placement=${side}><sp-button variant="secondary">${side}</sp-button></sp-tooltip>`)}
  </div>`,
  play: async ({ canvasElement }) => {
    const hosts = [...canvasElement.querySelectorAll<SpTooltip>('sp-tooltip')];
    await ready(...hosts);
    const check = async (host: SpTooltip, axis: 'x' | 'y') => {
      await show(host);
      await waitFor(() => expect(arrowOf(host)?.getAttribute('data-side')).toBe(host.placement));
      const arrow = arrowOf(host)!.getBoundingClientRect(), tip = contentOf(host).getBoundingClientRect(), trigger = triggerOf(host).getBoundingClientRect();
      await expect(arrow.width).toBeGreaterThan(0);
      await expect(getComputedStyle(arrowOf(host)!, '::before').backgroundColor).toBe(getComputedStyle(contentOf(host)).backgroundColor);
      // The arrow points at the middle of the trigger.
      if (axis === 'x') await expect(Math.abs(arrow.left + arrow.width / 2 - (trigger.left + trigger.width / 2))).toBeLessThan(2);
      else await expect(Math.abs(arrow.top + arrow.height / 2 - (trigger.top + trigger.height / 2))).toBeLessThan(2);
      return { arrow, tip, trigger };
    };
    const [top, bottom, left, right] = hosts;
    // The arrow is centered on the edge it sits on.
    const t = await check(top, 'x'); await expect(Math.abs(t.arrow.top + t.arrow.height / 2 - t.tip.bottom)).toBeLessThan(1.5);
    const b = await check(bottom, 'x'); await expect(Math.abs(b.arrow.top + b.arrow.height / 2 - b.tip.top)).toBeLessThan(1.5);
    const l = await check(left, 'y'); await expect(Math.abs(l.arrow.left + l.arrow.width / 2 - l.tip.right)).toBeLessThan(1.5);
    const r = await check(right, 'y'); await expect(Math.abs(r.arrow.left + r.arrow.width / 2 - r.tip.left)).toBeLessThan(1.5);
    // The arrow's tip is the offset (4px) from the trigger, so the body sits 4px further out than the arrow base.
    await expect(Math.abs(t.trigger.top - (t.tip.bottom + 4) - 4)).toBeLessThan(1.5);
  },
};

export const FlipAndShift: Story = {
  parameters: { layout: 'fullscreen' },
  render: () => html`<div style="position:fixed;inset:0">
    <div style="position:absolute;inset-block-start:0;inset-inline-start:50%"><sp-tooltip id="top-edge" content="Opens below because there is no room above" placement="top"><sp-button>Top edge</sp-button></sp-tooltip></div>
    <div style="position:absolute;inset-block-end:0;inset-inline-start:50%"><sp-tooltip id="bottom-edge" content="Opens above because there is no room below" placement="bottom"><sp-button>Bottom edge</sp-button></sp-tooltip></div>
    <div style="position:absolute;inset-block-start:40%;inset-inline-start:0"><sp-tooltip id="left-edge" content="Opens to the right of the trigger" placement="left"><sp-button>Left edge</sp-button></sp-tooltip></div>
    <div style="position:absolute;inset-block-start:25%;inset-inline-start:0"><sp-tooltip id="shifted" content="A long label shifts along the trigger to stay on screen" placement="top"><sp-button>Shift</sp-button></sp-tooltip></div>
  </div>`,
  play: async ({ canvasElement }) => {
    const get = (id: string) => hostOf(canvasElement, `#${id}`);
    const [topEdge, bottomEdge, leftEdge, shifted] = ['top-edge', 'bottom-edge', 'left-edge', 'shifted'].map(get);
    await ready(topEdge, bottomEdge, leftEdge, shifted);
    const inWindow = async (host: SpTooltip) => {
      const box = contentOf(host).getBoundingClientRect();
      await expect(box.left).toBeGreaterThanOrEqual(7.5);
      await expect(box.top).toBeGreaterThanOrEqual(-0.5);
      await expect(box.right).toBeLessThanOrEqual(window.innerWidth - 7.5);
      await expect(box.bottom).toBeLessThanOrEqual(window.innerHeight + 0.5);
    };
    // Placement top without room above flips to the bottom, and the reverse.
    await show(topEdge);
    await waitFor(() => expect(contentOf(topEdge).getAttribute('data-side')).toBe('bottom'));
    await expect(contentOf(topEdge).getBoundingClientRect().top).toBeGreaterThanOrEqual(triggerOf(topEdge).getBoundingClientRect().bottom);
    await inWindow(topEdge);
    await show(bottomEdge);
    await waitFor(() => expect(contentOf(bottomEdge).getAttribute('data-side')).toBe('top'));
    await expect(contentOf(bottomEdge).getBoundingClientRect().bottom).toBeLessThanOrEqual(triggerOf(bottomEdge).getBoundingClientRect().top);
    await inWindow(bottomEdge);
    await show(leftEdge);
    await waitFor(() => expect(contentOf(leftEdge).getAttribute('data-side')).toBe('right'));
    await inWindow(leftEdge);
    // Shifted along the trigger: still on the trigger's side, kept 8px inside the window, not centered on it.
    await show(shifted);
    await inWindow(shifted);
    await expect(contentOf(shifted).getAttribute('data-side')).toBe('top');
    const tip = contentOf(shifted).getBoundingClientRect(), trigger = triggerOf(shifted).getBoundingClientRect();
    await expect(tip.left + tip.width / 2).toBeGreaterThan(trigger.left + trigger.width / 2);
  },
};

export const RightToLeft: Story = {
  render: () => html`<div dir="rtl" style="padding:5rem 14rem;display:grid;grid-template-columns:repeat(3,max-content);gap:6rem;justify-content:center">
    <sp-tooltip arrow content="start" placement="start"><sp-button variant="secondary">start</sp-button></sp-tooltip>
    <sp-tooltip content="end" placement="end"><sp-button variant="secondary">end</sp-button></sp-tooltip>
    <sp-tooltip content="top-start" placement="top-start"><sp-button variant="secondary">top-start</sp-button></sp-tooltip>
  </div>`,
  play: async ({ canvasElement }) => {
    const [start, end, topStart] = [...canvasElement.querySelectorAll<SpTooltip>('sp-tooltip')];
    await ready(start, end, topStart);
    // In right-to-left text the start side is the right.
    await show(start);
    await expect(contentOf(start).getBoundingClientRect().left).toBeGreaterThanOrEqual(triggerOf(start).getBoundingClientRect().right);
    // The arrow sits on the edge facing the trigger, which is the physical left of the start tooltip.
    await waitFor(() => expect(arrowOf(start)!.getAttribute('data-side')).toBe('right'));
    const arrow = arrowOf(start)!.getBoundingClientRect(), tip = contentOf(start).getBoundingClientRect();
    await expect(Math.abs(arrow.left + arrow.width / 2 - tip.left)).toBeLessThan(1.5);
    await show(end);
    await expect(contentOf(end).getBoundingClientRect().right).toBeLessThanOrEqual(triggerOf(end).getBoundingClientRect().left);
    // `-start` lines up with the right edge of the trigger.
    await show(topStart);
    await expect(Math.abs(contentOf(topStart).getBoundingClientRect().right - triggerOf(topStart).getBoundingClientRect().right)).toBeLessThan(1.5);
  },
};

export const Disabled: Story = {
  args: { disabled: true, openDelay: 0 },
  play: async ({ canvasElement, args }) => {
    const host = hostOf(canvasElement);
    await ready(host);
    focusTrigger(host);
    hoverTrigger(host);
    await sleep(300);
    await expect(isGone(host)).toBe(true);
    await expect(args.onOpenChange).not.toHaveBeenCalled();
    // A disabled tooltip leaves nothing behind on the trigger, and the trigger keeps working.
    await expect(triggerOf(host).hasAttribute('aria-describedby')).toBe(false);
    const press = fn();
    triggerOf(host).addEventListener('click', press);
    await userEvent.click(triggerOf(host), { pointerEventsCheck: 0 });
    await expect(press).toHaveBeenCalledTimes(1);
    // Turning it back on restores the description.
    host.disabled = false;
    await waitFor(() => expect(triggerOf(host).getAttribute('aria-describedby')).toBe(mirrorOf(host).id));
  },
};

export const DisabledAction: Story = {
  name: 'Disabled action (aria-disabled)',
  render: () => html`<div style=${pad}><sp-tooltip content="Add a title to publish" placement="right" open-delay="0"><button type="button" aria-disabled="true" style="font:inherit;padding:var(--sp-space-control-padding-y) var(--sp-space-control-padding-x)">Publish</button></sp-tooltip></div>`,
  play: async ({ canvasElement }) => {
    const host = hostOf(canvasElement);
    await ready(host);
    // A natively disabled button gets no focus or pointer events, so an unavailable action uses aria-disabled and stays reachable.
    await userEvent.tab();
    await expect(document.activeElement).toBe(triggerOf(host));
    await waitFor(() => expect(isShown(host)).toBe(true));
    await expect(triggerOf(host).getAttribute('aria-describedby')).toBe(mirrorOf(host).id);
  },
};

export const RichContent: Story = {
  render: () => html`<div style=${pad}><sp-tooltip open-delay="0">
    <sp-icon-button label="Save" variant="secondary">${iconNode('IconPlusMedium')}</sp-icon-button>
    <span slot="content" style="display:inline-flex;gap:var(--sp-space-control-gap);align-items:center">Save <sp-kbd keys="mod+s" size="sm"></sp-kbd></span>
  </sp-tooltip></div>`,
  play: async ({ canvasElement }) => {
    const host = hostOf(canvasElement);
    await ready(host);
    focusTrigger(host);
    await waitFor(() => expect(isShown(host)).toBe(true));
    const rich = host.querySelector<HTMLElement>('[slot="content"]')!;
    await expect(rich.getBoundingClientRect().width).toBeGreaterThan(0);
    await expect(rich.getBoundingClientRect().height).toBeGreaterThan(0);
    const kbd = host.querySelector<HTMLElement>('sp-kbd')!;
    await expect(kbd.getBoundingClientRect().width).toBeGreaterThan(0);
    const tip = contentOf(host).getBoundingClientRect(), box = kbd.getBoundingClientRect();
    await expect(box.left).toBeGreaterThanOrEqual(tip.left);
    await expect(box.right).toBeLessThanOrEqual(tip.right);
    // The description holds the spoken text of the shortcut too, not just the label.
    await waitFor(() => expect(mirrorOf(host).textContent).toMatch(/^Save\s+\S+/));
    await expect(mirrorOf(host).textContent!.length).toBeGreaterThan('Save'.length);
  },
};

export const Accessibility: Story = {
  render: () => html`<div style=${pad}><div style=${row}>
    <sp-tooltip content="Save your changes" open-delay="0"><button type="button">Save</button></sp-tooltip>
    <sp-tooltip content="Add a new item" open-delay="0"><sp-icon-button label="Add" variant="secondary">${iconNode('IconPlusMedium')}</sp-icon-button></sp-tooltip>
    <sp-tooltip content="Open the changelog" open-delay="0"><a href="#changelog">Changelog</a></sp-tooltip>
  </div></div>`,
  play: async ({ canvasElement }) => {
    const [native, icon, link] = [...canvasElement.querySelectorAll<SpTooltip>('sp-tooltip')];
    await ready(native, icon, link);
    for (const host of [native, icon, link]) {
      const mirror = mirrorOf(host);
      await expect(mirror.hidden).toBe(true);
      await expect(mirror.textContent).toBe(host.content);
      await expect(triggerOf(host).getAttribute('aria-describedby')).toBe(mirror.id);
      // The tooltip surface itself has the tooltip role, and never takes focus.
      await expect(contentOf(host).getAttribute('role')).toBe('tooltip');
      await expect(contentOf(host).hasAttribute('tabindex')).toBe(false);
    }
    // The native button and link resolve the description through the id; the button's own name is untouched.
    await expect(native.querySelector('button')).toHaveAccessibleDescription('Save your changes');
    await expect(native.querySelector('button')).toHaveAccessibleName('Save');
    await expect(link.querySelector('a')).toHaveAccessibleDescription('Open the changelog');
    // sp-icon-button keeps its button in its shadow root, so that button is described through element references.
    await waitFor(() => {
      const inner = icon.firstElementChild!.shadowRoot!.querySelector('button') as HTMLButtonElement & { ariaDescribedByElements?: Element[] };
      expect(inner.ariaDescribedByElements?.[0]).toBe(mirrorOf(icon));
      expect(inner.getAttribute('aria-label')).toBe('Add');
    });
    // Changing the text updates the description.
    native.content = 'Save and close';
    await waitFor(() => expect(mirrorOf(native).textContent).toBe('Save and close'));
    await expect(native.querySelector('button')).toHaveAccessibleDescription('Save and close');
    // The mirror is hidden, so the page is the same to a sighted user.
    await expect(mirrorOf(native).getBoundingClientRect().width).toBe(0);
  },
};

export const OpenProperty: Story = {
  render: () => html`<div style=${pad}><sp-tooltip content="Shown from script" ><sp-button variant="secondary">Controlled</sp-button></sp-tooltip></div>`,
  play: async ({ canvasElement }) => {
    const host = hostOf(canvasElement);
    await ready(host);
    const onChange = fn();
    host.addEventListener('sp-open-change', onChange);
    host.open = true;
    await waitFor(() => expect(isShown(host)).toBe(true));
    host.open = false;
    await waitFor(() => expect(isGone(host)).toBe(true));
    // Setting the property from script fires nothing.
    await expect(onChange).not.toHaveBeenCalled();
    // A person's action does, and the attribute follows.
    focusTrigger(host);
    await waitFor(() => expect(host.open).toBe(true));
    await expect(host.hasAttribute('open')).toBe(true);
    await expect(onChange).toHaveBeenCalledTimes(1);
  },
};

export const CancelableOpen: Story = {
  render: () => html`<div style=${pad}><sp-tooltip content="Never shown" open-delay="0" @sp-open-change=${(event: Event) => event.preventDefault()}><sp-button variant="secondary">Vetoed</sp-button></sp-tooltip></div>`,
  play: async ({ canvasElement }) => {
    const host = hostOf(canvasElement);
    await ready(host);
    const seen = fn();
    host.addEventListener('sp-open-change', seen);
    focusTrigger(host);
    await sleep(300);
    await expect(seen).toHaveBeenCalled();
    await expect(isGone(host)).toBe(true);
    await expect(host.open).toBe(false);
  },
};

export const Offset: Story = {
  args: { offset: 16, openDelay: 0 },
  play: async ({ canvasElement }) => {
    const host = hostOf(canvasElement);
    await ready(host);
    focusTrigger(host);
    await waitFor(() => expect(isShown(host)).toBe(true));
    const trigger = triggerOf(host).getBoundingClientRect(), tip = contentOf(host).getBoundingClientRect();
    await expect(Math.abs(trigger.top - tip.bottom - 16)).toBeLessThan(1.5);
    host.offset = 4;
    await waitFor(() => expect(Math.abs(triggerOf(host).getBoundingClientRect().top - contentOf(host).getBoundingClientRect().bottom - 4)).toBeLessThan(1.5));
  },
};

export const LongContent: Story = {
  args: { content: 'Tooltips stay short, but a longer sentence wraps at the maximum width instead of growing across the page, and stays readable.' },
  play: async ({ canvasElement }) => {
    const host = hostOf(canvasElement);
    await ready(host);
    host.open = true;
    await waitFor(() => expect(isShown(host)).toBe(true));
    const tip = contentOf(host).getBoundingClientRect();
    await expect(tip.width).toBeLessThanOrEqual(288.5);
    await expect(tip.height).toBeGreaterThan(40);
  },
};

export const Buttons: Story = {
  render: () => html`<div style=${pad}><div style=${row}>
    <sp-tooltip content="Create a new document" open-delay="0"><sp-button>New</sp-button></sp-tooltip>
    <sp-tooltip content="Delete forever" open-delay="0"><sp-button variant="danger">Delete</sp-button></sp-tooltip>
    <sp-tooltip content="Search" open-delay="0"><sp-icon-button label="Search" variant="ghost">${iconNode('IconPlusMedium')}</sp-icon-button></sp-tooltip>
  </div></div>`,
  play: async ({ canvasElement }) => {
    const hosts = [...canvasElement.querySelectorAll<SpTooltip>('sp-tooltip')];
    await ready(...hosts);
    focusTrigger(hosts[0]);
    await waitFor(() => expect(isShown(hosts[0])).toBe(true));
    focusTrigger(hosts[1]);
    await waitFor(() => expect(isShown(hosts[1])).toBe(true));
    await expect(isGone(hosts[0])).toBe(true);
    // The anchor hugs the trigger, so the tooltip is centered on the visible button.
    const trigger = hosts[1].firstElementChild!.getBoundingClientRect(), anchor = anchorOf(hosts[1]).getBoundingClientRect();
    await expect(Math.abs(trigger.width - anchor.width)).toBeLessThan(1.5);
    focusTrigger(hosts[2]);
    await waitFor(() => expect(isShown(hosts[2])).toBe(true));
  },
};

export const Styles: Story = {
  render: () => html`<div style="display:grid;grid-template-columns:repeat(4,max-content);gap:4rem 5rem;padding:4rem 6rem;justify-content:center">${(['Atlas', 'Selene', 'Helios', 'Ares'] as const).map(style => html`<section data-sp-mode-style=${style} style="display:grid;gap:var(--sp-space-stack-gap)"><sp-tooltip arrow content=${style + ' radius'} placement="bottom"><sp-button variant="secondary">${style}</sp-button></sp-tooltip></section>`)}</div>`,
  play: async ({ canvasElement }) => {
    const hosts = [...canvasElement.querySelectorAll<SpTooltip>('sp-tooltip')];
    await ready(...hosts);
    const radius = async (host: SpTooltip) => { await show(host); return parseFloat(getComputedStyle(contentOf(host)).borderTopLeftRadius); };
    // Style owns the corner radius: Ares is square and Helios the roundest.
    const [atlas, selene, helios, ares] = [await radius(hosts[0]), await radius(hosts[1]), await radius(hosts[2]), await radius(hosts[3])];
    await expect(ares).toBe(0);
    await expect(helios).toBeGreaterThan(selene);
    await expect(selene).toBeGreaterThan(atlas);
  },
};

export const Density: Story = {
  render: () => html`<div style="display:grid;grid-template-columns:repeat(2,max-content);gap:4rem 6rem;padding:4rem 8rem;justify-content:center">${(['Relaxed', 'Compact'] as const).map(density => html`<section data-sp-mode-density=${density}><sp-tooltip content=${density + ' density'} placement="bottom"><sp-button variant="secondary" size="sm">${density}</sp-button></sp-tooltip></section>`)}</div>`,
  play: async ({ canvasElement }) => {
    const hosts = [...canvasElement.querySelectorAll<SpTooltip>('sp-tooltip')];
    await ready(...hosts);
    for (const host of hosts) { await show(host); await expect(textOf(host).getBoundingClientRect().height).toBeGreaterThan(0); }
  },
};

export const ThemeContract: Story = {
  render: () => html`<section data-sp-mode-style="Helios" data-sp-mode-primary="Purple" data-sp-mode-color-scheme="Dark" data-sp-mode-contrast="High" data-sp-mode-density="Compact" dir="rtl" style="display:grid;gap:var(--sp-space-section-gap);padding:5rem 8rem;background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default);box-sizing:border-box">
    <p dir="ltr" style="margin:0">Helios, Compact, Dark, High contrast, RTL</p>
    <sp-tooltip arrow content="Inherited from the section" placement="bottom"><sp-button variant="secondary">Dark</sp-button></sp-tooltip>
    <div dir="ltr" data-sp-mode-style="Ares" data-sp-mode-density="Relaxed" data-sp-mode-color-scheme="Light" data-sp-mode-contrast="Normal" style="background:var(--sp-color-surface-default);padding:var(--sp-space-surface-padding) var(--sp-space-surface-padding) 4rem">
      <sp-tooltip content="Nested Ares, Light, LTR" placement="bottom"><sp-button variant="secondary">Light</sp-button></sp-tooltip>
    </div>
  </section>`,
  play: async ({ canvasElement }) => {
    const [dark, light] = [...canvasElement.querySelectorAll<SpTooltip>('sp-tooltip')];
    await ready(dark, light);
    // The tooltip is the inverse of its surroundings, so each stays readable in its own scheme.
    const colors = async (host: SpTooltip) => { await show(host); const style = getComputedStyle(contentOf(host)); return { bg: style.backgroundColor, fg: style.color, radius: style.borderTopLeftRadius }; };
    const d = await colors(dark), l = await colors(light);
    await expect(d.bg).not.toBe(l.bg);
    await expect(d.bg).not.toBe(d.fg);
    await expect(l.bg).not.toBe(l.fg);
    await expect(l.radius).toBe('0px');
    await expect(d.radius).not.toBe('0px');
  },
};

export const ReducedMotion: Story = {
  args: { openDelay: 0 },
  play: async ({ canvasElement }) => {
    const host = hostOf(canvasElement);
    await ready(host);
    // The open and close transition runs on the Motion fast duration and fades and scales from the trigger.
    const style = getComputedStyle(contentOf(host));
    await expect(style.transitionProperty).toContain('opacity');
    await expect(style.transitionProperty).toContain('scale');
    await expect(parseFloat(style.transitionDuration)).toBeGreaterThan(0);
    await expect(style.transformOrigin).not.toBe('');
  },
};
