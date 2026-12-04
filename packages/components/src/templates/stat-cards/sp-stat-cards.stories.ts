import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import './define.js';
import type { SpStatCards, StatCardsVariant, StatPeriod } from './sp-stat-cards.js';

// Deterministic sample series: a gentle trend plus a repeatable wobble, so stories and tests are stable.
const series = (n: number, start: number, end: number, wobble: number, seed: number) =>
  Array.from({ length: n }, (_, i) => Math.round((start + ((end - start) * i) / (n - 1) + Math.sin(i * 1.7 + seed) * wobble) * 1e5) / 1e5);

const samplePeriods = (target = false): StatPeriod[] => [
  { value: '7d', label: '7d', comparison: 'vs previous 7 days', metrics: [
    { id: 'revenue', label: 'Revenue', value: 48210, previous: 44380, trend: series(7, 6100, 7400, 300, 1), format: { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }, ...(target ? { target: 60000 } : {}) },
    { id: 'users', label: 'Active users', value: 3842, previous: 3910, trend: series(7, 560, 540, 30, 2), ...(target ? { target: 5000 } : {}) },
    { id: 'conversion', label: 'Conversion rate', value: 0.0412, previous: 0.0412, trend: series(7, 0.04, 0.042, 0.002, 3), format: { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }, ...(target ? { target: 0.05 } : {}) },
    { id: 'churn', label: 'Churn', value: 0.018, previous: 0.021, trend: series(7, 0.022, 0.018, 0.001, 4), format: { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }, better: 'down', ...(target ? { target: 0.015 } : {}) },
  ] },
  { value: '30d', label: '30d', comparison: 'vs previous 30 days', metrics: [
    { id: 'revenue', label: 'Revenue', value: 196400, previous: 171250, trend: series(30, 5400, 7200, 500, 1), format: { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }, ...(target ? { target: 240000 } : {}) },
    { id: 'users', label: 'Active users', value: 12904, previous: 11720, trend: series(30, 380, 470, 40, 2), ...(target ? { target: 15000 } : {}) },
    { id: 'conversion', label: 'Conversion rate', value: 0.0398, previous: 0.0371, trend: series(30, 0.036, 0.041, 0.003, 3), format: { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }, ...(target ? { target: 0.05 } : {}) },
    { id: 'churn', label: 'Churn', value: 0.024, previous: 0.02, trend: series(30, 0.019, 0.025, 0.002, 4), format: { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }, better: 'down', ...(target ? { target: 0.015 } : {}) },
  ] },
  { value: '90d', label: '90d', comparison: 'vs previous 90 days', metrics: [
    { id: 'revenue', label: 'Revenue', value: 552900, previous: 498300, trend: series(90, 5000, 7100, 700, 1), format: { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }, ...(target ? { target: 600000 } : {}) },
    { id: 'users', label: 'Active users', value: 31250, previous: 26880, trend: series(90, 280, 420, 50, 2), ...(target ? { target: 30000 } : {}) },
    { id: 'conversion', label: 'Conversion rate', value: 0.0385, previous: 0.0389, trend: series(90, 0.039, 0.038, 0.003, 3), format: { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }, ...(target ? { target: 0.05 } : {}) },
    { id: 'churn', label: 'Churn', value: 0.021, previous: 0.023, trend: series(90, 0.024, 0.02, 0.002, 4), format: { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }, better: 'down', ...(target ? { target: 0.015 } : {}) },
  ] },
];

type Args = { heading: string; variant: StatCardsVariant; animate: boolean };
const meta: Meta<Args> = {
  title: 'Templates/Stat Cards',
  component: 'sp-stat-cards',
  args: { heading: 'Overview', variant: 'default', animate: false },
  argTypes: { variant: { options: ['default', 'compact', 'target'], control: 'inline-radio' } },
  render: a => html`<sp-stat-cards heading=${a.heading} variant=${a.variant} ?animate=${a.animate} .periods=${samplePeriods(a.variant === 'target')}></sp-stat-cards>`,
  parameters: { layout: 'padded', docs: { description: { component: 'A row of two to four headline metrics with formatted values, delta badges and sparklines. The period switch rolls values and morphs sparklines; a keyboard switch is instant. With `animate` the cards enter staggered, sparklines draw in and values roll up from zero. Events: `sp-stat-cards-period-change`. Slots: heading, actions. Parts: base, header, heading, period, grid, card, label, value, delta, comparison, sparkline, target.' } } },
};
export default meta;
type Story = StoryObj<Args>;

const host = (root: HTMLElement) => root.querySelector<SpStatCards>('sp-stat-cards')!;
const values = (el: SpStatCards) => [...el.shadowRoot!.querySelectorAll('.value')].map(v => v.textContent!.trim());
const radio = (el: SpStatCards, label: string) => [...el.shadowRoot!.querySelector('sp-segmented-control')!.shadowRoot!.querySelectorAll<HTMLElement>('[role="radio"]')].find(r => r.textContent!.trim() === label)!;
const ready = async (el: SpStatCards) => { await el.updateComplete; await customElements.whenDefined('ui-segmented-control'); await waitFor(() => expect(radio(el, '30d')).toBeTruthy()); };

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const el = host(canvasElement); await ready(el);
    const spy = fn(); el.addEventListener('sp-stat-cards-period-change', e => spy((e as CustomEvent).detail));
    await expect(values(el)).toEqual(['$48,210', '3,842', '4.1%', '1.8%']);
    // Delta tones: revenue up (good), users down (bad), conversion flat, churn down (good, because less is better).
    const tones = [...el.shadowRoot!.querySelectorAll('sp-badge')].map(b => `${b.getAttribute('tone')}:${b.dataset.direction}`);
    await expect(tones).toEqual(['success:up', 'danger:down', 'neutral:flat', 'success:down']);
    await expect(el.shadowRoot!.querySelectorAll('.spark').length).toBe(4);
    await expect(el.shadowRoot!.querySelector('sp-badge .sr')!.textContent).toBe('Up 8.6% vs previous 7 days');
    // A pointer switch rolls: mid-roll the value is between the two numbers, then it settles.
    await userEvent.click(radio(el, '30d'));
    await expect(spy).toHaveBeenCalledWith({ period: '30d', previous: '7d' });
    await expect(el.period).toBe('30d');
    await waitFor(() => expect(values(el)).toEqual(['$196,400', '12,904', '4.0%', '2.4%']), { timeout: 2000 });
    await expect(el.shadowRoot!.querySelector('.figure .sr')!.textContent).toBe('$196,400');
  },
};

export const KeyboardSwitchIsInstant: Story = {
  play: async ({ canvasElement }) => {
    const el = host(canvasElement); await ready(el);
    radio(el, '7d').focus();
    await userEvent.keyboard('{ArrowRight}');
    await el.updateComplete;
    // No roll: the next frame already shows the new numbers.
    await expect(el.period).toBe('30d');
    await expect(values(el)[0]).toBe('$196,400');
  },
};

export const Compact: Story = {
  args: { variant: 'compact' },
  play: async ({ canvasElement }) => {
    const el = host(canvasElement); await el.updateComplete;
    await expect(el.shadowRoot!.querySelectorAll('.spark').length).toBe(0);
    await expect(el.shadowRoot!.querySelectorAll('sp-badge').length).toBe(4);
  },
};

export const WithTarget: Story = {
  args: { variant: 'target' },
  play: async ({ canvasElement }) => {
    const el = host(canvasElement); await el.updateComplete;
    const bars = [...el.shadowRoot!.querySelectorAll('sp-progress')];
    await expect(bars.length).toBe(4);
    await expect(bars[0].getAttribute('label')).toBe('Goal $60,000');
    await expect(Math.round(Number(bars[0].getAttribute('value')))).toBe(80);
  },
};

export const Entrance: Story = {
  args: { animate: true },
  play: async ({ canvasElement }) => {
    const el = host(canvasElement); await el.updateComplete;
    await expect(el.hasAttribute('data-entering')).toBe(true);
    await waitFor(() => expect(el.hasAttribute('data-entering')).toBe(false), { timeout: 3000 });
    await expect(values(el)[0]).toBe('$48,210');
  },
};

export const TwoMetrics: Story = {
  render: () => html`<sp-stat-cards heading="Billing" .periods=${samplePeriods().map(p => ({ ...p, metrics: p.metrics.slice(0, 2) }))}></sp-stat-cards>`,
};

export const Styles: Story = {
  render: () => html`<div style="display:grid;gap:var(--sp-space-stack-gap)">${['Atlas', 'Selene', 'Helios', 'Ares'].map(style => html`<section data-sp-mode-style=${style}><sp-stat-cards heading=${style} .periods=${samplePeriods()}></sp-stat-cards></section>`)}</div>`,
};

export const Dark: Story = {
  render: () => html`<section data-sp-mode-color-scheme="Dark" style="padding:var(--sp-space-surface-padding);background:var(--sp-color-background-default);color:var(--sp-color-foreground-default)"><sp-stat-cards heading="Overview" .periods=${samplePeriods()}></sp-stat-cards></section>`,
};

export const Density: Story = {
  render: () => html`<div style="display:grid;gap:var(--sp-space-stack-gap)">${['Relaxed', 'Compact'].map(density => html`<section data-sp-mode-density=${density}><sp-stat-cards heading=${density} .periods=${samplePeriods()}></sp-stat-cards></section>`)}</div>`,
};

export const RTL: Story = {
  render: () => html`<div dir="rtl"><sp-stat-cards heading="نظرة عامة" locale="ar" .periods=${samplePeriods()}></sp-stat-cards></div>`,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement); await el.updateComplete;
    await expect(getComputedStyle(el.shadowRoot!.querySelector('.header')!).direction).toBe('rtl');
  },
};

export const NarrowViewport: Story = {
  render: () => html`<div style="inline-size:320px;max-inline-size:100%"><sp-stat-cards heading="Overview" .periods=${samplePeriods()}></sp-stat-cards></div>`,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement); await el.updateComplete;
    await expect(el.scrollWidth).toBeLessThanOrEqual(el.clientWidth + 1);
  },
};
