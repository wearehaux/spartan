import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import './define.js';
import '../button/define.js';
import type { SpDrawer, DrawerSide, DrawerSize } from './sp-drawer.js';

type Args = { side: DrawerSide; size: DrawerSize; nonModal: boolean; persistent: boolean; onOpenChange: (event: Event) => void };
const meta: Meta<Args> = {
  title: 'Components/Drawer', component: 'sp-drawer',
  args: { side: 'end', size: 'small', nonModal: false, persistent: false, onOpenChange: fn() },
  argTypes: {
    side: { control: 'inline-radio', options: ['start', 'end', 'top', 'bottom'] },
    size: { control: 'inline-radio', options: ['small', 'medium', 'large'] },
    onOpenChange: { table: { disable: true } },
  },
  render: a => html`<sp-drawer id="drawer" side=${a.side} size=${a.size} ?non-modal=${a.nonModal} ?persistent=${a.persistent} @sp-open-change=${a.onOpenChange}>${content}</sp-drawer>`,
  parameters: { layout: 'padded', docs: { description: { component: 'An edge-anchored panel on ui-sdk Drawer. The whole ui-drawer tree renders in the shadow root; ui-sdk owns the top layer, the dialog role and its name and description, the focus trap, the inert page and scroll lock, Escape, backdrop press and swipe. Modal by default; `non-modal` leaves the page usable. `start` and `end` follow the writing direction. `sp-open-change` is cancelable and reports a reason; setting `open` from script fires nothing. Slotted Tab and Escape are forwarded to ui-sdk because it identifies its own key presses by DOM ancestry. Mark a slotted element `data-sp-drawer-close` to close on activation.' } } },
};
export default meta;
type Story = StoryObj<Args>;

const content = html`
  <button slot="trigger" id="trigger">Open drawer</button>
  <span slot="title">Project settings</span>
  <span slot="description">Rename the project and choose who can see it.</span>
  <div slot="body" style="display:grid;gap:var(--sp-space-stack-gap)">
    <label>Name <input id="name" value="Spartan" /></label>
    <button id="inner" type="button">Rotate key</button>
  </div>
  <button slot="footer" id="cancel" type="button" data-sp-drawer-close>Cancel</button>
  <button slot="footer" id="save" type="button">Save</button>`;

const stack = 'display:flex;flex-wrap:wrap;gap:var(--sp-space-control-gap);max-inline-size:100%';
const ui = (host: SpDrawer) => ({
  root: host.shadowRoot!.querySelector<HTMLElement>('ui-drawer')!,
  panel: host.shadowRoot!.querySelector<HTMLElement>('ui-drawer-content')!,
  backdrop: host.shadowRoot!.querySelector<HTMLElement>('ui-drawer-backdrop')!,
  viewport: host.shadowRoot!.querySelector<HTMLElement>('ui-drawer-viewport')!,
  close: host.shadowRoot!.querySelector<HTMLButtonElement>('button.close'),
});
/** Real visibility: rendered, not hidden, not collapsed. A slot assignment proves none of that. */
const shown = (el: HTMLElement) => { const r = el.getBoundingClientRect(); return el.checkVisibility({ visibilityProperty: true }) && r.width > 0 && r.height > 0; };
const ready = async (host: SpDrawer) => { await customElements.whenDefined('ui-drawer'); await host.updateComplete; await waitFor(() => expect(ui(host).panel.getAttribute('data-slot')).toBe('drawer-content')); };
const opened = async (host: SpDrawer) => {
  await waitFor(() => expect(host.open).toBe(true));
  await waitFor(() => { const r = ui(host).panel.getBoundingClientRect(); expect(shown(ui(host).panel)).toBe(true); expect(ui(host).panel.hasAttribute('data-starting-style')).toBe(false); expect(r.width).toBeGreaterThan(0); });
  // The sheet has finished sliding when its translate has settled to zero.
  await waitFor(() => expect(getComputedStyle(ui(host).panel).translate).toMatch(/^(none|0px)( 0px)?$/));
};
const closed = async (host: SpDrawer) => { await waitFor(() => expect(host.open).toBe(false)); await waitFor(() => expect(shown(ui(host).panel)).toBe(false)); };
const find = <T extends HTMLElement>(root: ParentNode, selector: string) => root.querySelector<T>(selector)!;
const settle = () => new Promise(r => setTimeout(r, 50));
const edge = (host: SpDrawer) => ui(host).panel.getBoundingClientRect();

export const Playground: Story = { play: async ({ canvasElement, args }) => {
  const host = find<SpDrawer>(canvasElement, 'sp-drawer');
  await ready(host);
  await expect(shown(ui(host).panel)).toBe(false);
  await userEvent.click(find(canvasElement, '#trigger'));
  await opened(host);
  await expect(args.onOpenChange).toHaveBeenCalledTimes(1);
  const detail = (args.onOpenChange as ReturnType<typeof fn>).mock.calls[0][0].detail;
  await expect(detail).toMatchObject({ open: true, reason: 'trigger-press' });
  await expect(ui(host).panel.getAttribute('role')).toBe('dialog');
  await expect(shown(find(host, '[slot=title]'))).toBe(true);
  await expect(shown(find(host, '#save'))).toBe(true);
  await userEvent.keyboard('{Escape}');
  await closed(host);
  await expect(args.onOpenChange).toHaveBeenCalledTimes(2);
  await expect((args.onOpenChange as ReturnType<typeof fn>).mock.calls[1][0].detail).toMatchObject({ open: false, reason: 'escape-key' });
} };

export const Aria: Story = {
  render: () => html`<sp-drawer id="drawer">${content}</sp-drawer>`,
  play: async ({ canvasElement }) => {
    const host = find<SpDrawer>(canvasElement, 'sp-drawer');
    await ready(host);
    const trigger = find<HTMLButtonElement>(canvasElement, '#trigger');
    await expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    await expect(trigger.getAttribute('aria-expanded')).toBe('false');
    await userEvent.click(trigger);
    await opened(host);
    const { panel } = ui(host);
    await expect(panel.getAttribute('role')).toBe('dialog');
    await expect(panel.getAttribute('aria-modal')).toBe('true');
    const title = host.shadowRoot!.getElementById(panel.getAttribute('aria-labelledby')!)!;
    await expect(title.getAttribute('role')).toBe('heading');
    await expect(title.getAttribute('aria-level')).toBe('2');
    await expect(title.querySelector('slot')!.assignedNodes({ flatten: true }).map(n => n.textContent).join('')).toBe('Project settings');
    await expect(host.shadowRoot!.getElementById(panel.getAttribute('aria-describedby')!)).toBeTruthy();
    await expect(trigger.getAttribute('aria-expanded')).toBe('true');
    await expect(ui(host).close!.getAttribute('aria-label')).toBe('Close');
  },
};

export const AccessibleNameFallback: Story = {
  render: () => html`<sp-drawer label="Filters"><button slot="trigger">Filters</button><div slot="body">No title slot here.</div></sp-drawer>`,
  play: async ({ canvasElement }) => {
    const host = find<SpDrawer>(canvasElement, 'sp-drawer');
    await ready(host);
    await userEvent.click(find(canvasElement, 'button'));
    await opened(host);
    await expect(ui(host).panel.getAttribute('aria-label')).toBe('Filters');
    await expect(shown(find(host.shadowRoot!, 'ui-drawer-title'))).toBe(false);
    await expect(host.shadowRoot!.querySelector('ui-drawer-description')).toBeNull();
    await expect(shown(find(host, '[slot=body]'))).toBe(true);
  },
};

const sides = ['start', 'end', 'top', 'bottom'] as const;
const sidesRender = (dir?: string) => html`<div dir=${dir ?? 'ltr'} style=${stack}>${sides.map(side => html`<sp-drawer id=${side} side=${side}><button slot="trigger" id=${'t-' + side}>${side}</button><span slot="title">${side} drawer</span><div slot="body">Opens from the ${side} edge.</div><button slot="footer" data-sp-drawer-close>Close</button></sp-drawer>`)}</div>`;
export const Sides: Story = {
  render: () => sidesRender(),
  play: async ({ canvasElement }) => {
    for (const side of sides) {
      const host = find<SpDrawer>(canvasElement, '#' + side);
      await ready(host);
      await userEvent.click(find(canvasElement, '#t-' + side));
      await opened(host);
      const r = edge(host);
      const physical = { start: 'left', end: 'right', top: 'top', bottom: 'bottom' }[side];
      await expect(ui(host).panel.getAttribute('data-side')).toBe(physical);
      if (side === 'start') { await expect(r.left).toBeCloseTo(0, 0); await expect(r.height).toBeCloseTo(innerHeight, 0); }
      if (side === 'end') { await expect(r.right).toBeCloseTo(innerWidth, 0); await expect(r.height).toBeCloseTo(innerHeight, 0); }
      if (side === 'top') { await expect(r.top).toBeCloseTo(0, 0); await expect(r.width).toBeCloseTo(innerWidth, 0); }
      if (side === 'bottom') { await expect(r.bottom).toBeCloseTo(innerHeight, 0); await expect(r.width).toBeCloseTo(innerWidth, 0); await expect(shown(find(host.shadowRoot!, '.grip'))).toBe(true); }
      await userEvent.keyboard('{Escape}');
      await closed(host);
    }
  },
};

export const Rtl: Story = {
  render: () => sidesRender('rtl'),
  play: async ({ canvasElement }) => {
    // Logical sides flip: start opens from the right and end from the left.
    for (const [side, physical] of [['start', 'right'], ['end', 'left']] as const) {
      const host = find<SpDrawer>(canvasElement, '#' + side);
      await ready(host);
      await userEvent.click(find(canvasElement, '#t-' + side));
      await opened(host);
      await expect(ui(host).panel.getAttribute('data-side')).toBe(physical);
      const r = edge(host);
      if (physical === 'right') await expect(r.right).toBeCloseTo(innerWidth, 0); else await expect(r.left).toBeCloseTo(0, 0);
      // The header lays out from the inline start: the close button is at the inline end, the far side from the title.
      const close = ui(host).close!.getBoundingClientRect();
      const title = find(host, '[slot=title]').getBoundingClientRect();
      await expect(close.left).toBeLessThan(title.left);
      await userEvent.keyboard('{Escape}');
      await closed(host);
    }
  },
};

export const Sizes: Story = {
  render: () => html`<div style=${stack}>${(['small', 'medium', 'large'] as const).map(size => html`<sp-drawer id=${size} size=${size}><button slot="trigger" id=${'t-' + size}>${size}</button><span slot="title">${size}</span><div slot="body">A ${size} drawer.</div></sp-drawer>`)}</div>`,
  play: async ({ canvasElement }) => {
    for (const size of ['small', 'medium', 'large'] as const) {
      const host = find<SpDrawer>(canvasElement, '#' + size);
      await ready(host);
      await userEvent.click(find(canvasElement, '#t-' + size));
      await opened(host);
      const token = parseFloat(getComputedStyle(host).getPropertyValue('--sp-density-drawer-width-' + size));
      const width = edge(host).width;
      await expect(width).toBeCloseTo(Math.min(token, innerWidth - parseFloat(getComputedStyle(host).getPropertyValue('--sp-density-space-12'))), 0);
      await userEvent.keyboard('{Escape}');
      await closed(host);
    }
  },
};

export const Modal: Story = {
  render: () => html`<button id="outside">Outside</button><sp-drawer id="drawer">${content}</sp-drawer>`,
  play: async ({ canvasElement }) => {
    const host = find<SpDrawer>(canvasElement, 'sp-drawer');
    const outside = find<HTMLButtonElement>(canvasElement, '#outside');
    await ready(host);
    await userEvent.click(find(canvasElement, '#trigger'));
    await opened(host);
    await expect(ui(host).panel.getAttribute('aria-modal')).toBe('true');
    await expect(shown(ui(host).backdrop)).toBe(true);
    // The page is inert and does not scroll while the sheet is open.
    await waitFor(() => expect(outside.inert).toBe(true));
    await expect(getComputedStyle(document.documentElement).overflow).toBe('hidden');
    // Focus lands inside, on the first stop (the close button).
    await expect(host.shadowRoot!.activeElement).toBe(ui(host).close);
    // Tab from the last slotted stop wraps to the close button, and Shift+Tab from it wraps back.
    find<HTMLElement>(host, '#save').focus();
    await userEvent.keyboard('{Tab}');
    await waitFor(() => expect(host.shadowRoot!.activeElement).toBe(ui(host).close));
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    await waitFor(() => expect(document.activeElement).toBe(find(host, '#save')));
    // A press on the backdrop closes it and gives the page back.
    await userEvent.click(ui(host).backdrop);
    await closed(host);
    await expect(outside.inert).toBe(false);
    await waitFor(() => expect(getComputedStyle(document.documentElement).overflow).not.toBe('hidden'));
  },
};

export const NonModal: Story = {
  args: { nonModal: true },
  render: a => html`<button id="outside">Outside</button><sp-drawer id="drawer" side=${a.side} non-modal>${content}</sp-drawer>`,
  play: async ({ canvasElement }) => {
    const host = find<SpDrawer>(canvasElement, 'sp-drawer');
    const outside = find<HTMLButtonElement>(canvasElement, '#outside');
    await ready(host);
    await userEvent.click(find(canvasElement, '#trigger'));
    await opened(host);
    await expect(ui(host).panel.getAttribute('aria-modal')).not.toBe('true');
    await expect(outside.inert).toBe(false);
    await expect(getComputedStyle(document.documentElement).overflow).not.toBe('hidden');
    await expect(shown(ui(host).backdrop)).toBe(false);
    // The page stays reachable, and Escape still closes the drawer.
    outside.focus();
    await expect(document.activeElement).toBe(outside);
    await expect(host.open).toBe(true);
    find<HTMLElement>(host, '#name').focus();
    await userEvent.keyboard('{Escape}');
    await closed(host);
  },
};

export const Persistent: Story = {
  args: { persistent: true },
  render: a => html`<sp-drawer id="drawer" ?persistent=${a.persistent} @sp-open-change=${a.onOpenChange} @sp-dismiss-attempt=${(e: Event) => ((e.target as HTMLElement).dataset.refused = String((e as CustomEvent).detail.reason))}>${content}</sp-drawer>`,
  play: async ({ canvasElement, args }) => {
    const host = find<SpDrawer>(canvasElement, 'sp-drawer');
    await ready(host);
    await userEvent.click(find(canvasElement, '#trigger'));
    await opened(host);
    (args.onOpenChange as ReturnType<typeof fn>).mockClear();
    find<HTMLElement>(host, '#name').focus();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(host.dataset.refused).toBe('escape-key'));
    await userEvent.click(ui(host).backdrop);
    await waitFor(() => expect(host.dataset.refused).toBe('outside-press'));
    await settle();
    await expect(host.open).toBe(true);
    await expect(shown(ui(host).panel)).toBe(true);
    await expect(args.onOpenChange).not.toHaveBeenCalled();
    // The close button, a close element and the trigger are deliberate, so they still close it.
    await userEvent.click(ui(host).close!);
    await closed(host);
    await expect((args.onOpenChange as ReturnType<typeof fn>).mock.calls[0][0].detail).toMatchObject({ open: false, reason: 'close-press' });
  },
};

export const Cancelable: Story = {
  render: () => html`<sp-drawer id="drawer" @sp-open-change=${(e: CustomEvent) => { if (!e.detail.open && e.detail.reason !== 'close-press') { e.preventDefault(); (e.target as HTMLElement).dataset.vetoed = e.detail.reason; } }}>${content}</sp-drawer>`,
  play: async ({ canvasElement }) => {
    const host = find<SpDrawer>(canvasElement, 'sp-drawer');
    await ready(host);
    await userEvent.click(find(canvasElement, '#trigger'));
    await opened(host);
    find<HTMLElement>(host, '#name').focus();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(host.dataset.vetoed).toBe('escape-key'));
    await userEvent.click(ui(host).backdrop);
    await waitFor(() => expect(host.dataset.vetoed).toBe('outside-press'));
    await settle();
    await expect(host.open).toBe(true);
    await expect(shown(ui(host).panel)).toBe(true);
    await userEvent.click(find(host, '#cancel'));
    await closed(host);
  },
};

export const ScriptControl: Story = {
  render: a => html`<sp-drawer id="drawer" @sp-open-change=${a.onOpenChange}>${content}</sp-drawer>`,
  play: async ({ canvasElement, args }) => {
    const host = find<SpDrawer>(canvasElement, 'sp-drawer');
    await ready(host);
    host.open = true;
    await opened(host);
    await expect(find<HTMLElement>(canvasElement, '#trigger').getAttribute('aria-expanded')).toBe('true');
    host.open = false;
    await closed(host);
    host.show();
    await opened(host);
    host.hide();
    await closed(host);
    // Script changes fire nothing, like setting a native input's value.
    await expect(args.onOpenChange).not.toHaveBeenCalled();
  },
};

export const InitiallyOpen: Story = {
  render: () => html`<sp-drawer id="drawer" open>${content}</sp-drawer>`,
  play: async ({ canvasElement }) => {
    const host = find<SpDrawer>(canvasElement, 'sp-drawer');
    await ready(host);
    await opened(host);
    await userEvent.click(ui(host).close!);
    await closed(host);
  },
};

export const FocusReturn: Story = {
  render: () => html`<sp-drawer id="drawer">${content}</sp-drawer>`,
  play: async ({ canvasElement }) => {
    const host = find<SpDrawer>(canvasElement, 'sp-drawer');
    const trigger = find<HTMLButtonElement>(canvasElement, '#trigger');
    await ready(host);
    trigger.focus();
    await userEvent.keyboard('{Enter}');
    await opened(host);
    await waitFor(() => expect(host.shadowRoot!.activeElement).toBe(ui(host).close));
    await userEvent.keyboard('{Escape}');
    await closed(host);
    await waitFor(() => expect(document.activeElement).toBe(trigger));
    // The close button hands focus back too.
    trigger.focus();
    await userEvent.keyboard('{Enter}');
    await opened(host);
    await userEvent.click(ui(host).close!);
    await closed(host);
    await waitFor(() => expect(document.activeElement).toBe(trigger));
  },
};

export const CloseControls: Story = {
  render: a => html`<sp-drawer id="drawer" @sp-open-change=${a.onOpenChange}>${content}</sp-drawer>
    <sp-drawer id="custom" @sp-open-change=${a.onOpenChange}><button slot="trigger" id="t2">Custom close</button><span slot="title">Custom</span><button slot="close" id="x" type="button">Done</button><div slot="body">Body</div></sp-drawer>`,
  play: async ({ canvasElement, args }) => {
    const fire = args.onOpenChange as ReturnType<typeof fn>;
    const host = find<SpDrawer>(canvasElement, '#drawer');
    await ready(host);
    await userEvent.click(find(canvasElement, '#trigger'));
    await opened(host);
    await userEvent.click(find(host, '#cancel'));
    await closed(host);
    await expect(fire.mock.calls.at(-1)![0].detail).toMatchObject({ open: false, reason: 'close-press' });
    // Escape and a trigger press each report exactly one event.
    fire.mockClear();
    await userEvent.click(find(canvasElement, '#trigger'));
    await opened(host);
    find<HTMLElement>(host, '#name').focus();
    await userEvent.keyboard('{Escape}');
    await closed(host);
    await expect(fire).toHaveBeenCalledTimes(2);
    const custom = find<SpDrawer>(canvasElement, '#custom');
    await userEvent.click(find(canvasElement, '#t2'));
    await opened(custom);
    await expect(custom.shadowRoot!.querySelector('button.close')).toBeNull();
    await expect(shown(find(custom, '#x'))).toBe(true);
    await userEvent.click(find(custom, '#x'));
    await closed(custom);
  },
};

const longBody = html`${Array.from({ length: 40 }, (_, i) => html`<p style="margin:0 0 var(--sp-space-stack-gap)">Paragraph ${i + 1} of the scrolling body.</p>`)}`;
export const LongContent: Story = {
  render: () => html`<sp-drawer id="drawer"><button slot="trigger" id="trigger">Open</button><span slot="title">Activity</span><div slot="body">${longBody}</div><button slot="footer" data-sp-drawer-close>Done</button></sp-drawer>`,
  play: async ({ canvasElement }) => {
    const host = find<SpDrawer>(canvasElement, 'sp-drawer');
    await ready(host);
    await userEvent.click(find(canvasElement, '#trigger'));
    await opened(host);
    const body = find<HTMLElement>(host.shadowRoot!, '.body');
    await expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
    body.scrollTop = body.scrollHeight;
    await expect(body.scrollTop).toBeGreaterThan(0);
    // The header and footer stay on screen while the body scrolls.
    await expect(shown(ui(host).close!)).toBe(true);
    const done = find<HTMLElement>(host, '[slot=footer]');
    await expect(shown(done)).toBe(true);
    await expect(done.getBoundingClientRect().bottom).toBeLessThanOrEqual(innerHeight);
  },
};

export const BottomSheet: Story = {
  args: { side: 'bottom' },
  render: a => html`<sp-drawer id="drawer" side=${a.side} @sp-open-change=${a.onOpenChange}>${content}</sp-drawer>`,
  play: async ({ canvasElement, args }) => {
    const host = find<SpDrawer>(canvasElement, 'sp-drawer');
    await ready(host);
    await userEvent.click(find(canvasElement, '#trigger'));
    await opened(host);
    await expect(shown(find(host.shadowRoot!, '.grip'))).toBe(true);
    (args.onOpenChange as ReturnType<typeof fn>).mockClear();
    // Drag the sheet down past its dismiss distance with a real pointer.
    const r = edge(host);
    const x = r.left + r.width / 2;
    const y = r.top + 12;
    await userEvent.pointer([
      { keys: '[MouseLeft>]', target: ui(host).panel, coords: { clientX: x, clientY: y } },
      { coords: { clientX: x, clientY: y + 60 } },
      { coords: { clientX: x, clientY: y + 160 } },
      { coords: { clientX: x, clientY: y + 320 } },
      { keys: '[/MouseLeft]', coords: { clientX: x, clientY: y + 320 } },
    ]);
    await closed(host);
    await expect((args.onOpenChange as ReturnType<typeof fn>).mock.calls[0][0].detail).toMatchObject({ open: false, reason: 'swipe' });
  },
};

export const WithSpartanButtons: Story = {
  render: () => html`<sp-drawer id="drawer"><sp-button slot="trigger" variant="secondary" id="trigger">Open drawer</sp-button><span slot="title">Invite people</span><span slot="description">They get access once they accept.</span><div slot="body">Invite by email.</div><sp-button slot="footer" variant="ghost" data-sp-drawer-close id="cancel">Cancel</sp-button><sp-button slot="footer" id="send">Send invites</sp-button></sp-drawer>`,
  play: async ({ canvasElement }) => {
    const host = find<SpDrawer>(canvasElement, 'sp-drawer');
    await ready(host);
    const trigger = find<HTMLElement>(canvasElement, '#trigger');
    await waitFor(() => expect(trigger.shadowRoot!.querySelector('button')!.getAttribute('aria-expanded')).toBe('false'));
    await userEvent.click(trigger);
    await opened(host);
    await expect(trigger.shadowRoot!.querySelector('button')!.getAttribute('aria-expanded')).toBe('true');
    await expect(shown(find(host, '#send'))).toBe(true);
    await userEvent.click(find(host, '#cancel'));
    await closed(host);
  },
};

export const NestedDrawers: Story = {
  render: () => html`<sp-drawer id="outer"><button slot="trigger" id="t-outer">Account</button><span slot="title">Account</span>
      <div slot="body"><sp-drawer id="inner" size="small" side="start"><button slot="trigger" id="t-inner">Change password</button><span slot="title">Password</span><div slot="body">New password</div></sp-drawer></div></sp-drawer>`,
  play: async ({ canvasElement }) => {
    const outer = find<SpDrawer>(canvasElement, '#outer');
    const inner = find<SpDrawer>(outer, '#inner');
    await ready(outer);
    await userEvent.click(find(canvasElement, '#t-outer'));
    await opened(outer);
    await userEvent.click(find(outer, '#t-inner'));
    await opened(inner);
    // Closing the inner drawer from its own close button leaves the outer one open.
    await userEvent.click(ui(inner).close!);
    await closed(inner);
    await expect(outer.open).toBe(true);
    await expect(shown(ui(outer).panel)).toBe(true);
    await userEvent.click(ui(outer).close!);
    await closed(outer);
  },
};

export const Styles: Story = {
  render: () => html`<div style=${stack}>${['Atlas', 'Selene', 'Helios', 'Ares'].map(style => html`<section data-sp-mode-style=${style} style="padding:var(--sp-space-stack-gap)"><span>${style}</span><sp-drawer id=${'s-' + style} side="end"><button slot="trigger" id=${'t-' + style}>${style}</button><span slot="title">${style}</span><span slot="description">The Style sets shape, border and lift.</span><div slot="body">Body</div><button slot="footer" data-sp-drawer-close>Done</button></sp-drawer></section>`)}</div>`,
  play: async ({ canvasElement }) => {
    const radii: Record<string, string> = {};
    for (const style of ['Atlas', 'Selene', 'Helios', 'Ares']) {
      const host = find<SpDrawer>(canvasElement, '#s-' + style);
      await ready(host);
      await userEvent.click(find(canvasElement, '#t-' + style));
      await opened(host);
      radii[style] = getComputedStyle(ui(host).panel).borderTopLeftRadius;
      await expect(getComputedStyle(ui(host).panel).backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
      await userEvent.keyboard('{Escape}');
      await closed(host);
    }
    // Ares is square; the other styles round the facing corners.
    await expect(parseFloat(radii.Ares)).toBe(0);
    await expect(parseFloat(radii.Atlas)).toBeGreaterThan(0);
  },
};

export const Density: Story = {
  render: () => html`<div style=${stack}>${['Relaxed', 'Compact'].map(density => html`<section data-sp-mode-density=${density} style="padding:var(--sp-space-stack-gap)"><span>${density}</span><sp-drawer id=${'n-' + density}><button slot="trigger" id=${'t-' + density}>${density}</button><span slot="title">${density}</span><div slot="body">Body</div></sp-drawer></section>`)}</div>`,
  play: async ({ canvasElement }) => {
    const padding: Record<string, number> = {};
    for (const density of ['Relaxed', 'Compact']) {
      const host = find<SpDrawer>(canvasElement, '#n-' + density);
      await ready(host);
      await userEvent.click(find(canvasElement, '#t-' + density));
      await opened(host);
      padding[density] = parseFloat(getComputedStyle(ui(host).panel).paddingTop);
      await userEvent.keyboard('{Escape}');
      await closed(host);
    }
    await expect(padding.Relaxed).toBeGreaterThan(padding.Compact);
  },
};

export const ThemeContract: Story = {
  render: () => html`<section data-sp-mode-style="Helios" data-sp-mode-primary="Purple" data-sp-mode-color-scheme="Dark" data-sp-mode-contrast="High" data-sp-mode-density="Compact" dir="rtl" style="padding:var(--sp-space-surface-padding);background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default);max-inline-size:100%;box-sizing:border-box"><p dir="ltr" style="margin:0 0 var(--sp-space-stack-gap)">Helios, Compact, Dark, High contrast, RTL</p><sp-drawer id="drawer" side="start"><button slot="trigger" id="trigger">Open</button><span slot="title">Themed drawer</span><span slot="description">Inherits every setting from its ancestors.</span><div slot="body"><input id="name" value="Field" /></div><button slot="footer" data-sp-drawer-close>Done</button></sp-drawer></section>`,
  play: async ({ canvasElement }) => {
    const host = find<SpDrawer>(canvasElement, 'sp-drawer');
    await ready(host);
    await userEvent.click(find(canvasElement, '#trigger'));
    await opened(host);
    // The sheet sits in the top layer but still inherits the theme and direction of its host's ancestors.
    await expect(ui(host).panel.getAttribute('data-side')).toBe('right');
    await expect(getComputedStyle(ui(host).panel).direction).toBe('rtl');
    await expect(getComputedStyle(ui(host).panel).backgroundColor).not.toBe(getComputedStyle(document.body).backgroundColor === '' ? '' : 'rgb(255, 255, 255)');
  },
};
