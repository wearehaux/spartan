import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import './define.js';
import '../../components/card/define.js';
import type { EmptyStateKind, EmptyStateSize, SpEmptyState } from './sp-empty-state.js';

type Args = { heading: string; description: string; kind: EmptyStateKind; size: EmptyStateSize; primaryAction: string; secondaryAction: string; learnMoreHref: string; animate: boolean; onAction: (e: Event) => void };


const meta: Meta<Args> = {
  title: 'Templates/Empty State',
  component: 'sp-empty-state',
  args: { heading: 'No projects yet', description: 'Projects group tasks, files and reports for one goal. Create one to get your team started.', kind: 'default', size: 'md', primaryAction: 'New project', secondaryAction: 'Import', learnMoreHref: '#projects', animate: false, onAction: fn() },
  argTypes: { kind: { options: ['default', 'search', 'error'], control: 'inline-radio' }, size: { options: ['sm', 'md', 'lg'], control: 'inline-radio' }, onAction: { table: { disable: true } } },
  render: a => html`<sp-empty-state heading=${a.heading} description=${a.description} kind=${a.kind} size=${a.size} primary-action=${a.primaryAction} secondary-action=${a.secondaryAction} learn-more-href=${a.learnMoreHref} ?animate=${a.animate} @sp-empty-state-action=${a.onAction}></sp-empty-state>`,
  parameters: {
    layout: 'padded',
    docs: { description: { component: 'A centered empty state: a token-colored illustration (a raised tile with a glyph over two fanned ghost cards), a title, a description, primary and secondary actions and a "Learn more" link. Kinds: default, search (no results) and error. Sizes sm, md and lg. With `animate` the pieces enter split and staggered, 80ms apart, under 400ms.' } },
  },
};
export default meta;
type Story = StoryObj<Args>;

const host = (root: HTMLElement) => root.querySelector<SpEmptyState>('sp-empty-state')!;
const stack = 'display:grid;gap:var(--sp-density-space-4);max-inline-size:100%;min-inline-size:0';

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    const root = el.shadowRoot!;
    await expect(root.querySelector('.heading')!.getAttribute('role')).toBe('heading');
    await expect(root.querySelector('.illustration')!.getAttribute('aria-hidden')).toBe('true');
    await userEvent.click(root.querySelector<HTMLElement>('.primary')!);
    await userEvent.click(root.querySelector<HTMLElement>('.secondary')!);
    await expect(args.onAction).toHaveBeenCalledTimes(2);
    await expect((args.onAction as ReturnType<typeof fn>).mock.calls.map(c => c[0].detail.action)).toEqual(['primary', 'secondary']);
    await expect(root.querySelector('.learn-more')!.getAttribute('href')).toBe('#projects');
  },
};

export const SearchNoResults: Story = {
  render: () => html`<sp-empty-state kind="search" heading="No results for “quarterly”" description="Check the spelling or remove a filter to see more projects." primary-action="Clear filters" secondary-action="New project"></sp-empty-state>`,
};

export const Error: Story = {
  render: () => html`<sp-empty-state kind="error" heading="We couldn’t load reports" description="The connection timed out. Your data is safe; try again in a moment." primary-action="Try again" learn-more-href="#status" learn-more-label="Check system status"></sp-empty-state>`,
};

export const Small: Story = {
  render: () => html`<div style="max-inline-size:24rem"><sp-card><span slot="title">Invoices</span><sp-empty-state size="sm" heading="No invoices yet" description="Invoices appear here after your first billing cycle." secondary-action="View plans"></sp-empty-state></sp-card></div>`,
};

export const Sizes: Story = {
  render: () => html`<div style=${stack}>${(['sm', 'md', 'lg'] as EmptyStateSize[]).map(size => html`<sp-empty-state size=${size} heading=${'Size ' + size} description="Nothing here yet." primary-action="Create"></sp-empty-state>`)}</div>`,
};

/** The pieces enter split and staggered. The play test checks the timing stays under 400ms. */
export const Entrance: Story = {
  args: { animate: true },
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    await waitFor(() => expect(el.hasAttribute('data-entering')).toBe(true));
    const pieces = [...el.shadowRoot!.querySelectorAll<HTMLElement>('.piece')];
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const ends = pieces.map(p => { const a = p.getAnimations()[0]; const t = a?.effect?.getComputedTiming(); return Number(t?.endTime ?? 0); });
      await expect(Math.max(...ends)).toBeLessThanOrEqual(400);
    }
    el.play();
    await expect(el.hasAttribute('data-entering')).toBe(true);
  },
};

export const Styles: Story = {
  render: () => html`<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr));gap:var(--sp-density-space-4)">${['Atlas', 'Selene', 'Helios', 'Ares'].map(style => html`<section data-sp-mode-style=${style}><sp-card><span slot="title">${style}</span><sp-empty-state size="sm" heading="No members" description="Invite people to collaborate." primary-action="Invite"></sp-empty-state></sp-card></section>`)}</div>`,
};

export const Dark: Story = {
  render: () => html`<section data-sp-mode-color-scheme="Dark" style="${stack};padding:var(--sp-density-space-6);background:var(--sp-color-background-default);color:var(--sp-color-foreground-default)"><sp-empty-state heading="No projects yet" description="Create one to get started." primary-action="New project" secondary-action="Import" learn-more-href="#"></sp-empty-state><sp-empty-state kind="error" size="sm" heading="Sync failed" description="Try again in a moment." primary-action="Retry"></sp-empty-state></section>`,
};

export const Density: Story = {
  render: () => html`<div style=${stack}>${['Relaxed', 'Compact'].map(density => html`<section data-sp-mode-density=${density}><strong>${density}</strong><sp-empty-state kind="search" heading="No results" description="Try a different keyword." primary-action="Clear search"></sp-empty-state></section>`)}</div>`,
};

export const RTL: Story = {
  render: () => html`<section dir="rtl"><sp-empty-state heading="لا توجد مشاريع بعد" description="أنشئ مشروعًا لتبدأ مع فريقك." primary-action="مشروع جديد" secondary-action="استيراد" learn-more-href="#" learn-more-label="اعرف المزيد"></sp-empty-state></section>`,
};
