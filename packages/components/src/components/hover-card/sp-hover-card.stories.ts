import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import './define.js';
import '../avatar/define.js';
import '../badge/define.js';
import '../button/define.js';
import type { HoverCardPlacement, SpHoverCard } from './sp-hover-card.js';

type Args = { placement: HoverCardPlacement; offset: number; openDelay: number; closeDelay: number; arrow: boolean; disabled: boolean; onOpenChange: (event: Event) => void };

const meta: Meta<Args> = {
  title: 'Components/Hover Card', component: 'sp-hover-card',
  args: { placement: 'bottom', offset: 8, openDelay: 50, closeDelay: 50, arrow: false, disabled: false, onOpenChange: fn() },
  argTypes: {
    placement: { control: 'select', options: ['top', 'top-start', 'top-end', 'bottom', 'bottom-start', 'bottom-end', 'left', 'left-start', 'left-end', 'right', 'right-start', 'right-end'] },
    offset: { control: { type: 'number', min: 0, max: 48 } },
    openDelay: { control: { type: 'number', min: 0, max: 2000, step: 50 } },
    closeDelay: { control: { type: 'number', min: 0, max: 2000, step: 50 } },
    onOpenChange: { table: { disable: true } },
  },
  render: a => html`
    <div style="padding:var(--sp-space-section-gap) 0">
      <p style="margin:0;max-inline-size:40ch">
        Read the release notes from
        <sp-hover-card placement=${a.placement} .offset=${a.offset} .openDelay=${a.openDelay} .closeDelay=${a.closeDelay} ?arrow=${a.arrow} ?disabled=${a.disabled} @sp-open-change=${a.onOpenChange}>
          ${trigger}${profile}
        </sp-hover-card>
        before upgrading.
      </p>
    </div>`,
  parameters: {
    layout: 'padded',
    docs: { description: { component: 'A rich preview that opens when a person rests the pointer on the trigger or moves keyboard focus to it, built on ui-sdk Hover Card. The whole ui-hover-card tree renders in the shadow root, so ui-sdk owns the top layer, anchor positioning (it flips and shifts at the window edge), the delays, pointer travel from the trigger into the card, Escape, outside press and focus leaving. Put the trigger (usually a link) in the default slot and the card in `slot="content"`; the card may hold interactive content, and Tab from the trigger moves into it. Props: `open`, `placement` (a side, with `-start` or `-end`; left and right are physical), `offset`, `open-delay` (default 600 ms), `close-delay` (default 300 ms), `arrow`, `disabled`. Events: `sp-open-change` (cancelable, bubbles, detail `{ open, reason }` with reason `trigger-hover`, `trigger-focus`, `focus-out`, `escape-key`, `outside-press` or `window-blur`) and `sp-open-complete` (after the transition, detail `{ open }`). Setting `open` from script fires nothing. Accessibility: the card is supplementary. It never opens on touch and screen reader users may not reach it, so the trigger must work fully without it (give it an `href` and a name) and everything in the card must be reachable from where the trigger goes. Do not put a block element inside a `p`: the HTML parser closes the paragraph, so use a `span` for the card content there. Use a tooltip to name an icon button and a popover for content that opens on a press. Style, color scheme, contrast, hue, density and direction apply through generated tokens, and reduced motion keeps the fade and drops the scale.' } },
  },
};
export default meta;
type Story = StoryObj<Args>;

const trigger = html`<a href="#release-notes">Hollis Grant</a>`;
const profile = html`
  <div slot="content" style="display:grid;gap:var(--sp-space-stack-gap)">
    <div style="display:flex;gap:var(--sp-space-control-gap);align-items:center">
      <sp-avatar name="Hollis Grant" size="lg"></sp-avatar>
      <div style="display:grid">
        <strong style="font-weight:var(--sp-font-weight-emphasis)">Hollis Grant</strong>
        <span style="color:var(--sp-color-foreground-muted)">@hollis</span>
      </div>
    </div>
    <span>Design engineer on the payments team. Writes about forms and motion.</span>
    <span style="color:var(--sp-color-foreground-muted)">Joined March 2021</span>
  </div>`;

const stack = 'display:grid;gap:var(--sp-space-section-gap);max-inline-size:100%';
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const uiOf = (host: SpHoverCard) => host.shadowRoot!.querySelector<HTMLElement>('ui-hover-card')!;
const contentOf = (host: SpHoverCard) => host.shadowRoot!.querySelector<HTMLElement>('ui-hover-card-content')!;
const arrowOf = (host: SpHoverCard) => host.shadowRoot!.querySelector<HTMLElement>('ui-hover-card-arrow');
// A browser dispatches pointerenter on the trigger box that wraps the slotted link; user-event dispatches
// it only on the element it targets, so aim at the box.
const boxOf = (host: SpHoverCard) => host.shadowRoot!.querySelector<HTMLElement>('.trigger')!;
const linkOf = (host: SpHoverCard) => host.querySelector<HTMLElement>('a')!;
const ready = async (host: SpHoverCard) => {
  await host.updateComplete;
  await customElements.whenDefined('ui-hover-card');
  await waitFor(() => expect(contentOf(host).getAttribute('data-slot')).toBe('hover-card-content'));
};
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// Settled once ui-sdk dropped its starting and ending styles and no transition is still running.
const settled = async (host: SpHoverCard) => waitFor(() => expect(contentOf(host).hasAttribute('data-starting-style') || contentOf(host).hasAttribute('data-ending-style') || contentOf(host).getAnimations().length > 0).toBe(false));
/** The card is on screen: in the top layer, laid out, and opaque. */
const visible = (host: SpHoverCard) => {
  const content = contentOf(host);
  const rect = content.getBoundingClientRect();
  return content.matches(':popover-open') && getComputedStyle(content).display !== 'none' && rect.width > 0 && rect.height > 0 && Number(getComputedStyle(content).opacity) > 0.99;
};
const hidden = (host: SpHoverCard) => !contentOf(host).matches(':popover-open') && getComputedStyle(contentOf(host)).display === 'none';
const slottedVisible = (el: Element) => el.getBoundingClientRect().height > 0 && (el as HTMLElement).checkVisibility();
const inViewport = (rect: DOMRect) => rect.left >= 0 && rect.top >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight;

export const Playground: Story = {
  play: async ({ canvasElement, args }) => {
    const host = canvasElement.querySelector<SpHoverCard>('sp-hover-card')!;
    await ready(host);
    await expect(hidden(host)).toBe(true);
    // The card and its text are not on screen until the trigger is hovered.
    await expect(slottedVisible(host.querySelector('[slot=content]')!)).toBe(false);
    await userEvent.hover(boxOf(host));
    await waitFor(() => expect(host.open).toBe(true));
    await settled(host);
    await expect(visible(host)).toBe(true);
    await expect(slottedVisible(host.querySelector('[slot=content]')!)).toBe(true);
    await expect(contentOf(host).getBoundingClientRect().top).toBeGreaterThan(linkOf(host).getBoundingClientRect().bottom);
    await expect(args.onOpenChange).toHaveBeenCalledTimes(1);
    await expect((args.onOpenChange as ReturnType<typeof fn>).mock.calls[0][0].detail).toEqual({ open: true, reason: 'trigger-hover' });
    await userEvent.unhover(boxOf(host));
    await waitFor(() => expect(host.open).toBe(false));
    await settled(host);
    await waitFor(() => expect(hidden(host)).toBe(true));
    await expect((args.onOpenChange as ReturnType<typeof fn>).mock.calls[1][0].detail.open).toBe(false);
  },
};

export const RichContent: Story = {
  render: () => html`
    <div style="padding:var(--sp-space-section-gap) 0">
      <sp-hover-card open arrow style="--_width:20rem">
        <a href="#source">openai.com</a>
        <div slot="content" style="display:grid;gap:var(--sp-space-control-gap)">
          <div style="display:flex;gap:var(--sp-space-control-gap);align-items:center">
            <sp-badge>Source 1</sp-badge>
            <span style="color:var(--sp-color-foreground-muted)">openai.com</span>
          </div>
          <strong style="font-weight:var(--sp-font-weight-emphasis)">Introducing the release notes</strong>
          <span>A summary of what changed, what was fixed and what to expect next, with links to the full changelog.</span>
          <sp-button size="sm" variant="secondary">Open source</sp-button>
        </div>
      </sp-hover-card>
    </div>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpHoverCard>('sp-hover-card')!;
    await ready(host);
    await waitFor(() => expect(host.open).toBe(true));
    await waitFor(() => expect(visible(host)).toBe(true));
    await expect(slottedVisible(host.querySelector('sp-button')!)).toBe(true);
    await expect(slottedVisible(host.querySelector('sp-badge')!)).toBe(true);
  },
};

export const Keyboard: Story = {
  render: () => html`
    <div style="padding:var(--sp-space-section-gap) 0;display:flex;gap:var(--sp-space-stack-gap);align-items:center">
      <button id="before">Before</button>
      <sp-hover-card open-delay="50" close-delay="50" arrow>${trigger}${profile}</sp-hover-card>
      <button id="after">After</button>
    </div>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpHoverCard>('sp-hover-card')!;
    await ready(host);
    const events: string[] = [];
    host.addEventListener('sp-open-change', e => events.push(`${(e as CustomEvent).detail.open}:${(e as CustomEvent).detail.reason}`));
    canvasElement.querySelector<HTMLElement>('#before')!.focus();
    await userEvent.tab();
    await expect(document.activeElement).toBe(linkOf(host));
    // Keyboard focus opens the card after the open delay, and focus stays on the link.
    await waitFor(() => expect(host.open).toBe(true));
    await settled(host);
    await expect(visible(host)).toBe(true);
    await expect(document.activeElement).toBe(linkOf(host));
    await expect(events).toEqual(['true:trigger-focus']);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(host.open).toBe(false));
    await settled(host);
    await expect(hidden(host)).toBe(true);
    await expect(document.activeElement).toBe(linkOf(host));
    await expect(events).toEqual(['true:trigger-focus', 'false:escape-key']);
    // The link is unaffected by the card: Enter still follows it.
    await expect(linkOf(host).getAttribute('href')).toBe('#release-notes');
  },
};

const interactive = html`
  <div slot="content" style="display:grid;gap:var(--sp-space-stack-gap)">
    <span>Hollis Grant. Design engineer on the payments team.</span>
    <div style="display:flex;gap:var(--sp-space-control-gap)">
      <a href="#profile" id="profile">View profile</a>
      <button id="follow">Follow</button>
    </div>
  </div>`;

export const InteractiveContent: Story = {
  render: () => html`
    <div style="padding:var(--sp-space-section-gap) 0;display:flex;gap:var(--sp-space-stack-gap);align-items:center">
      <button id="before">Before</button>
      <sp-hover-card open-delay="50" close-delay="50">${trigger}${interactive}</sp-hover-card>
      <button id="after">After</button>
    </div>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpHoverCard>('sp-hover-card')!;
    await ready(host);
    const events: string[] = [];
    host.addEventListener('sp-open-change', e => events.push(`${(e as CustomEvent).detail.open}:${(e as CustomEvent).detail.reason}`));
    canvasElement.querySelector<HTMLElement>('#before')!.focus();
    await userEvent.tab();
    await waitFor(() => expect(host.open).toBe(true));
    await settled(host);
    // Tab moves from the trigger into the card, and the card stays open while focus is inside it.
    await userEvent.tab();
    await expect(document.activeElement!.id).toBe('profile');
    await sleep(200);
    await expect(host.open).toBe(true);
    await userEvent.tab();
    await expect(document.activeElement).toBe(host.querySelector('#follow'));
    await sleep(200);
    await expect(visible(host)).toBe(true);
    // Escape inside the card closes it and returns focus to the trigger without reopening it.
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(host.open).toBe(false));
    await waitFor(() => expect(document.activeElement).toBe(linkOf(host)));
    await sleep(200);
    await expect(host.open).toBe(false);
    await expect(events).toEqual(['true:trigger-focus', 'false:escape-key']);
    // Tabbing through and past the card closes it because focus left.
    await userEvent.tab({ shift: true });
    await sleep(120);
    await userEvent.tab();
    await waitFor(() => expect(host.open).toBe(true));
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.tab();
    await expect(document.activeElement!.id).toBe('after');
    await waitFor(() => expect(host.open).toBe(false));
    await expect(events.at(-1)).toBe('false:focus-out');
  },
};

export const PointerIntoCard: Story = {
  render: () => html`
    <div style="padding:var(--sp-space-section-gap) 0">
      <sp-hover-card open-delay="50" close-delay="100" arrow>${trigger}${interactive}</sp-hover-card>
      <button id="away" style="margin-block-start:12rem;display:block">Elsewhere</button>
    </div>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpHoverCard>('sp-hover-card')!;
    await ready(host);
    await userEvent.hover(boxOf(host));
    await waitFor(() => expect(host.open).toBe(true));
    // The pointer crosses from the trigger into the card, and the card stays open past the close delay.
    await userEvent.unhover(boxOf(host));
    await userEvent.hover(contentOf(host));
    await sleep(350);
    await expect(host.open).toBe(true);
    await expect(visible(host)).toBe(true);
    // Leaving the card closes it after the close delay.
    await userEvent.unhover(contentOf(host));
    await userEvent.hover(canvasElement.querySelector('#away')!);
    await waitFor(() => expect(host.open).toBe(false));
    // Entering the trigger again within the open delay and leaving cancels a pending open.
    await userEvent.hover(boxOf(host));
    await userEvent.unhover(boxOf(host));
    await sleep(250);
    await expect(host.open).toBe(false);
  },
};

export const Delays: Story = {
  render: () => html`
    <div style="padding:var(--sp-space-section-gap) 0">
      <sp-hover-card open-delay="400" close-delay="50">${trigger}${profile}</sp-hover-card>
    </div>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpHoverCard>('sp-hover-card')!;
    await ready(host);
    await userEvent.hover(boxOf(host));
    await sleep(150);
    // Still inside the open delay.
    await expect(host.open).toBe(false);
    await waitFor(() => expect(host.open).toBe(true), { timeout: 1500 });
  },
};

export const Controlled: Story = {
  args: { onOpenChange: fn() },
  render: a => html`
    <div style="padding:var(--sp-space-section-gap) 0;display:flex;gap:var(--sp-space-stack-gap);align-items:center">
      <sp-hover-card open-delay="50" close-delay="50" @sp-open-change=${(event: Event) => { a.onOpenChange(event); event.preventDefault(); }}>${trigger}${profile}</sp-hover-card>
      <sp-button id="show">Open from script</sp-button>
    </div>`,
  play: async ({ canvasElement, args }) => {
    const host = canvasElement.querySelector<SpHoverCard>('sp-hover-card')!;
    await ready(host);
    // A person's hover is announced and canceled, so the card stays closed.
    await userEvent.hover(boxOf(host));
    await waitFor(() => expect(args.onOpenChange).toHaveBeenCalledTimes(1));
    await sleep(150);
    await expect(host.open).toBe(false);
    await expect(hidden(host)).toBe(true);
    await userEvent.unhover(boxOf(host));
    // Script opens and closes the card without an event, like setting a native input's value.
    host.open = true;
    await waitFor(() => expect(visible(host)).toBe(true));
    await expect(host.hasAttribute('open')).toBe(true);
    host.open = false;
    await waitFor(() => expect(hidden(host)).toBe(true));
    await expect(args.onOpenChange).toHaveBeenCalledTimes(1);
  },
};

export const InitiallyOpen: Story = {
  render: () => html`<div style="padding:var(--sp-space-section-gap) 0"><sp-hover-card open arrow>${trigger}${profile}</sp-hover-card></div>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpHoverCard>('sp-hover-card')!;
    await ready(host);
    await waitFor(() => expect(visible(host)).toBe(true));
    await expect(host.open).toBe(true);
    // Open from the start, it closes on Escape like any other card.
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(host.open).toBe(false));
  },
};

export const Disabled: Story = {
  render: () => html`<div style="padding:var(--sp-space-section-gap) 0"><sp-hover-card disabled open-delay="0">${trigger}${profile}</sp-hover-card></div>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpHoverCard>('sp-hover-card')!;
    await ready(host);
    await userEvent.hover(boxOf(host));
    await sleep(250);
    await expect(host.open).toBe(false);
    await expect(hidden(host)).toBe(true);
    // The trigger keeps working as a plain link.
    await expect(linkOf(host).getAttribute('href')).toBe('#release-notes');
    await expect(slottedVisible(linkOf(host))).toBe(true);
    host.disabled = false;
    await host.updateComplete;
    await userEvent.unhover(boxOf(host));
    await userEvent.hover(boxOf(host));
    await waitFor(() => expect(host.open).toBe(true));
  },
};

export const Touch: Story = {
  render: () => html`<div style="padding:var(--sp-space-section-gap) 0"><sp-hover-card open-delay="0">${trigger}${profile}</sp-hover-card></div>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpHoverCard>('sp-hover-card')!;
    await ready(host);
    // Touch has no hover, so a touch pointer entering the trigger never opens the card. The link still works.
    const rect = linkOf(host).getBoundingClientRect();
    const init = { pointerType: 'touch', isPrimary: true, clientX: rect.x + 2, clientY: rect.y + 2, bubbles: false, composed: true };
    boxOf(host).dispatchEvent(new PointerEvent('pointerenter', init));
    await sleep(250);
    await expect(host.open).toBe(false);
    await expect(hidden(host)).toBe(true);
    await expect(linkOf(host).getAttribute('href')).toBe('#release-notes');
  },
};

const sideOf = (placement: string) => placement.split('-')[0];
const cell = (p: HoverCardPlacement) => html`<sp-hover-card open arrow placement=${p}><a href="#${p}">${p}</a><span slot="content">Card at ${p}</span></sp-hover-card>`;
export const Placements: Story = {
  render: () => html`
    <div style="display:grid;gap:10rem;padding:10rem 0">
      <div style="display:flex;justify-content:space-around">${(['top-start', 'top', 'top-end'] as const).map(cell)}</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:4rem">
        <div style="display:grid;gap:8rem;justify-items:end">${(['left-start', 'left', 'left-end'] as const).map(cell)}</div>
        <div style="display:grid;gap:8rem;justify-items:start">${(['right-start', 'right', 'right-end'] as const).map(cell)}</div>
      </div>
      <div style="display:flex;justify-content:space-around">${(['bottom-start', 'bottom', 'bottom-end'] as const).map(cell)}</div>
    </div>`,
  parameters: { layout: 'fullscreen' },
  play: async ({ canvasElement }) => {
    const hosts = [...canvasElement.querySelectorAll<SpHoverCard>('sp-hover-card')];
    for (const host of hosts) await ready(host);
    await waitFor(() => expect(hosts.every(visible)).toBe(true));
    for (const host of hosts) {
      const side = sideOf(host.placement);
      const card = contentOf(host).getBoundingClientRect();
      const link = linkOf(host).getBoundingClientRect();
      // The card lands on the requested side, and the start and end variants line its edge up with the link's.
      await expect(contentOf(host).getAttribute('data-side')).toBe(side);
      if (side === 'top') await expect(card.bottom).toBeLessThanOrEqual(link.top);
      if (side === 'bottom') await expect(card.top).toBeGreaterThanOrEqual(link.bottom);
      if (side === 'left') await expect(card.right).toBeLessThanOrEqual(link.left);
      if (side === 'right') await expect(card.left).toBeGreaterThanOrEqual(link.right);
    }
    const byPlacement = (p: string) => hosts.find(h => h.placement === p)!;
    await expect(Math.abs(contentOf(byPlacement('top-start')).getBoundingClientRect().left - linkOf(byPlacement('top-start')).getBoundingClientRect().left)).toBeLessThan(2);
    await expect(Math.abs(contentOf(byPlacement('bottom-end')).getBoundingClientRect().right - linkOf(byPlacement('bottom-end')).getBoundingClientRect().right)).toBeLessThan(2);
    await expect(Math.abs(contentOf(byPlacement('right-start')).getBoundingClientRect().top - linkOf(byPlacement('right-start')).getBoundingClientRect().top)).toBeLessThan(2);
  },
};

export const Arrow: Story = {
  render: () => html`
    <div style="display:grid;grid-template-columns:repeat(2,max-content);gap:12rem 16rem;padding:8rem 12rem">
      ${(['bottom', 'top', 'right', 'left'] as const).map(p => html`<sp-hover-card open arrow placement=${p}><a href="#${p}">${p}</a><span slot="content">Arrow points at the link</span></sp-hover-card>`)}
    </div>`,
  play: async ({ canvasElement }) => {
    const hosts = [...canvasElement.querySelectorAll<SpHoverCard>('sp-hover-card')];
    for (const host of hosts) await ready(host);
    await waitFor(() => expect(hosts.every(visible)).toBe(true));
    for (const host of hosts) {
      const arrow = arrowOf(host)!.getBoundingClientRect(), link = linkOf(host).getBoundingClientRect(), card = contentOf(host).getBoundingClientRect();
      const side = contentOf(host).getAttribute('data-side')!;
      await expect(arrowOf(host)!.getAttribute('data-side')).toBe(side);
      await expect(arrow.width).toBeGreaterThan(0);
      // The arrow straddles the card edge that faces the link and points at the middle of the link.
      if (side === 'top' || side === 'bottom') {
        await expect(Math.abs(arrow.left + arrow.width / 2 - (link.left + link.width / 2))).toBeLessThan(3);
        await expect(Math.abs(arrow.top + arrow.height / 2 - (side === 'bottom' ? card.top : card.bottom))).toBeLessThan(3);
      } else {
        await expect(Math.abs(arrow.top + arrow.height / 2 - (link.top + link.height / 2))).toBeLessThan(3);
        await expect(Math.abs(arrow.left + arrow.width / 2 - (side === 'right' ? card.left : card.right))).toBeLessThan(3);
      }
    }
  },
};

export const Collision: Story = {
  render: () => html`
    <div style="position:fixed;inset:0">
      <div style="position:absolute;inset-block-end:8px;inset-inline-end:8px"><sp-hover-card open arrow placement="bottom" id="corner"><a href="#corner">Bottom corner</a>${profile}</sp-hover-card></div>
    </div>`,
  parameters: { layout: 'fullscreen' },
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpHoverCard>('#corner')!;
    await ready(host);
    await waitFor(() => expect(visible(host)).toBe(true));
    // There is no room below or to the end, so the card flips to the top and shifts along the link to stay on screen.
    await expect(contentOf(host).getAttribute('data-side')).toBe('top');
    await expect(inViewport(contentOf(host).getBoundingClientRect())).toBe(true);
    await expect(arrowOf(host)!.getAttribute('data-side')).toBe('top');
  },
};

export const Offset: Story = {
  render: () => html`
    <div style="display:flex;gap:16rem;padding:var(--sp-space-section-gap) 0">
      <sp-hover-card open offset="4"><a href="#a">Offset 4</a><span slot="content">Close</span></sp-hover-card>
      <sp-hover-card open offset="24"><a href="#b">Offset 24</a><span slot="content">Far</span></sp-hover-card>
    </div>`,
  play: async ({ canvasElement }) => {
    const [near, far] = [...canvasElement.querySelectorAll<SpHoverCard>('sp-hover-card')];
    await ready(near); await ready(far);
    await waitFor(() => expect(visible(near) && visible(far)).toBe(true));
    const gap = (host: SpHoverCard) => contentOf(host).getBoundingClientRect().top - linkOf(host).getBoundingClientRect().bottom;
    await expect(Math.round(gap(near))).toBe(4);
    await expect(Math.round(gap(far))).toBe(24);
  },
};

const styleNames = ['Atlas', 'Selene', 'Helios', 'Ares'];
export const Styles: Story = {
  render: () => html`
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16rem 8rem;padding:var(--sp-space-section-gap) 0 12rem">
      ${styleNames.map(name => html`<div data-sp-mode-style=${name}><sp-hover-card open arrow><a href="#${name}">${name}</a><span slot="content">Radius, border and elevation follow the ${name} Style.</span></sp-hover-card></div>`)}
    </div>`,
  play: async ({ canvasElement }) => {
    const hosts = [...canvasElement.querySelectorAll<SpHoverCard>('sp-hover-card')];
    for (const host of hosts) await ready(host);
    await waitFor(() => expect(hosts.every(visible)).toBe(true));
    const radius = (host: SpHoverCard) => getComputedStyle(contentOf(host)).borderTopLeftRadius;
    await expect(new Set(hosts.map(radius)).size).toBeGreaterThan(1);
  },
};

export const Appearance: Story = {
  render: () => html`
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10rem 4rem">
      ${[['Light', 'Normal'], ['Dark', 'Normal'], ['Light', 'High'], ['Dark', 'High']].map(([scheme, contrast]) => html`
        <div data-sp-mode-color-scheme=${scheme} data-sp-mode-contrast=${contrast} style="padding:var(--sp-space-section-gap) 12rem 12rem;background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default)">
          <sp-hover-card open arrow><a href="#${scheme}${contrast}" style="color:inherit">${scheme} ${contrast}</a><span slot="content">The card follows the color scheme and contrast.</span></sp-hover-card>
        </div>`)}
    </div>`,
  play: async ({ canvasElement }) => {
    const hosts = [...canvasElement.querySelectorAll<SpHoverCard>('sp-hover-card')];
    for (const host of hosts) await ready(host);
    await waitFor(() => expect(hosts.every(visible)).toBe(true));
    const bg = (host: SpHoverCard) => getComputedStyle(contentOf(host)).backgroundColor;
    await expect(bg(hosts[0])).not.toBe(bg(hosts[1]));
    for (const host of hosts) await expect(getComputedStyle(contentOf(host)).color).not.toBe(bg(host));
  },
};

export const Density: Story = {
  render: () => html`
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8rem;padding:var(--sp-space-section-gap) 0 12rem">
      ${['Relaxed', 'Compact'].map(mode => html`<div data-sp-mode-density=${mode}><sp-hover-card open><a href="#${mode}">${mode}</a>${profile}</sp-hover-card></div>`)}
    </div>`,
  play: async ({ canvasElement }) => {
    const [relaxed, compact] = [...canvasElement.querySelectorAll<SpHoverCard>('sp-hover-card')];
    await ready(relaxed); await ready(compact);
    await waitFor(() => expect(visible(relaxed) && visible(compact)).toBe(true));
    await expect(contentOf(compact).getBoundingClientRect().height).toBeLessThanOrEqual(contentOf(relaxed).getBoundingClientRect().height);
  },
};

export const Directions: Story = {
  render: () => html`
    <div style="display:grid;gap:12rem">
      ${(['ltr', 'rtl'] as const).map(dir => html`
        <div dir=${dir} style="display:flex;justify-content:flex-start;padding:var(--sp-space-section-gap) 12rem 12rem">
          <sp-hover-card open arrow placement="bottom-start" data-dir=${dir}><a href="#${dir}">${dir.toUpperCase()}</a><span slot="content">Aligned to the start edge of the link.</span></sp-hover-card>
        </div>`)}
    </div>`,
  play: async ({ canvasElement }) => {
    const hosts = [...canvasElement.querySelectorAll<SpHoverCard>('sp-hover-card')];
    for (const host of hosts) await ready(host);
    await waitFor(() => expect(hosts.every(visible)).toBe(true));
    const [ltr, rtl] = hosts;
    // `start` follows the reading direction: the card lines up with the link's left edge in LTR and its right edge in RTL.
    await expect(Math.abs(contentOf(ltr).getBoundingClientRect().left - linkOf(ltr).getBoundingClientRect().left)).toBeLessThan(2);
    await expect(Math.abs(contentOf(rtl).getBoundingClientRect().right - linkOf(rtl).getBoundingClientRect().right)).toBeLessThan(2);
    const arrowCenter = (host: SpHoverCard) => { const r = arrowOf(host)!.getBoundingClientRect(); return r.left + r.width / 2; };
    const linkCenter = (host: SpHoverCard) => { const r = linkOf(host).getBoundingClientRect(); return r.left + r.width / 2; };
    await expect(Math.abs(arrowCenter(rtl) - linkCenter(rtl))).toBeLessThan(3);
  },
};

export const Motion: Story = {
  render: () => html`<div style="padding:var(--sp-space-section-gap) 0"><sp-hover-card open-delay="0" close-delay="0">${trigger}${profile}</sp-hover-card></div>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpHoverCard>('sp-hover-card')!;
    await ready(host);
    // The card fades and scales in with the Motion tokens. Reduced motion keeps the fade and drops the scale.
    const style = getComputedStyle(contentOf(host));
    await expect(parseFloat(style.transitionDuration)).toBeGreaterThan(0);
    if (reduced()) await expect(style.transitionProperty).toBe('opacity');
    else await expect(style.transitionProperty).toContain('scale');
    await userEvent.hover(boxOf(host));
    await waitFor(() => expect(host.open).toBe(true));
    await settled(host);
    await expect(visible(host)).toBe(true);
  },
};

export const InText: Story = {
  render: () => html`
    <p style="margin:var(--sp-space-section-gap) 0;max-inline-size:44ch">
      Hover cards fit inline with prose, such as a mention of
      <sp-hover-card open-delay="50" close-delay="50">${trigger}<span slot="content">Design engineer on the payments team.</span></sp-hover-card>
      or a citation that wraps across
      <sp-hover-card open-delay="50" close-delay="50"><a href="#wrap">two lines of a long linked phrase</a><span slot="content">The preview anchors to the whole phrase.</span></sp-hover-card>
      in the middle of a sentence. ${nothing}
    </p>`,
  play: async ({ canvasElement }) => {
    const hosts = [...canvasElement.querySelectorAll<SpHoverCard>('sp-hover-card')];
    for (const host of hosts) await ready(host);
    await userEvent.hover(boxOf(hosts[0]));
    await waitFor(() => expect(visible(hosts[0])).toBe(true));
    // The card is a separate surface, so the paragraph around the link keeps its layout.
    await expect(slottedVisible(linkOf(hosts[0]))).toBe(true);
    await userEvent.unhover(boxOf(hosts[0]));
    await waitFor(() => expect(hosts[0].open).toBe(false));
  },
};
