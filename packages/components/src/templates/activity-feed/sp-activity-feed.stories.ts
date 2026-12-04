import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, userEvent, waitFor } from 'storybook/test';
import { SpActivityFeed } from './define.js';
import type { ActivityItem } from './sp-activity-feed.js';

const FEED = (): ActivityItem[] => [
  { id: 'a1', time: '-6m', actor: { name: 'Maya Chen' }, icon: 'comment', text: '**Maya Chen** commented on **Q3 roadmap**', detail: 'Moving the billing migration to week 32 so finance can review.' },
  { id: 'a2', time: '-50m', actor: { name: 'Jonas Weber' }, icon: 'status', text: '**Jonas Weber** moved **Invoice export** to **Done**' },
  { id: 'a3', time: '-3h', icon: 'upload', text: '**Priya Natarajan** uploaded **pricing-v4.fig**' },
  { id: 'a4', time: '-1d', actor: { name: 'Leo Martins' }, icon: 'member', text: '**Leo Martins** added **Ana Souza** to **Growth team**' },
  { id: 'a5', time: '-1d', actor: { name: 'Ana Souza' }, icon: 'comment', text: '**Ana Souza** replied on **Onboarding checklist**' },
  { id: 'a6', time: '-3d', icon: 'create', text: '**Sam Okafor** created the project **Annual plan discount**' },
];
const OLDER = (): ActivityItem[] => [
  { id: 'o1', time: '-6d', icon: 'edit', text: '**Hana Kim** renamed **Usage dashboard** to **Usage analytics**' },
  { id: 'o2', time: '-7d', icon: 'delete', text: '**Maya Chen** archived **Legacy invoices**' },
];

/** Noon today, so the day groups do not depend on when the story runs. */
const NOON = (() => { const d = new Date(); d.setHours(12, 0, 0, 0); return d.getTime(); })();

// package.json marks only src/components/**/define.ts as side effects, so a production build would drop a bare
// `import './define.js'` of a template. Registering here keeps the element in the static Storybook.

type Args = { variant: 'default' | 'compact'; filters: boolean; hasMore: boolean; animate: boolean };
const meta: Meta<Args> = {
  title: 'Templates/Activity Feed',
  component: 'sp-activity-feed',
  args: { variant: 'default', filters: false, hasMore: true, animate: true },
  argTypes: { variant: { options: ['default', 'compact'], control: 'inline-radio' } },
  render: a => html`<div style=${box}><sp-activity-feed .now=${NOON} variant=${a.variant} ?filters=${a.filters} ?has-more=${a.hasMore} ?animate=${a.animate} .items=${FEED()}
    @sp-activity-feed-load-more=${(e: Event) => { const host = e.currentTarget as SpActivityFeed; setTimeout(() => { host.appendItems(OLDER()); host.hasMore = false; }, 600); }}></sp-activity-feed></div>`,
  parameters: {
    layout: 'padded',
    docs: { description: { component: 'A timeline grouped by day ("Today", "Yesterday", then Intl dates) with avatar or icon markers, bold entities and a connector line. Built from Avatar, Button and Segmented Control. Load more fires `sp-activity-feed-load-more`; the app calls `appendItems()`. `push(item)` opens a row at the top and announces it. Motion: with `animate`, events stagger in; arrivals open with grid-template-rows; a pointer filter change cross-fades; reduced motion keeps fades only.' } },
  },
};
export default meta;
type Story = StoryObj<Args>;
const box = 'inline-size:34rem;max-inline-size:100%';
const stack = 'display:grid;gap:var(--sp-space-section-gap);grid-template-columns:repeat(auto-fit,minmax(20rem,1fr));inline-size:100%';

const ids = (host: SpActivityFeed) => [...host.shadowRoot!.querySelectorAll<HTMLElement>('.event')].map(e => e.dataset.id);
const days = (host: SpActivityFeed) => [...host.shadowRoot!.querySelectorAll('.day')].map(d => d.textContent);

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpActivityFeed>('sp-activity-feed')!;
    await host.updateComplete;
    await expect(days(host).slice(0, 2)).toEqual(['Today', 'Yesterday']);
    await expect(days(host).length).toBe(3);
    await expect(host.shadowRoot!.querySelector('.sentence strong')!.textContent).toBe('Maya Chen');
    // The last event of a day has no connector below it.
    const last = host.shadowRoot!.querySelector<HTMLElement>('.group .event:last-child')!;
    await expect(getComputedStyle(last, '::before').content).toBe('none');
    // Load more: event, loading state, older page appended with a fade.
    let asked = 0;
    host.addEventListener('sp-activity-feed-load-more', () => asked++);
    await userEvent.click(host.shadowRoot!.querySelector<HTMLElement>('.more')!);
    await expect(asked).toBe(1);
    await expect(host.loading).toBe(true);
    await waitFor(() => expect(ids(host)).toContain('o2'), { timeout: 2000 });
    await expect(host.loading).toBe(false);
    await expect(host.shadowRoot!.querySelector('[data-id="o1"]')!.hasAttribute('data-appended')).toBe(true);
    // Push: a live event opens at the top and is announced.
    host.push({ id: 'live', time: Date.now(), icon: 'edit', text: '**Alex Rivera** changed the due date of **Q3 roadmap**' });
    await host.updateComplete;
    await expect(ids(host)[0]).toBe('live');
    await expect(host.shadowRoot!.querySelector('[data-id="live"]')!.hasAttribute('data-arrived')).toBe(true);
    await waitFor(() => expect(host.shadowRoot!.querySelector('[role="status"]')!.textContent).toBe('Alex Rivera changed the due date of Q3 roadmap'));
  },
};

export const Compact: Story = {
  args: { variant: 'compact', hasMore: false },
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpActivityFeed>('sp-activity-feed')!;
    await host.updateComplete;
    await expect(host.shadowRoot!.querySelector('.marker sp-avatar')).toBeNull();
    await expect(host.shadowRoot!.querySelector('.detail')).toBeNull();
  },
};

export const WithFilters: Story = {
  args: { filters: true, hasMore: false },
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpActivityFeed>('sp-activity-feed')!;
    await host.updateComplete;
    const changes: string[] = [];
    host.addEventListener('sp-activity-feed-filter-change', e => changes.push((e as CustomEvent).detail.filter));
    const control = host.shadowRoot!.querySelector('sp-segmented-control')!;
    await customElements.whenDefined('ui-segmented-control');
    await waitFor(() => expect(control.shadowRoot!.querySelectorAll('[part~="item"]').length).toBe(3));
    await userEvent.click(control.shadowRoot!.querySelectorAll<HTMLElement>('[part~="item"]')[1]);
    await waitFor(() => expect(host.filter).toBe('comment'));
    await expect(ids(host)).toEqual(['a1', 'a5']);
    await expect(changes).toEqual(['comment']);
    await userEvent.click(control.shadowRoot!.querySelectorAll<HTMLElement>('[part~="item"]')[2]);
    await waitFor(() => expect(ids(host)).toEqual(['a2', 'a3', 'a4', 'a6']));
  },
};

export const Empty: Story = {
  render: () => html`<div style=${box}><sp-activity-feed .now=${NOON} filters></sp-activity-feed></div>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpActivityFeed>('sp-activity-feed')!;
    await host.updateComplete;
    await expect(host.shadowRoot!.querySelector('.empty-title')!.textContent).toBe('No activity yet');
  },
};

export const Styles: Story = {
  render: () => html`<div style=${stack}>${['Atlas', 'Selene', 'Helios', 'Ares'].map(style => html`<section data-sp-mode-style=${style}><sp-activity-feed .now=${NOON} label=${style} .items=${FEED().slice(0, 3)}></sp-activity-feed></section>`)}</div>`,
};

export const Dark: Story = {
  render: () => html`<div data-sp-mode-color-scheme="Dark" style="padding:var(--sp-density-space-6);background:var(--sp-color-background-default);${box}"><sp-activity-feed .now=${NOON} filters has-more .items=${FEED()}></sp-activity-feed></div>`,
};

export const Density: Story = {
  render: () => html`<div style=${stack}>${['Relaxed', 'Compact'].map(density => html`<section data-sp-mode-density=${density}><sp-activity-feed .now=${NOON} label=${density} has-more .items=${FEED().slice(0, 3)}></sp-activity-feed></section>`)}</div>`,
};

export const RTL: Story = {
  render: () => html`<div dir="rtl" style=${box}><sp-activity-feed .now=${NOON} label="النشاط" .items=${FEED().slice(0, 3)}></sp-activity-feed></div>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpActivityFeed>('sp-activity-feed')!;
    await host.updateComplete;
    const row = host.shadowRoot!.querySelector('.inner')!.getBoundingClientRect();
    const marker = host.shadowRoot!.querySelector('.marker')!.getBoundingClientRect();
    await expect(marker.right > row.left + row.width / 2).toBe(true);
  },
};
