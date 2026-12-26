import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, userEvent, waitFor } from 'storybook/test';
import { SpNotifications } from './define.js';
import type { NotificationItem } from './sp-notifications.js';

const SAMPLE: NotificationItem[] = [
  { id: 'n1', actor: { name: 'Maya Chen' }, action: 'mentioned you in', target: { label: 'Q3 roadmap', href: '#q3' }, excerpt: 'Can you confirm the billing migration date before Friday?', time: '-4m', mention: true },
  { id: 'n2', actor: { name: 'Jonas Weber' }, action: 'invited you to', target: { label: 'Growth team', href: '#growth' }, time: '-38m', kind: 'invite' },
  { id: 'n3', actor: { name: 'Priya Natarajan' }, action: 'assigned you', target: { label: 'Invoice export fails for EU accounts', href: '#bug-212' }, time: '-2h', kind: 'assign' },
  { id: 'n4', actor: { name: 'Leo Martins' }, action: 'commented on', target: { label: 'Pricing page refresh', href: '#pricing' }, excerpt: 'Looks great. Ship it after the copy review.', time: '-1d', read: true },
  { id: 'n5', actor: { name: 'Ana Souza' }, action: 'changed the status of', target: { label: 'Onboarding checklist', href: '#onboarding' }, time: '-3d', read: true },
];
const ARRIVALS: NotificationItem[] = [
  { id: 'live-1', actor: { name: 'Sam Okafor' }, action: 'replied to your comment on', target: { label: 'Annual plan discount', href: '#discount' }, time: '-0s', mention: true },
  { id: 'live-2', actor: { name: 'Hana Kim' }, action: 'shared', target: { label: 'Churn analysis', href: '#churn' }, time: '-0s' },
];

// package.json marks only src/components/**/define.ts as side effects, so a production build would drop a bare
// `import './define.js'` of a template. Registering here keeps the element in the static Storybook.

type Args = { variant: 'inline' | 'popover'; label: string; animate: boolean };
const meta: Meta<Args> = {
  title: 'Templates/Notifications',
  component: 'sp-notifications',
  args: { variant: 'inline', label: 'Notifications', animate: true },
  argTypes: { variant: { options: ['inline', 'popover'], control: 'inline-radio' } },
  render: a => html`<div style=${box}><sp-notifications variant=${a.variant} label=${a.label} ?animate=${a.animate} .items=${SAMPLE.map(i => ({ ...i }))} @sp-notifications-open=${(e: Event) => e.preventDefault()}></sp-notifications></div>`,
  parameters: {
    layout: 'padded',
    docs: { description: { component: 'An inbox built from Tabs, Avatar, Badge, Button, Icon Button and Popover. Rows show the actor, action, target link, relative time (Intl.RelativeTimeFormat) and an unread dot inside a 44px Mark as read button. Invites carry Accept and Decline. `push(item)` inserts a live arrival at the top with a grid-rows open, a polite announcement and a count tick. Motion: with `animate`, rows stagger in; marking read fades the dot; reduced motion keeps only short fades.' } },
  },
};
export default meta;
type Story = StoryObj<Args>;
const box = 'inline-size:26rem;max-inline-size:100%';
const stack = 'display:grid;gap:var(--sp-space-section-gap);grid-template-columns:repeat(auto-fit,minmax(18rem,1fr));inline-size:100%';

const ready = async (host: SpNotifications) => {
  await host.updateComplete;
  await customElements.whenDefined('ui-tabs');
  await waitFor(() => expect(host.shadowRoot!.querySelector('sp-tabs')).not.toBeNull());
  return host;
};
const rows = (host: SpNotifications) => [...host.shadowRoot!.querySelectorAll<HTMLElement>('.item')];

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const host = await ready(canvasElement.querySelector('sp-notifications')!);
    await expect(rows(host).length).toBe(5);
    await expect(host.unreadCount).toBe(3);
    await expect(host.shadowRoot!.querySelector('time')!.textContent).toMatch(/minutes? ago/);
    const read: string[][] = [];
    host.addEventListener('sp-notifications-read', e => read.push((e as CustomEvent).detail.ids));
    // Mark one read: its dot fades and the count drops.
    await userEvent.click(host.shadowRoot!.querySelector<HTMLButtonElement>('[data-id="n3"] .mark-read')!);
    await waitFor(() => expect(host.unreadCount).toBe(2));
    await expect(read).toEqual([['n3']]);
    await expect(rows(host)[2].hasAttribute('data-unread')).toBe(false);
    // Accept an invite: the buttons give way to a status that takes focus.
    const accept = [...host.shadowRoot!.querySelectorAll('[data-id="n2"] sp-button')][0] as HTMLElement;
    await userEvent.click(accept);
    await waitFor(() => expect(host.items.find(i => i.id === 'n2')!.response).toBe('accepted'));
    await waitFor(() => expect(host.shadowRoot!.activeElement?.classList.contains('status')).toBe(true));
    // Push: a live arrival lands on top, animates once and is announced.
    host.push({ ...ARRIVALS[0] });
    await host.updateComplete;
    await expect(rows(host)[0].dataset.id).toBe('live-1');
    await expect(rows(host)[0].hasAttribute('data-arrived')).toBe(true);
    await waitFor(() => expect(host.shadowRoot!.querySelector('[role="status"]')!.textContent).toContain('New notification: Sam Okafor'));
    // Mark all read.
    await userEvent.click(host.shadowRoot!.querySelector<HTMLElement>('.mark-all')!);
    await waitFor(() => expect(host.unreadCount).toBe(0));
    await expect(read.at(-1)).toEqual(['live-1', 'n1']);
  },
};

export const Tabs: Story = {
  play: async ({ canvasElement }) => {
    const host = await ready(canvasElement.querySelector('sp-notifications')!);
    const tabs: string[] = [];
    host.addEventListener('sp-notifications-tab-change', e => tabs.push((e as CustomEvent).detail.tab));
    host.tab = 'mentions';
    await host.updateComplete;
    await expect(rows(host).map(r => r.dataset.id)).toEqual(['n1']);
    host.tab = 'unread';
    await host.updateComplete;
    await expect(rows(host).map(r => r.dataset.id)).toEqual(['n1', 'n2', 'n3']);
    // A row read inside Unread stays until the tab changes, so the list does not jump under the pointer.
    host.markRead('n1');
    await host.updateComplete;
    await expect(rows(host).length).toBe(3);
    await expect(tabs).toEqual([]);
  },
};

export const Popover: Story = {
  args: { variant: 'popover' },
  render: a => html`<div style="display:flex;justify-content:flex-end;inline-size:28rem;max-inline-size:100%;min-block-size:34rem">
    <sp-notifications variant="popover" label=${a.label} .items=${SAMPLE.map(i => ({ ...i }))} @sp-notifications-open=${(e: Event) => e.preventDefault()}></sp-notifications>
    <sp-button size="sm" variant="secondary" style="margin-inline-start:var(--sp-density-space-4)" @click=${(e: Event) => {
      const host = (e.currentTarget as HTMLElement).previousElementSibling as SpNotifications;
      const next = ARRIVALS[host.items.filter(i => i.id.startsWith('live')).length % ARRIVALS.length];
      host.push({ ...next, id: `${next.id}-${Date.now()}` });
    }}>Simulate arrival</sp-button>
  </div>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpNotifications>('sp-notifications')!;
    await host.updateComplete;
    const trigger = host.shadowRoot!.querySelector<HTMLElement>('sp-icon-button')!;
    await expect(trigger.getAttribute('label')).toBe('Notifications, 3 unread');
    await expect(host.shadowRoot!.querySelector('.count')!.textContent!.trim()).toBe('3');
    host.push({ ...ARRIVALS[1] });
    await host.updateComplete;
    await expect(host.shadowRoot!.querySelector('.count')!.textContent!.trim()).toBe('4');
    await expect(host.shadowRoot!.querySelector('.tick')!.outerHTML).toContain('data-tick');
    const pop = host.shadowRoot!.querySelector('sp-popover')!;
    await waitFor(() => expect(pop.shadowRoot!.querySelector('ui-popover-content')!.getAttribute('data-slot')).toBe('popover-content'));
    await userEvent.click(trigger);
    await waitFor(() => expect(host.open).toBe(true));
    await waitFor(() => expect(host.shadowRoot!.querySelector('.popover-content .item')!.getBoundingClientRect().height > 0).toBe(true));
    // Escape closes it and focus returns to the bell.
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(host.open).toBe(false));
  },
};

export const Empty: Story = {
  render: () => html`<div style=${box}><sp-notifications></sp-notifications></div>`,
  play: async ({ canvasElement }) => {
    const host = await ready(canvasElement.querySelector('sp-notifications')!);
    await expect(host.shadowRoot!.querySelector('.empty-title')!.textContent).toBe('You are all caught up');
    await expect(host.shadowRoot!.querySelector<HTMLElement>('.mark-all')!.hasAttribute('disabled')).toBe(true);
  },
};

export const Styles: Story = {
  render: () => html`<div style=${stack}>${['Atlas', 'Selene', 'Helios', 'Ares'].map(style => html`<section data-sp-mode-style=${style}><sp-notifications label=${style} .items=${SAMPLE.slice(0, 3).map(i => ({ ...i }))}></sp-notifications></section>`)}</div>`,
};

export const Dark: Story = {
  render: () => html`<div data-sp-mode-color-scheme="Dark" style="padding:var(--sp-density-space-6);background:var(--sp-color-background-default);${box}"><sp-notifications .items=${SAMPLE.map(i => ({ ...i }))}></sp-notifications></div>`,
};

export const Density: Story = {
  render: () => html`<div style=${stack}>${['Relaxed', 'Compact'].map(density => html`<section data-sp-mode-density=${density}><sp-notifications label=${density} .items=${SAMPLE.slice(0, 3).map(i => ({ ...i }))}></sp-notifications></section>`)}</div>`,
  play: async ({ canvasElement }) => {
    for (const host of canvasElement.querySelectorAll<SpNotifications>('sp-notifications')) {
      await ready(host);
      for (const mark of host.shadowRoot!.querySelectorAll<HTMLElement>('.mark-read')) {
        const r = mark.getBoundingClientRect();
        await expect(r.width >= 44 && r.height >= 44).toBe(true);
      }
    }
  },
};

export const RTL: Story = {
  render: () => html`<div dir="rtl" style=${box}><sp-notifications label="الإشعارات" .items=${SAMPLE.slice(0, 3).map(i => ({ ...i }))}></sp-notifications></div>`,
  play: async ({ canvasElement }) => {
    const host = await ready(canvasElement.querySelector('sp-notifications')!);
    const row = host.shadowRoot!.querySelector('.row')!.getBoundingClientRect();
    const dot = host.shadowRoot!.querySelector('.mark')!.getBoundingClientRect();
    await expect(dot.left < row.left + row.width / 2).toBe(true);
  },
};

export const Narrow: Story = {
  render: () => html`<div style="inline-size:320px"><sp-notifications .items=${SAMPLE.map(i => ({ ...i }))}></sp-notifications></div>`,
  play: async ({ canvasElement }) => {
    const host = await ready(canvasElement.querySelector('sp-notifications')!);
    await expect(host.scrollWidth <= 320).toBe(true);
  },
};
