import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import './define.js';
import type { SpUsageLimit } from './sp-usage-limit.js';
import { scaleCeiling } from './sp-usage-limit.js';

type Args = { spend: number; forecast: number; cap: number; readonly: boolean; animate: boolean };
const meta: Meta<Args> = {
  title: 'Templates/Usage Limit',
  component: 'sp-usage-limit',
  args: { spend: 1240, forecast: 2180, cap: 2500, readonly: false, animate: false },
  render: a => html`<div style="max-inline-size:32rem"><sp-usage-limit heading="Monthly usage" description="Resets on the 1st. Day 14 of 31." spend=${a.spend} forecast=${a.forecast} cap=${a.cap} ?readonly=${a.readonly} ?animate=${a.animate}></sp-usage-limit></div>`,
  parameters: { layout: 'padded', docs: { description: { component: 'Monthly spend against a budget cap: a Meter of spend so far, a dashed forecast marker, a solid cap marker and a Slider that edits the cap. The status (`within`, `forecast-over`, `over`) is said in a badge and, when the forecast or spend passes the cap, an alert that expands. Save emits `sp-usage-limit-save` (cancelable); dragging emits `sp-usage-limit-input`. Slots: heading, description, footer.' } } },
};
export default meta;
type Story = StoryObj<Args>;

const host = (root: HTMLElement) => root.querySelector<SpUsageLimit>('sp-usage-limit')!;
const thumb = async (el: SpUsageLimit) => {
  const slider = el.shadowRoot!.querySelector('sp-slider')!;
  await waitFor(() => expect(slider.shadowRoot!.querySelector('ui-slider-thumb input')).toBeTruthy());
  return slider.shadowRoot!.querySelector<HTMLInputElement>('ui-slider-thumb input')!;
};
const buttons = (el: SpUsageLimit) => [...el.shadowRoot!.querySelectorAll('sp-button')];

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const el = host(canvasElement); await el.updateComplete;
    const input = fn(), save = fn();
    el.addEventListener('sp-usage-limit-input', e => input((e as CustomEvent).detail.cap));
    el.addEventListener('sp-usage-limit-save', e => save((e as CustomEvent).detail));
    await expect(el.status).toBe('within');
    await expect(el.scaleMax).toBe(5000);
    await expect(el.shadowRoot!.querySelector('.notice')!.hasAttribute('data-open')).toBe(false);
    const [reset, saveButton] = buttons(el);
    await expect(saveButton.disabled).toBe(true);
    // Keyboard lowers the cap below the forecast: the warning opens and the cap marker moves without a glide.
    const range = await thumb(el); range.focus();
    for (let i = 0; i < 8; i++) await userEvent.keyboard('{ArrowLeft}');
    await el.updateComplete;
    await expect(el.draft).toBe(2100);
    await expect(input).toHaveBeenLastCalledWith(2100);
    await expect(el.status).toBe('forecast-over');
    await expect(el.getAttribute('status')).toBe('forecast-over');
    await expect(el.hasAttribute('data-instant')).toBe(true);
    await expect(el.shadowRoot!.querySelector('.notice')!.hasAttribute('data-open')).toBe(true);
    await expect(el.shadowRoot!.querySelector('sp-alert')!.textContent).toMatch(/Forecast passes your limit/);
    await expect(el.shadowRoot!.querySelector('sp-badge')!.textContent!.trim()).toBe('Forecast over limit');
    await expect(saveButton.disabled).toBe(false);
    // Save emits the new cap and adopts it.
    await userEvent.click(saveButton);
    await expect(save).toHaveBeenCalledWith({ cap: 2100, previous: 2500 });
    await expect(el.cap).toBe(2100);
    await el.updateComplete;
    await expect(el.shadowRoot!.querySelector('[aria-live]')!.textContent).toBe('Limit saved: $2,100 a month.');
    await expect(saveButton.disabled).toBe(true);
    await expect(reset.disabled).toBe(true);
  },
};

export const ResetAndCancel: Story = {
  play: async ({ canvasElement }) => {
    const el = host(canvasElement); await el.updateComplete;
    const range = await thumb(el); range.focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(el.draft).toBe(2550);
    await userEvent.click(buttons(el)[0]);
    await expect(el.draft).toBe(2500);
    await expect(el.hasAttribute('data-instant')).toBe(false);
    // A cancelled save keeps the cap.
    el.addEventListener('sp-usage-limit-save', e => e.preventDefault(), { once: true });
    range.focus(); await userEvent.keyboard('{ArrowRight}');
    await userEvent.click(buttons(el)[1]);
    await expect(el.cap).toBe(2500);
    await expect(el.draft).toBe(2550);
  },
};

export const OverLimit: Story = {
  args: { spend: 2640, forecast: 4100, cap: 2500 },
  play: async ({ canvasElement }) => {
    const el = host(canvasElement); await el.updateComplete;
    await expect(el.status).toBe('over');
    await expect(el.dataset.band).toBe('critical');
    await expect(el.shadowRoot!.querySelector('sp-alert')!.getAttribute('tone')).toBe('danger');
    await expect(el.shadowRoot!.querySelector('sp-alert')!.textContent).toMatch(/You passed your limit/);
    // The band is in the meter's value text, not printed above the track.
    const meter = el.shadowRoot!.querySelector('sp-meter')!;
    await waitFor(() => expect(meter.shadowRoot!.querySelector('ui-meter')!.getAttribute('aria-valuetext')).toBe('$2,640, over the limit'));
    await expect(meter.shadowRoot!.querySelector<HTMLElement>('.header')!.hidden).toBe(true);
  },
};

export const ReadOnly: Story = {
  args: { readonly: true },
  play: async ({ canvasElement }) => {
    const el = host(canvasElement); await el.updateComplete;
    await expect(buttons(el).length).toBe(0);
    await expect(el.shadowRoot!.querySelector('sp-slider')!.readonly).toBe(true);
    const range = await thumb(el); range.focus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect(el.draft).toBe(2500);
  },
};

export const Entrance: Story = {
  args: { animate: true },
  play: async ({ canvasElement }) => {
    const el = host(canvasElement); await el.updateComplete;
    await expect(el.hasAttribute('data-entering')).toBe(true);
    await waitFor(() => expect(el.shadowRoot!.querySelector('.spend')!.textContent).toBe('$1,240'), { timeout: 2000 });
  },
};

export const Ceiling: Story = {
  render: () => html`<p>Scale ceiling rounds above the largest figure.</p>`,
  play: async () => { await expect(scaleCeiling(1240, 2180, 2500)).toBe(5000); await expect(scaleCeiling(80, 90)).toBe(200); },
};

export const Styles: Story = {
  render: () => html`<div style="display:grid;gap:var(--sp-space-stack-gap);grid-template-columns:repeat(auto-fit,minmax(min(100%,20rem),1fr))">${['Atlas', 'Selene', 'Helios', 'Ares'].map(style => html`<section data-sp-mode-style=${style}><sp-usage-limit heading=${style} spend="1240" forecast="2780" cap="2500"></sp-usage-limit></section>`)}</div>`,
};

export const Dark: Story = {
  render: () => html`<section data-sp-mode-color-scheme="Dark" style="padding:var(--sp-space-surface-padding);background:var(--sp-color-background-default);max-inline-size:32rem"><sp-usage-limit spend="1240" forecast="2780" cap="2500"></sp-usage-limit></section>`,
};

export const Density: Story = {
  render: () => html`<div style="display:grid;gap:var(--sp-space-stack-gap);max-inline-size:32rem">${['Relaxed', 'Compact'].map(density => html`<section data-sp-mode-density=${density}><sp-usage-limit heading=${density} spend="1240" forecast="2180" cap="2500"></sp-usage-limit></section>`)}</div>`,
};

export const RTL: Story = {
  render: () => html`<div dir="rtl" style="max-inline-size:32rem"><sp-usage-limit heading="الاستخدام الشهري" locale="ar" spend="1240" forecast="2180" cap="2500"></sp-usage-limit></div>`,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement); await el.updateComplete;
    // Markers mirror: the forecast marker sits right of the cap marker's mirror image, nearer the inline start.
    const box = (s: string) => el.shadowRoot!.querySelector(`.${s} .line`)!.getBoundingClientRect().left;
    await waitFor(() => expect(box('forecast')).toBeGreaterThan(box('cap')));
  },
};

export const NarrowViewport: Story = {
  render: () => html`<div style="inline-size:320px;max-inline-size:100%"><sp-usage-limit spend="1240" forecast="2780" cap="2500"></sp-usage-limit></div>`,
  play: async ({ canvasElement }) => { const el = host(canvasElement); await el.updateComplete; await expect(el.scrollWidth).toBeLessThanOrEqual(el.clientWidth + 1); },
};
