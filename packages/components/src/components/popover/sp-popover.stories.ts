import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import './define.js';
import '../button/define.js';
import '../input/define.js';
import type { SpPopover, PopoverPlacement, PopoverOpenChangeDetail } from './sp-popover.js';

type Args = { placement: PopoverPlacement; offset: number; arrow: boolean; modal: boolean; ignoreOutsidePress: boolean; ignoreEscape: boolean; label: string; onOpenChange: (event: Event) => void };

const meta: Meta<Args> = {
  title: 'Components/Popover', component: 'sp-popover',
  args: { placement: 'bottom', offset: 8, arrow: false, modal: false, ignoreOutsidePress: false, ignoreEscape: false, label: 'Share this document', onOpenChange: fn() },
  argTypes: {
    placement: { control: 'select', options: ['top', 'top-start', 'top-end', 'bottom', 'bottom-start', 'bottom-end', 'left', 'left-start', 'left-end', 'right', 'right-start', 'right-end', 'start', 'end'] },
    offset: { control: { type: 'number', min: 0, max: 48 } },
    onOpenChange: { table: { disable: true } },
  },
  render: a => html`<div style=${stage}><sp-popover placement=${a.placement} offset=${a.offset} ?arrow=${a.arrow} ?modal=${a.modal} ?ignore-outside-press=${a.ignoreOutsidePress} ?ignore-escape=${a.ignoreEscape} label=${a.label} @sp-open-change=${a.onOpenChange}>${share}</sp-popover></div>`,
  parameters: { layout: 'fullscreen', docs: { description: { component: 'A click-triggered panel anchored to its trigger, for arbitrary interactive content, on ui-sdk Popover. The whole ui-popover tree renders in the shadow root; the default slot is the trigger and the `content` slot is the panel. ui-sdk owns the top layer, anchor positioning (flip and shift near the viewport edges), focus entry, and dismissal. Focus moves into the panel on open and returns to the trigger on close. The panel is a dialog named by `label`; the trigger control carries `aria-haspopup` and `aria-expanded`. `sp-open-change` fires, cancelable, for every person-driven change with a `reason`; setting `open` from script fires nothing. Put `data-popover-close` on any slotted element to close on press. `modal` makes the page inert, locks scrolling and wraps Tab. Style sets the panel shape and shadow, color roles follow scheme, contrast and hue, and layout mirrors in right-to-left. Because the popover keeps the page usable, `ignore-outside-press` and `ignore-escape` (the inverse of close-on-outside-press and close-on-escape, so every boolean defaults to false) keep it open for those two reasons.' } } },
};
export default meta;
type Story = StoryObj<Args>;

const stage = 'display:grid;place-items:center;min-block-size:520px;padding:var(--sp-space-section-gap)';
const share = html`
  <sp-button>Share</sp-button>
  <div slot="content" style="display:grid;gap:var(--sp-space-stack-gap)">
    <strong>Share this document</strong>
    <span>Anyone with the link can view it.</span>
    <div style="display:flex;gap:var(--sp-space-control-gap);justify-content:flex-end">
      <sp-button variant="secondary" data-popover-close>Cancel</sp-button>
      <sp-button data-popover-close>Copy link</sp-button>
    </div>
  </div>`;

const pop = (root: Element, selector = 'sp-popover') => root.querySelector<SpPopover>(selector)!;
const panelOf = (host: SpPopover) => host.shadowRoot!.querySelector<HTMLElement>('ui-popover-content')!;
const arrowOf = (host: SpPopover) => host.shadowRoot!.querySelector<HTMLElement>('ui-popover-arrow');
const triggerEl = (host: SpPopover) => host.querySelector<HTMLElement>(':scope > :not([slot])')!;
const controlOf = (host: SpPopover) => triggerEl(host).shadowRoot?.querySelector<HTMLElement>('button') ?? triggerEl(host);
const rect = (el: Element) => el.getBoundingClientRect();
const where = () => { let a: Element | null = document.activeElement; while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement; return a; };
const sleep = (ms = 60) => new Promise(resolve => setTimeout(resolve, ms));

/** A box that has size, is rendered, and is not faded out. */
const isShown = (el: Element) => { const r = rect(el); const style = getComputedStyle(el); return r.width > 0 && r.height > 0 && style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > 0.99; };
/** The panel is open, painted, and its slotted content has a real box inside it. */
const panelShown = (host: SpPopover) => {
  const panel = panelOf(host);
  if (!panel.matches(':popover-open') || !isShown(panel)) return false;
  const slotted = [...host.querySelectorAll<HTMLElement>(':scope > [slot="content"]')];
  const p = rect(panel);
  return slotted.length > 0 && slotted.every(el => { const r = rect(el); return isShown(el) && r.left >= p.left - 1 && r.right <= p.right + 1 && r.top >= p.top - 1 && r.bottom <= p.bottom + 1; });
};
const panelHidden = (host: SpPopover) => !panelOf(host).matches(':popover-open') && rect(panelOf(host)).width === 0;
const ready = async (host: SpPopover) => {
  await host.updateComplete;
  await waitFor(() => expect(panelOf(host).getAttribute('data-slot')).toBe('popover-content'));
  await waitFor(() => expect(controlOf(host).getAttribute('aria-haspopup')).toBe('dialog'));
};
const open = async (host: SpPopover) => { await userEvent.click(controlOf(host)); await waitFor(() => expect(panelShown(host)).toBe(true)); };
const closed = (host: SpPopover) => waitFor(() => expect(panelHidden(host)).toBe(true));
const inContent = (host: SpPopover, node: Element | null) => !!node && !!host.querySelector(':scope > [slot="content"]')?.contains(node);

export const Playground: Story = {
  play: async ({ canvasElement, args }) => {
    const host = pop(canvasElement);
    await ready(host);
    await expect(panelHidden(host)).toBe(true);
    await open(host);
    await expect(host.open).toBe(true);
    await expect(args.onOpenChange).toHaveBeenCalledTimes(1);
    await expect((args.onOpenChange as ReturnType<typeof fn>).mock.calls[0][0].detail).toMatchObject({ open: true, reason: 'trigger-press' });
    await userEvent.click(host.querySelector('[data-popover-close]')!.shadowRoot!.querySelector('button')!);
    await closed(host);
    await expect(host.open).toBe(false);
    await expect((args.onOpenChange as ReturnType<typeof fn>).mock.calls[1][0].detail).toMatchObject({ open: false, reason: 'close-press' });
  },
};

export const Aria: Story = {
  render: () => html`<div style=${stage}><sp-popover label="Share this document">${share}</sp-popover></div>`,
  play: async ({ canvasElement }) => {
    const host = pop(canvasElement);
    await ready(host);
    const control = controlOf(host);
    const panel = panelOf(host);
    await expect(control.getAttribute('aria-haspopup')).toBe('dialog');
    await expect(control.getAttribute('aria-expanded')).toBe('false');
    // ui-sdk writes its trigger attributes on a wrapper that is not a control; they are moved to the real control.
    const wrapper = host.shadowRoot!.querySelector('[part="trigger"]')!;
    await expect(wrapper.hasAttribute('aria-expanded')).toBe(false);
    await expect(wrapper.hasAttribute('aria-haspopup')).toBe(false);
    await open(host);
    await expect(control.getAttribute('aria-expanded')).toBe('true');
    await expect(panel.getAttribute('role')).toBe('dialog');
    // The label names the dialog through a hidden title ui-sdk points aria-labelledby at.
    const name = panel.getAttribute('aria-labelledby')!;
    await expect(host.shadowRoot!.getElementById(name)?.textContent?.trim()).toBe('Share this document');
    // A reference from the trigger cannot point into this shadow root, so aria-controls names the slotted content the panel renders.
    const controlled = (control as HTMLElement & { ariaControlsElements: Element[] | null }).ariaControlsElements;
    await expect(controlled?.length).toBe(1);
    await expect(controlled![0]).toBe(host.querySelector('[slot="content"]'));
    await userEvent.keyboard('{Escape}');
    await closed(host);
    await expect(control.getAttribute('aria-expanded')).toBe('false');
    await expect(control.hasAttribute('aria-controls')).toBe(false);
  },
};

export const Placements: Story = {
  render: () => html`<div style="display:grid;place-items:center;min-block-size:560px;padding:var(--sp-space-section-gap)"><sp-popover label="Placement" offset="8">${share}</sp-popover></div>`,
  play: async ({ canvasElement }) => {
    const host = pop(canvasElement);
    await ready(host);
    const cases: [PopoverPlacement, string, string][] = [
      ['bottom', 'bottom', 'center'], ['bottom-start', 'bottom', 'start'], ['bottom-end', 'bottom', 'end'],
      ['top', 'top', 'center'], ['top-start', 'top', 'start'], ['top-end', 'top', 'end'],
      ['left', 'left', 'center'], ['left-start', 'left', 'start'], ['left-end', 'left', 'end'],
      ['right', 'right', 'center'], ['right-start', 'right', 'start'], ['right-end', 'right', 'end'],
    ];
    for (const [placement, side, align] of cases) {
      host.placement = placement;
      await host.updateComplete;
      await open(host);
      const panel = panelOf(host);
      await expect(panel.dataset.side).toBe(side);
      await expect(panel.dataset.align).toBe(align);
      const t = rect(triggerEl(host)); const p = rect(panel);
      const near = (a: number, b: number) => Math.abs(a - b) <= 1.5;
      // The gap is the offset, and the panel sits on the requested side.
      if (side === 'bottom') await expect(near(p.top - t.bottom, 8)).toBe(true);
      if (side === 'top') await expect(near(t.top - p.bottom, 8)).toBe(true);
      if (side === 'right') await expect(near(p.left - t.right, 8)).toBe(true);
      if (side === 'left') await expect(near(t.left - p.right, 8)).toBe(true);
      // Along the edge it is centered, or lined up with the start or end.
      if (side === 'top' || side === 'bottom') {
        if (align === 'center') await expect(near(p.left + p.width / 2, t.left + t.width / 2)).toBe(true);
        if (align === 'start') await expect(near(p.left, t.left)).toBe(true);
        if (align === 'end') await expect(near(p.right, t.right)).toBe(true);
      } else {
        if (align === 'center') await expect(near(p.top + p.height / 2, t.top + t.height / 2)).toBe(true);
        if (align === 'start') await expect(near(p.top, t.top)).toBe(true);
        if (align === 'end') await expect(near(p.bottom, t.bottom)).toBe(true);
      }
      await userEvent.keyboard('{Escape}');
      await closed(host);
    }
  },
};

export const Offset: Story = {
  render: () => html`<div style=${stage}><sp-popover label="Offset" offset="24">${share}</sp-popover></div>`,
  play: async ({ canvasElement }) => {
    const host = pop(canvasElement);
    await ready(host);
    await open(host);
    await expect(Math.abs(rect(panelOf(host)).top - rect(triggerEl(host)).bottom - 24)).toBeLessThanOrEqual(1.5);
  },
};

export const Arrow: Story = {
  render: () => html`<div style="display:grid;place-items:center;min-block-size:560px;padding:var(--sp-space-section-gap)"><sp-popover label="Arrow" arrow offset="12">${share}</sp-popover></div>`,
  play: async ({ canvasElement }) => {
    const host = pop(canvasElement);
    await ready(host);
    for (const side of ['bottom', 'top', 'right', 'left'] as const) {
      host.placement = side;
      await host.updateComplete;
      await open(host);
      const arrow = arrowOf(host)!;
      await expect(arrow.dataset.side).toBe(side);
      await expect(isShown(arrow)).toBe(true);
      const a = rect(arrow); const p = rect(panelOf(host)); const t = rect(triggerEl(host));
      // The point sits on the panel edge nearest the trigger and lines up with the middle of the trigger.
      if (side === 'bottom') { await expect(Math.abs(a.top + a.height / 2 - p.top)).toBeLessThanOrEqual(2); await expect(Math.abs(a.left + a.width / 2 - (t.left + t.width / 2))).toBeLessThanOrEqual(2); }
      if (side === 'top') { await expect(Math.abs(a.top + a.height / 2 - p.bottom)).toBeLessThanOrEqual(2); await expect(Math.abs(a.left + a.width / 2 - (t.left + t.width / 2))).toBeLessThanOrEqual(2); }
      if (side === 'right') { await expect(Math.abs(a.left + a.width / 2 - p.left)).toBeLessThanOrEqual(2); await expect(Math.abs(a.top + a.height / 2 - (t.top + t.height / 2))).toBeLessThanOrEqual(2); }
      if (side === 'left') { await expect(Math.abs(a.left + a.width / 2 - p.right)).toBeLessThanOrEqual(2); await expect(Math.abs(a.top + a.height / 2 - (t.top + t.height / 2))).toBeLessThanOrEqual(2); }
      await userEvent.keyboard('{Escape}');
      await closed(host);
    }
  },
};

const edge = (id: string, label: string, position: string, placement: PopoverPlacement = 'bottom') => html`<sp-popover id=${id} label=${label} arrow placement=${placement} style="position:absolute;${position}"><sp-button>${label}</sp-button><div slot="content">${label} panel <sp-button data-popover-close variant="secondary">Done</sp-button></div></sp-popover>`;
export const FlipAndShift: Story = {
  parameters: { layout: 'fullscreen' },
  render: () => html`<div style="position:fixed;inset:0">
    ${edge('bottom-edge', 'Bottom edge', 'inset-block-end:4px;inset-inline-start:40%')}
    ${edge('right-edge', 'Right edge', 'inset-block-start:80px;inset-inline-end:4px')}
    ${edge('left-edge', 'Left edge', 'inset-block-start:200px;inset-inline-start:4px')}
    ${edge('side-edge', 'Right placement at edge', 'inset-block-start:320px;inset-inline-end:24px', 'right')}
  </div>`,
  play: async ({ canvasElement }) => {
    const inView = (el: Element) => { const r = rect(el); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; };
    const find = (id: string) => canvasElement.querySelector<SpPopover>('#' + id)!;
    for (const id of ['bottom-edge', 'right-edge', 'left-edge', 'side-edge']) await ready(find(id));
    // Below a trigger at the bottom of the window there is no room, so it flips above.
    const a = find('bottom-edge'); await open(a);
    await expect(panelOf(a).dataset.side).toBe('top');
    await expect(rect(panelOf(a)).bottom).toBeLessThanOrEqual(rect(triggerEl(a)).top);
    await expect(inView(panelOf(a))).toBe(true);
    await userEvent.keyboard('{Escape}'); await closed(a);
    // A centered panel under a trigger at the right edge would overflow, so it shifts left and the arrow still points at the trigger.
    const b = find('right-edge'); await open(b);
    await expect(inView(panelOf(b))).toBe(true);
    await expect(rect(panelOf(b)).right).toBeLessThan(innerWidth + 0.5);
    const ba = rect(arrowOf(b)!); const bt = rect(triggerEl(b));
    await expect(Math.abs(ba.left + ba.width / 2 - (bt.left + bt.width / 2))).toBeLessThanOrEqual(2);
    await userEvent.keyboard('{Escape}'); await closed(b);
    const c = find('left-edge'); await open(c);
    await expect(inView(panelOf(c))).toBe(true);
    await userEvent.keyboard('{Escape}'); await closed(c);
    // A right placement with no room on the right flips to the left.
    const d = find('side-edge'); await open(d);
    await expect(panelOf(d).dataset.side).toBe('left');
    await expect(arrowOf(d)!.dataset.side).toBe('left');
    await expect(inView(panelOf(d))).toBe(true);
  },
};

const fields = html`
  <sp-button>Edit profile</sp-button>
  <form slot="content" style="display:grid;gap:var(--sp-space-stack-gap)" @submit=${(e: Event) => e.preventDefault()}>
    <sp-input label="Display name" value="Hollis Grant"></sp-input>
    <div style="display:flex;gap:var(--sp-space-control-gap);justify-content:flex-end">
      <sp-button type="button" variant="secondary" data-popover-close>Cancel</sp-button>
      <sp-button type="button" data-popover-close>Save</sp-button>
    </div>
  </form>`;

const native = html`
  <sp-button>Rename</sp-button>
  <div slot="content" style="display:grid;gap:var(--sp-space-stack-gap)">
    <input id="field" aria-label="Name" value="Q3 roadmap.pdf" />
    <div style="display:flex;gap:var(--sp-space-control-gap);justify-content:flex-end">
      <button id="cancel" type="button" data-popover-close>Cancel</button>
      <button id="save" type="button" data-popover-close>Save</button>
    </div>
  </div>`;

export const FocusManagement: Story = {
  render: () => html`<div style=${stage}><button id="before">Before</button><sp-popover label="Rename file">${native}</sp-popover><button id="after">After</button></div>`,
  play: async ({ canvasElement }) => {
    const host = pop(canvasElement);
    await ready(host);
    const control = controlOf(host);
    const field = canvasElement.querySelector<HTMLInputElement>('#field')!;
    const after = canvasElement.querySelector<HTMLButtonElement>('#after')!;
    // Focus moves into the panel, onto the first field.
    await open(host);
    await waitFor(() => expect(where()).toBe(field));
    // Escape closes and focus goes back to the trigger.
    await userEvent.keyboard('{Escape}'); await closed(host);
    await waitFor(() => expect(where()).toBe(control));
    // Pressing a closer inside returns focus to the trigger too.
    await open(host);
    await userEvent.click(canvasElement.querySelector('#save')!);
    await closed(host);
    await waitFor(() => expect(where()).toBe(control));
    // A press on empty page returns focus to the trigger.
    await open(host);
    await userEvent.click(document.body);
    await closed(host);
    await waitFor(() => expect(where()).toBe(control));
    // A press on another control closes it and leaves focus on that control.
    await open(host);
    await userEvent.click(after); await closed(host);
    await expect(where()).toBe(after);
    // Tab out of the last control closes it and moves on.
    await open(host);
    canvasElement.querySelector<HTMLElement>('#save')!.focus();
    await userEvent.tab();
    await closed(host);
    await expect(where()).toBe(after);
    // Shift+Tab out of the first control closes it and returns to the trigger.
    await open(host);
    await waitFor(() => expect(where()).toBe(field));
    await userEvent.tab({ shift: true });
    await closed(host);
    await waitFor(() => expect(where()).toBe(control));
  },
};

export const Dismissal: Story = {
  render: () => html`<div style=${stage}><button id="outside">Outside</button><sp-popover label="Dismissal">${share}</sp-popover></div>`,
  play: async ({ canvasElement }) => {
    const host = pop(canvasElement);
    await ready(host);
    const reasons: string[] = [];
    host.addEventListener('sp-open-change', e => reasons.push(`${(e as CustomEvent<PopoverOpenChangeDetail>).detail.open}:${(e as CustomEvent<PopoverOpenChangeDetail>).detail.reason}`));
    await open(host);
    // Pressing inside keeps it open.
    await userEvent.click(host.querySelector('strong')!);
    await sleep(); await expect(host.open).toBe(true);
    await userEvent.click(canvasElement.querySelector('#outside')!);
    await closed(host);
    await open(host);
    await userEvent.keyboard('{Escape}'); await closed(host);
    // A second press on the trigger closes it.
    await open(host);
    await userEvent.click(controlOf(host)); await closed(host);
    await expect(reasons).toEqual(['true:trigger-press', 'false:outside-press', 'true:trigger-press', 'false:escape-key', 'true:trigger-press', 'false:trigger-press']);
  },
};

export const IgnoreOutsidePress: Story = {
  render: () => html`<div style=${stage}><button id="outside">Outside</button><sp-popover label="Keep" ignore-outside-press>${share}</sp-popover></div>`,
  play: async ({ canvasElement }) => {
    const host = pop(canvasElement);
    await ready(host);
    const heard = fn(); host.addEventListener('sp-open-change', heard);
    await open(host);
    heard.mockClear();
    await userEvent.click(canvasElement.querySelector('#outside')!);
    await sleep(250);
    await expect(host.open).toBe(true);
    await expect(panelShown(host)).toBe(true);
    // Escape and the closers still work, and the ignored press fired nothing.
    await expect(heard).not.toHaveBeenCalled();
    await userEvent.keyboard('{Escape}'); await closed(host);
  },
};

export const IgnoreEscape: Story = {
  render: () => html`<div style=${stage}><button id="outside">Outside</button><sp-popover label="Keep" ignore-escape>${share}</sp-popover></div>`,
  play: async ({ canvasElement }) => {
    const host = pop(canvasElement);
    await ready(host);
    const heard = fn(); host.addEventListener('sp-open-change', heard);
    await open(host);
    heard.mockClear();
    await userEvent.keyboard('{Escape}');
    await sleep(250);
    await expect(host.open).toBe(true);
    await expect(panelShown(host)).toBe(true);
    await expect(heard).not.toHaveBeenCalled();
    await userEvent.click(canvasElement.querySelector('#outside')!); await closed(host);
  },
};

export const CancelableEvent: Story = {
  render: () => html`<div style=${stage}><sp-popover label="Unsaved changes">${fields}</sp-popover></div>`,
  play: async ({ canvasElement }) => {
    const host = pop(canvasElement);
    await ready(host);
    let dirty = true;
    const seen: PopoverOpenChangeDetail[] = [];
    host.addEventListener('sp-open-change', e => { const detail = (e as CustomEvent<PopoverOpenChangeDetail>).detail; seen.push(detail); if (!detail.open && dirty) e.preventDefault(); });
    await open(host);
    // A vetoed close leaves the popover open and in sync.
    await userEvent.keyboard('{Escape}'); await sleep(250);
    await expect(host.open).toBe(true);
    await expect(panelShown(host)).toBe(true);
    await userEvent.click(host.querySelector('[data-popover-close]')!.shadowRoot!.querySelector('button')!); await sleep(250);
    await expect(host.open).toBe(true);
    await expect(seen.map(d => d.reason)).toEqual(['trigger-press', 'escape-key', 'close-press']);
    dirty = false;
    await userEvent.keyboard('{Escape}'); await closed(host);
    await expect(host.open).toBe(false);
    // Setting `open` from script fires nothing, in either direction.
    const count = seen.length;
    host.open = true; await waitFor(() => expect(panelShown(host)).toBe(true));
    host.open = false; await closed(host);
    await expect(seen.length).toBe(count);
  },
};

export const Events: Story = {
  render: () => html`<div style=${stage}><sp-popover label="Events">${share}</sp-popover></div>`,
  play: async ({ canvasElement }) => {
    const host = pop(canvasElement);
    await ready(host);
    const heard = fn(); document.addEventListener('sp-open-change', heard);
    try {
      await open(host);
      const event = heard.mock.calls[0][0] as CustomEvent<PopoverOpenChangeDetail>;
      // It bubbles out of the shadow root and can be canceled.
      await expect(event.target).toBe(host);
      await expect(event.bubbles).toBe(true);
      await expect(event.composed).toBe(true);
      await expect(event.cancelable).toBe(true);
      await expect(event.detail.event).toBeInstanceOf(Event);
      // The ui-sdk event names never leave the element.
      const leaked = fn(); document.addEventListener('openchange', leaked);
      await userEvent.keyboard('{Escape}'); await closed(host);
      document.removeEventListener('openchange', leaked);
      await expect(leaked).not.toHaveBeenCalled();
    } finally { document.removeEventListener('sp-open-change', heard); }
  },
};

export const Modal: Story = {
  render: () => html`<div style=${stage}><button id="page">Page control</button><sp-popover label="Confirm" modal>
    <sp-button>Review</sp-button>
    <div slot="content" style="display:grid;gap:var(--sp-space-stack-gap)"><span>Tab stays inside this panel.</span><div style="display:flex;gap:var(--sp-space-control-gap)"><button id="m1" type="button">First</button><sp-button id="m2" variant="secondary">Middle</sp-button><button id="m3" type="button" data-popover-close>Last</button></div></div>
  </sp-popover></div>`,
  play: async ({ canvasElement }) => {
    const host = pop(canvasElement);
    await ready(host);
    await open(host);
    const page = canvasElement.querySelector<HTMLElement>('#page')!;
    // The rest of the page is inert while it is open.
    await waitFor(() => expect(!!page.closest('[inert]') || page.inert).toBe(true));
    const m1 = canvasElement.querySelector<HTMLElement>('#m1')!;
    const m3 = canvasElement.querySelector<HTMLElement>('#m3')!;
    await waitFor(() => expect(where()).toBe(m1));
    // Tab from the last control wraps to the first, and Shift+Tab from the first wraps to the last.
    m3.focus();
    await userEvent.tab(); await expect(where()).toBe(m1);
    await userEvent.tab({ shift: true }); await expect(where()).toBe(m3);
    await expect(host.open).toBe(true);
    await userEvent.keyboard('{Escape}'); await closed(host);
    await waitFor(() => expect(where()).toBe(controlOf(host)));
    await waitFor(() => expect(!!page.closest('[inert]') || page.inert).toBe(false));
    // An outside press only closes it.
    await open(host);
    await userEvent.click(document.body); await closed(host);
    await expect(host.open).toBe(false);
    await waitFor(() => expect(!!page.closest('[inert]') || page.inert).toBe(false));
  },
};

export const ClosePress: Story = {
  render: () => html`<div style=${stage}><sp-popover label="Close targets"><sp-button>Open</sp-button><div slot="content" style="display:grid;gap:var(--sp-space-control-gap)"><button id="native" type="button" data-popover-close>Native closer</button><span id="deep"><span data-popover-close id="inner"><b>Nested closer</b></span></span><button id="plain" type="button">Stays open</button></div></sp-popover></div>`,
  play: async ({ canvasElement }) => {
    const host = pop(canvasElement);
    await ready(host);
    const reasons: string[] = [];
    host.addEventListener('sp-open-change', e => reasons.push((e as CustomEvent<PopoverOpenChangeDetail>).detail.reason));
    await open(host);
    await userEvent.click(canvasElement.querySelector('#plain')!); await sleep(); await expect(host.open).toBe(true);
    await userEvent.click(canvasElement.querySelector('#native')!); await closed(host);
    await open(host);
    await userEvent.click(canvasElement.querySelector('#inner b')!); await closed(host);
    await expect(reasons).toEqual(['trigger-press', 'close-press', 'trigger-press', 'close-press']);
    await waitFor(() => expect(where()).toBe(controlOf(host)));
  },
};

export const Form: Story = {
  render: () => html`<div style=${stage}><sp-popover label="Edit profile">${fields}</sp-popover></div>`,
  play: async ({ canvasElement }) => {
    const host = pop(canvasElement);
    await ready(host);
    await open(host);
    const input = host.querySelector('sp-input')!.shadowRoot!.querySelector('input')!;
    await waitFor(() => expect(where()).toBe(input));
    input.select();
    await userEvent.type(input, 'Casey Lin', { skipClick: true });
    // Typing and pressing inside never dismiss it.
    await expect(host.open).toBe(true);
    await expect(host.querySelector('sp-input')!.value).toBe('Casey Lin');
    await userEvent.click(host.querySelector('sp-button[data-popover-close]:last-of-type')!.shadowRoot!.querySelector('button')!);
    await closed(host);
    await expect(host.querySelector('sp-input')!.value).toBe('Casey Lin');
  },
};

const long = html`
  <sp-button>Activity</sp-button>
  <div slot="content" style="display:grid;gap:var(--sp-space-stack-gap)">
    ${Array.from({ length: 40 }, (_, i) => html`<span>Entry ${i + 1}: project updated</span>`)}
    <sp-button data-popover-close>Close</sp-button>
  </div>`;
export const LongContent: Story = {
  parameters: { layout: 'fullscreen' },
  render: () => html`<div style="position:fixed;inset:0;display:grid;place-items:center"><sp-popover label="Activity" arrow>${long}</sp-popover></div>`,
  play: async ({ canvasElement }) => {
    const host = pop(canvasElement);
    await ready(host);
    await userEvent.click(controlOf(host));
    await waitFor(() => expect(isShown(panelOf(host))).toBe(true));
    const panel = panelOf(host);
    // It never grows past the window, and the content scrolls inside it.
    await expect(rect(panel).height).toBeLessThanOrEqual(innerHeight);
    await expect(rect(panel).top).toBeGreaterThanOrEqual(0);
    const body = host.shadowRoot!.querySelector<HTMLElement>('.body')!;
    await expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
    await expect(getComputedStyle(body).overflowY).toBe('auto');
    body.scrollTop = body.scrollHeight;
    await expect(body.scrollTop).toBeGreaterThan(0);
    await expect(isShown(arrowOf(host)!)).toBe(true);
  },
};

export const Animation: Story = {
  render: () => html`<div style=${stage}><sp-popover label="Motion">${share}</sp-popover></div>`,
  play: async ({ canvasElement }) => {
    const host = pop(canvasElement);
    await ready(host);
    const panel = panelOf(host);
    await userEvent.click(controlOf(host));
    // It fades and scales in from the trigger with the Motion base duration, then rests fully opaque and unscaled.
    await expect(getComputedStyle(panel).transitionProperty).toContain('opacity');
    await expect(getComputedStyle(panel).transitionDuration).not.toBe('0s');
    await waitFor(() => expect(panelShown(host)).toBe(true));
    await waitFor(() => expect(getComputedStyle(panel).scale).toMatch(/^(none|1)$/));
    await userEvent.keyboard('{Escape}');
    // It stays mounted until the exit finishes.
    await closed(host);
    // Reduced motion keeps the fade and removes the scale.
    const reduce = [...host.shadowRoot!.adoptedStyleSheets].flatMap(sheet => [...sheet.cssRules]).find(rule => rule instanceof CSSMediaRule && rule.conditionText.includes('prefers-reduced-motion')) as CSSMediaRule | undefined;
    await expect(reduce).toBeTruthy();
    const reduced = [...reduce!.cssRules].map(rule => rule.cssText).join(' ');
    await expect(reduced).toContain('transition-property: opacity');
    await expect(reduced).toContain('scale: 1');
  },
};

export const Directions: Story = {
  render: () => html`<div dir="rtl" style="display:grid;place-items:center;min-block-size:520px;padding:var(--sp-space-section-gap)"><sp-popover label="RTL" arrow placement="bottom-start">${share}</sp-popover></div>`,
  play: async ({ canvasElement }) => {
    const host = pop(canvasElement);
    await ready(host);
    await open(host);
    const t = rect(triggerEl(host)); const p = rect(panelOf(host));
    // Start follows the text direction: the panel lines up with the trigger's right edge.
    await expect(Math.abs(p.right - t.right)).toBeLessThanOrEqual(1.5);
    const a = rect(arrowOf(host)!);
    await expect(Math.abs(a.left + a.width / 2 - (t.left + t.width / 2))).toBeLessThanOrEqual(2);
    await userEvent.keyboard('{Escape}'); await closed(host);
    // A logical `start` side opens toward the right in right-to-left text.
    host.placement = 'start';
    await host.updateComplete;
    await open(host);
    const t2 = rect(triggerEl(host)); const p2 = rect(panelOf(host));
    await expect(p2.left).toBeGreaterThanOrEqual(t2.right);
    // Text inside the panel inherits the direction.
    await expect(getComputedStyle(panelOf(host)).direction).toBe('rtl');
  },
};

// ui-sdk keeps one non-modal popover open at a time, so each theme fixture opens in turn.
const themed = (style: string) => html`<section data-sp-mode-style=${style} style="display:grid;gap:var(--sp-space-stack-gap);justify-items:start;min-block-size:240px;padding-block-start:var(--sp-space-section-gap)"><span>${style}</span><sp-popover id=${'style-' + style} label=${style} arrow placement="bottom-start">${share}</sp-popover></section>`;
export const Styles: Story = {
  parameters: { layout: 'fullscreen' },
  render: () => html`<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:var(--sp-space-section-gap);padding:var(--sp-space-section-gap)">${['Atlas', 'Selene', 'Helios', 'Ares'].map(themed)}</div>`,
  play: async ({ canvasElement }) => {
    const looks: string[] = [];
    for (const style of ['Atlas', 'Selene', 'Helios', 'Ares']) {
      const host = canvasElement.querySelector<SpPopover>('#style-' + style)!;
      await ready(host); await open(host);
      const cs = getComputedStyle(panelOf(host));
      looks.push(`${cs.borderTopLeftRadius}|${cs.boxShadow}|${cs.borderTopWidth}`);
      await expect(cs.backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
      await userEvent.keyboard('{Escape}'); await closed(host);
    }
    // Style owns the panel shape and weight, so at least two styles differ in radius, shadow or border.
    await expect(new Set(looks).size).toBeGreaterThan(1);
  },
};
export const Density: Story = {
  parameters: { layout: 'fullscreen' },
  render: () => html`<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:var(--sp-space-section-gap);padding:var(--sp-space-section-gap)">${['Relaxed', 'Compact'].map(density => html`<section data-sp-mode-density=${density} style="display:grid;gap:var(--sp-space-stack-gap);justify-items:start;min-block-size:240px;padding-block-start:var(--sp-space-section-gap)"><span>${density}</span><sp-popover id=${'density-' + density} label=${density} placement="bottom-start">${share}</sp-popover></section>`)}</div>`,
  play: async ({ canvasElement }) => {
    for (const density of ['Relaxed', 'Compact']) {
      const host = canvasElement.querySelector<SpPopover>('#density-' + density)!;
      await ready(host); await open(host);
      // The controls inside follow density, the panel keeps its Popover padding.
      await expect(parseFloat(getComputedStyle(panelOf(host)).paddingTop)).toBeGreaterThan(0);
      await userEvent.keyboard('{Escape}'); await closed(host);
    }
  },
};
export const ThemeContract: Story = {
  parameters: { layout: 'fullscreen' },
  render: () => html`<section data-sp-mode-style="Helios" data-sp-mode-primary="Purple" data-sp-mode-color-scheme="Dark" data-sp-mode-contrast="High" data-sp-mode-density="Compact" dir="rtl" style="display:grid;gap:var(--sp-space-stack-gap);min-block-size:420px;padding:var(--sp-space-surface-padding);background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default);box-sizing:border-box"><p dir="ltr" style="margin:0">Helios · Compact · Dark · High contrast · RTL</p><sp-popover id="theme" label="Themed" arrow placement="bottom-start" open>${share}</sp-popover></section>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpPopover>('#theme')!;
    await ready(host); await waitFor(() => expect(panelShown(host)).toBe(true));
    const cs = getComputedStyle(panelOf(host));
    await expect(cs.direction).toBe('rtl');
    // The dark scheme gives a dark fill with light text, so the two never match.
    await expect(cs.backgroundColor).not.toBe(cs.color);
    const [r, g, b] = cs.backgroundColor.match(/[\d.]+/g)!.map(Number);
    await expect((r + g + b) / 3).toBeLessThan(128);
  },
};
