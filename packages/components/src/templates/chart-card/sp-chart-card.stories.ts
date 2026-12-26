import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import './define.js';
import type { ChartCardVariant, ChartRange, SpChartCard } from './sp-chart-card.js';
import { niceTicks } from './sp-chart-card.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const wave = (i: number, base: number, slope: number, amp: number, seed: number) => Math.round(base + slope * i + Math.sin(i * 0.9 + seed) * amp + Math.cos(i * 0.37 + seed) * amp * 0.5);
const days = (n: number, base: number) => Array.from({ length: n }, (_, i) => ({
  label: `${MONTHS[2 + Math.floor((i + 1) / 31)]} ${((i) % 31) + 1}`,
  current: wave(i, base, base * 0.01, base * 0.08, 1),
  comparison: wave(i, base * 0.9, base * 0.006, base * 0.07, 2.4),
}));
const sampleRanges = (): ChartRange[] => [
  { value: '7d', label: '7d', points: days(7, 1200) },
  { value: '30d', label: '30d', points: days(30, 1100) },
  { value: '12m', label: '12m', points: MONTHS.map((m, i) => ({ label: m, current: wave(i, 31000, 900, 2500, 1), comparison: wave(i, 27000, 700, 2200, 2.4) })) },
];

type Args = { heading: string; variant: ChartCardVariant; animate: boolean };
const meta: Meta<Args> = {
  title: 'Templates/Chart Card',
  component: 'sp-chart-card',
  args: { heading: 'Active users', variant: 'line', animate: false },
  argTypes: { variant: { options: ['line', 'area', 'bars'], control: 'inline-radio' } },
  render: a => html`<div style="max-inline-size:44rem"><sp-chart-card heading=${a.heading} description="Daily unique users who signed in" variant=${a.variant} ?animate=${a.animate} .ranges=${sampleRanges()}></sp-chart-card></div>`,
  parameters: { layout: 'padded', docs: { description: { component: 'A hand-written SVG line chart in a Card: current series against a dashed comparison, a range switch, legend toggles that fade a series out, and a pointer and keyboard crosshair with a readout. The plot is one focusable stop with a summary name; arrow keys move the point instantly and a visually hidden table lists every value. Variants: line, area, bars. Events: `sp-chart-card-range-change`, `sp-chart-card-series-toggle`, `sp-chart-card-inspect`. Slots: heading, description, actions.' } } },
};
export default meta;
type Story = StoryObj<Args>;

const host = (root: HTMLElement) => root.querySelector<SpChartCard>('sp-chart-card')!;
const q = <T extends Element = HTMLElement>(el: SpChartCard, s: string) => el.shadowRoot!.querySelector<T & Element>(s) as T;
const ready = async (el: SpChartCard) => { await el.updateComplete; await waitFor(() => expect(el._size.width).toBeGreaterThan(0)); await el.updateComplete; };

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const el = host(canvasElement); await ready(el);
    const inspect = fn(), toggle = fn(), range = fn();
    el.addEventListener('sp-chart-card-inspect', e => inspect((e as CustomEvent).detail.index));
    el.addEventListener('sp-chart-card-series-toggle', e => toggle((e as CustomEvent).detail));
    el.addEventListener('sp-chart-card-range-change', e => range((e as CustomEvent).detail));
    const plot = q<HTMLElement>(el, '.plot');
    await expect(plot.getAttribute('aria-label')).toMatch(/^Line chart of Active users, 7d, 7 points from Mar 1 to Mar 7\. Latest This period/);
    await expect(el.shadowRoot!.querySelectorAll('table.sr tbody tr').length).toBe(7);
    // Keyboard: focus starts on the latest point, arrows move it instantly, and each move is announced.
    plot.focus();
    await el.updateComplete;
    await expect(el._active).toBe(6);
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
    await expect(el._active).toBe(4);
    await expect(q(el, '[aria-live]').textContent).toMatch(/^Mar 5: This period [\d,]+, Previous period [\d,]+$/);
    await userEvent.keyboard('{Home}');
    await expect(el._active).toBe(0);
    await expect(q(el, '.tooltip')).toBeTruthy();
    await userEvent.keyboard('{Escape}');
    await expect(el._active).toBe(null);
    await expect(inspect).toHaveBeenLastCalledWith(null);
    // Legend: hiding the comparison fades its group and drops it from the readout.
    await userEvent.click(q<HTMLElement>(el, '.toggle-comparison'));
    await expect(toggle).toHaveBeenCalledWith({ series: 'comparison', visible: false });
    await expect(q(el, '.series-comparison').hasAttribute('data-hidden')).toBe(true);
    await waitFor(() => expect(getComputedStyle(q(el, '.series-comparison')).opacity).toBe('0'));
    // Pointer: the crosshair snaps to the nearest position.
    const box = plot.getBoundingClientRect();
    plot.dispatchEvent(new PointerEvent('pointermove', { clientX: box.right - 2, clientY: box.top + 20, bubbles: true }));
    await el.updateComplete;
    await expect(el._active).toBe(6);
    await expect(q(el, '.tooltip').textContent).not.toMatch(/Previous period/);
  },
};

export const RangeSwitch: Story = {
  play: async ({ canvasElement }) => {
    const el = host(canvasElement); await ready(el);
    const range = fn(); el.addEventListener('sp-chart-card-range-change', e => range((e as CustomEvent).detail));
    await customElements.whenDefined('ui-segmented-control');
    const control = q(el, 'sp-segmented-control')!;
    await waitFor(() => expect(control.shadowRoot!.querySelectorAll('[role="radio"]').length).toBe(3));
    const radio = [...control.shadowRoot!.querySelectorAll<HTMLElement>('[role="radio"]')].find(r => r.textContent!.trim() === '12m')!;
    await userEvent.click(radio);
    await expect(range).toHaveBeenCalledWith({ range: '12m', previous: '7d' });
    await el.updateComplete;
    await expect(el.shadowRoot!.querySelectorAll('table.sr tbody tr').length).toBe(12);
    // Compact ticks once the axis passes 10,000.
    await expect([...el.shadowRoot!.querySelectorAll('.axis-y text')].map(t => t.textContent)).toContain('10K');
  },
};

export const Area: Story = { args: { variant: 'area' }, play: async ({ canvasElement }) => { const el = host(canvasElement); await ready(el); await expect(q(el, '.area')).toBeTruthy(); } };

export const Bars: Story = {
  args: { variant: 'bars' },
  play: async ({ canvasElement }) => {
    const el = host(canvasElement); await ready(el);
    const bars = el.shadowRoot!.querySelectorAll<SVGPathElement>('.bar');
    await expect(bars.length).toBe(14);
    // Bars never pass 24px.
    for (const bar of bars) await expect(bar.getBBox().width).toBeLessThanOrEqual(24.01);
    await expect(q(el, '.plot').getAttribute('aria-label')).toMatch(/^Bar chart/);
  },
};

export const Entrance: Story = {
  args: { animate: true },
  play: async ({ canvasElement }) => {
    const el = host(canvasElement); await el.updateComplete;
    await expect(el.hasAttribute('data-entering')).toBe(true);
    await waitFor(() => expect(el.hasAttribute('data-entering')).toBe(false), { timeout: 3000 });
  },
};

export const NoComparison: Story = {
  render: () => html`<div style="max-inline-size:44rem"><sp-chart-card heading="Signups" .ranges=${sampleRanges().map(r => ({ ...r, points: r.points.map(p => ({ label: p.label, current: p.current })) }))}></sp-chart-card></div>`,
  play: async ({ canvasElement }) => { const el = host(canvasElement); await el.updateComplete; await expect(q(el, '.toggle-comparison')).toBeNull(); },
};

export const Ticks: Story = {
  render: () => html`<p>Nice ticks from zero.</p>`,
  play: async () => {
    await expect(niceTicks(1330)).toEqual([0, 500, 1000, 1500]);
    await expect(niceTicks(37000)).toEqual([0, 10000, 20000, 30000, 40000]);
    await expect(niceTicks(0)).toEqual([0, 1]);
  },
};

export const Styles: Story = {
  render: () => html`<div style="display:grid;gap:var(--sp-space-stack-gap);grid-template-columns:repeat(auto-fit,minmax(min(100%,22rem),1fr))">${['Atlas', 'Selene', 'Helios', 'Ares'].map(style => html`<section data-sp-mode-style=${style}><sp-chart-card heading=${style} .ranges=${sampleRanges()}></sp-chart-card></section>`)}</div>`,
};

export const Dark: Story = {
  render: () => html`<section data-sp-mode-color-scheme="Dark" style="padding:var(--sp-space-surface-padding);background:var(--sp-color-background-default);max-inline-size:44rem"><sp-chart-card heading="Active users" variant="area" .ranges=${sampleRanges()}></sp-chart-card></section>`,
};

export const Density: Story = {
  render: () => html`<div style="display:grid;gap:var(--sp-space-stack-gap);max-inline-size:44rem">${['Relaxed', 'Compact'].map(density => html`<section data-sp-mode-density=${density}><sp-chart-card heading=${density} .ranges=${sampleRanges()}></sp-chart-card></section>`)}</div>`,
};

export const RTL: Story = {
  render: () => html`<div dir="rtl" style="max-inline-size:44rem"><sp-chart-card heading="المستخدمون النشطون" current-label="هذه الفترة" comparison-label="الفترة السابقة" .ranges=${sampleRanges()}></sp-chart-card></div>`,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement); await ready(el);
    // The time axis stays left to right; the card chrome mirrors.
    await expect(getComputedStyle(q(el, '.plot')).direction).toBe('ltr');
    await expect(getComputedStyle(q(el, '.legend')).direction).toBe('rtl');
  },
};

export const NarrowViewport: Story = {
  render: () => html`<div style="inline-size:320px;max-inline-size:100%"><sp-chart-card heading="Active users" .ranges=${sampleRanges()}></sp-chart-card></div>`,
  play: async ({ canvasElement }) => { const el = host(canvasElement); await ready(el); await expect(el.scrollWidth).toBeLessThanOrEqual(el.clientWidth + 1); },
};
