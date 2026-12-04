import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import './define.js';
import '../button/define.js';
import type { CalendarMode, DatePickerAppearance, DatePickerPreset, DatePickerSize, SpDatePicker } from './define.js';

// Every story pins `today` so the grid and the presets do not depend on the day the suite runs.
const TODAY = '2026-10-16';
const rangePresets: DatePickerPreset[] = [
  { label: 'Today', value: '2026-10-16,2026-10-16' },
  { label: 'Last 7 days', value: '2026-10-10,2026-10-16' },
  { label: 'Last 30 days', value: '2026-09-17,2026-10-16' },
  { label: 'This month', value: '2026-10-01,2026-10-31' },
  { label: 'Last month', value: '2026-09-01,2026-09-30' },
];

type Args = { label: string; description: string; error: string; mode: CalendarMode; value: string; months: number; size: DatePickerSize; appearance: DatePickerAppearance; disabled: boolean; readOnly: boolean; required: boolean; clearable: boolean; onInput: (event: Event) => void; onChange: (event: Event) => void };
const meta: Meta<Args> = {
  title: 'Components/Date Picker',
  component: 'sp-date-picker',
  args: { label: 'Due date', description: 'Type a date or open the calendar', error: '', mode: 'single', value: '2026-10-16', months: 1, size: 'base', appearance: 'default', disabled: false, readOnly: false, required: false, clearable: false, onInput: fn(), onChange: fn() },
  argTypes: {
    mode: { control: 'inline-radio', options: ['single', 'range'] },
    months: { control: 'inline-radio', options: [1, 2] },
    size: { control: 'inline-radio', options: ['sm', 'base'] },
    appearance: { control: 'inline-radio', options: ['default', 'outlined', 'filled'] },
    onInput: { table: { disable: true } },
    onChange: { table: { disable: true } },
  },
  render: a => html`<sp-date-picker today=${TODAY} locale="en-US" label=${a.label} description=${a.description} error=${a.error} mode=${a.mode} value=${a.value} months=${a.months} size=${a.size} appearance=${a.appearance} ?disabled=${a.disabled} ?readonly=${a.readOnly} ?required=${a.required} ?clearable=${a.clearable} @input=${a.onInput} @change=${a.onChange}></sp-date-picker>`,
  parameters: {
    layout: 'padded',
    docs: { description: { component: 'Date field on ui-sdk Date Picker: a typed input in the locale\'s order and a trigger that opens the calendar in a top-layer popup. Everything renders in one shadow root. Values are ISO dates; `mode="range"` adds an end input and the value is `start,end`. Form associated: `name` (or `start-name` and `end-name`), `required`, bad typed input, disabled fieldsets and reset. `presets` (or `sp-date-picker-preset` children) adds quick choices such as Last 7 days beside the calendar. The popup enters from the field with the base duration and emphasized curve and leaves faster; pointer month turns slide, keyboard turns are instant. Fires `input`, `change` and `sp-open-change`.' } },
  },
};
export default meta;
type Story = StoryObj<Args>;

const stack = 'display:grid;gap:var(--sp-form-group-gap);max-inline-size:min(100%, 360px)';
const row = 'display:flex;flex-wrap:wrap;gap:var(--sp-space-section-gap);max-inline-size:100%';
const root = (host: SpDatePicker) => host.shadowRoot!;
const day = (host: SpDatePicker, date: string) => root(host).querySelector<HTMLElement>(`ui-calendar-day[value="${date}"]`)!;
const trigger = (host: SpDatePicker) => root(host).querySelector<HTMLButtonElement>('.trigger')!;
const ready = async (canvas: HTMLElement, index = 0) => {
  const host = canvas.querySelectorAll<SpDatePicker>('sp-date-picker')[index];
  await host.updateComplete;
  await waitFor(() => expect(root(host).querySelector('ui-date-picker')?.getAttribute('data-slot')).toBe('date-picker'));
  return host;
};
const openPopup = async (host: SpDatePicker) => {
  await userEvent.click(trigger(host));
  await waitFor(() => expect(host.open).toBe(true));
  await waitFor(() => expect(root(host).querySelectorAll('ui-calendar-day').length).toBeGreaterThan(27));
};

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const host = await ready(canvasElement);
    await waitFor(() => expect(host.input!.value).toBe('10/16/2026'));
    await expect(host.input!.getAttribute('aria-label')).toBe('Due date');
    await openPopup(host);
    await waitFor(() => expect(root(host).activeElement?.getAttribute('value')).toBe('2026-10-16'));
    await userEvent.click(day(host, '2026-10-21'));
    await waitFor(() => expect(host.value).toBe('2026-10-21'));
    await waitFor(() => expect(host.open).toBe(false));
    await expect(args.onInput).toHaveBeenCalledTimes(1);
    await expect(args.onChange).toHaveBeenCalledTimes(1);
    // Typing fires nothing until the date is committed with Enter.
    host.input!.focus(); host.input!.select(); await userEvent.keyboard('{Backspace}');
    await userEvent.keyboard('11/02/2026');
    await expect(args.onInput).toHaveBeenCalledTimes(1);
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(host.value).toBe('2026-11-02'));
    await expect(args.onChange).toHaveBeenCalledTimes(2);
  },
};

export const Range: Story = {
  args: { label: 'Stay', description: '', mode: 'range', value: '2026-10-12,2026-10-16' },
  play: async ({ canvasElement }) => {
    const host = await ready(canvasElement);
    const inputs = root(host).querySelectorAll<HTMLInputElement>('.control');
    await expect(inputs.length).toBe(2);
    await expect(inputs[1].getAttribute('aria-label')).toBe('Stay, End date');
    await openPopup(host);
    await userEvent.click(day(host, '2026-10-20'));
    await expect(host.open).toBe(true);
    await userEvent.click(day(host, '2026-10-23'));
    await waitFor(() => expect(host.value).toBe('2026-10-20,2026-10-23'));
    await waitFor(() => expect(host.open).toBe(false));
  },
};

export const MinMax: Story = {
  render: () => html`<sp-date-picker today=${TODAY} locale="en-US" label="Delivery" description="Between October 5 and November 20" min="2026-10-05" max="2026-11-20" value="2026-10-16"></sp-date-picker>`,
  play: async ({ canvasElement }) => {
    const host = await ready(canvasElement);
    host.input!.focus(); host.input!.select(); await userEvent.keyboard('{Backspace}');
    await userEvent.keyboard('12/25/2026{Enter}');
    await waitFor(() => expect(host.validity.badInput).toBe(true));
    await expect(host.value).toBe('2026-10-16');
  },
};

export const DisabledDates: Story = {
  render: () => html`<sp-date-picker today=${TODAY} locale="en-US" label="Meeting day" description="Weekends and October 20 to 23 are unavailable" .unavailable=${[{ weekday: [0, 6] }, { from: '2026-10-20', to: '2026-10-23' }]}></sp-date-picker>`,
  play: async ({ canvasElement }) => {
    const host = await ready(canvasElement);
    await openPopup(host);
    await expect(day(host, '2026-10-21').hasAttribute('data-unavailable')).toBe(true);
    await userEvent.click(day(host, '2026-10-21'));
    await expect(host.value).toBe('');
  },
};

export const TwoMonths: Story = {
  render: () => html`<sp-date-picker today=${TODAY} locale="en-US" label="Reporting period" mode="range" months="2" value="2026-10-26,2026-11-04"></sp-date-picker>`,
  play: async ({ canvasElement }) => {
    const host = await ready(canvasElement);
    await openPopup(host);
    await expect(root(host).querySelectorAll('[role=grid]').length).toBe(2);
  },
};

export const Presets: Story = {
  render: () => html`<div style=${row}>
    <sp-date-picker today=${TODAY} locale="en-US" label="Created" mode="range" months="2" .presets=${rangePresets}></sp-date-picker>
    <sp-date-picker today=${TODAY} locale="en-US" label="Updated" mode="range">
      <sp-date-picker-preset value="2026-10-10,2026-10-16">Last 7 days</sp-date-picker-preset>
      <sp-date-picker-preset value="2026-09-17,2026-10-16">Last 30 days</sp-date-picker-preset>
    </sp-date-picker></div>`,
  play: async ({ canvasElement }) => {
    const host = await ready(canvasElement);
    await openPopup(host);
    const preset = [...root(host).querySelectorAll<HTMLButtonElement>('.preset')].find(b => b.textContent!.trim() === 'Last 7 days')!;
    await userEvent.click(preset);
    await waitFor(() => expect(host.value).toBe('2026-10-10,2026-10-16'));
    await waitFor(() => expect(host.open).toBe(false));
    const carriers = await ready(canvasElement, 1);
    await expect(root(carriers).querySelectorAll('.preset').length).toBe(2);
  },
};

export const Disabled: Story = {
  render: () => html`<div style=${stack}><sp-date-picker today=${TODAY} locale="en-US" label="Disabled" value="2026-10-16" disabled></sp-date-picker><sp-date-picker today=${TODAY} locale="en-US" label="Read only" value="2026-10-16" readonly></sp-date-picker></div>`,
  play: async ({ canvasElement }) => {
    const host = await ready(canvasElement);
    await expect(trigger(host).disabled).toBe(true);
    await expect(host.input!.disabled).toBe(true);
  },
};

export const Invalid: Story = {
  render: () => html`<div style=${stack}><sp-date-picker today=${TODAY} locale="en-US" label="Start date" error="Pick a date after the contract start" value="2026-10-16"></sp-date-picker><sp-date-picker today=${TODAY} locale="en-US" label="Typed text" description="Type something that is not a date and press Enter"></sp-date-picker></div>`,
  play: async ({ canvasElement }) => {
    const host = await ready(canvasElement, 1);
    host.input!.focus(); await userEvent.keyboard('not a date{Enter}');
    await waitFor(() => expect(host.validity.badInput).toBe(true));
    await expect(host.validationMessage).toBe('Enter a valid date.');
  },
};

export const Styles: Story = {
  render: () => html`<div style=${row}>${['Atlas', 'Selene', 'Helios', 'Ares'].map(style => html`<section data-sp-mode-style=${style} style="inline-size:min(100%, 280px)"><sp-date-picker today=${TODAY} locale="en-US" label=${style} value="2026-10-16" clearable></sp-date-picker></section>`)}</div>`,
};

export const Density: Story = {
  render: () => html`<div style=${row}>${['Relaxed', 'Compact'].map(density => html`<section data-sp-mode-density=${density} style="inline-size:min(100%, 280px)"><sp-date-picker today=${TODAY} locale="en-US" label=${density} description="Open to compare the day size" value="2026-10-16"></sp-date-picker></section>`)}</div>`,
};

export const RTL: Story = {
  render: () => html`<section dir="rtl" lang="ar" data-sp-mode-style="Helios" data-sp-mode-color-scheme="Dark" data-sp-mode-contrast="High" data-sp-mode-primary="Purple" style="padding:var(--sp-surface-content-padding);background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default);max-inline-size:360px"><sp-date-picker today=${TODAY} locale="ar-EG" label="التاريخ" mode="range" value="2026-10-12,2026-10-16" start-label="البداية" end-label="النهاية" trigger-label="اختر التاريخ"></sp-date-picker></section>`,
  play: async ({ canvasElement }) => {
    const host = await ready(canvasElement);
    await openPopup(host);
    const a = day(host, '2026-10-13').getBoundingClientRect(), b = day(host, '2026-10-14').getBoundingClientRect();
    await expect(b.left).toBeLessThan(a.left);
  },
};

export const InForm: Story = {
  render: () => html`<form style=${stack} @submit=${(e: SubmitEvent) => { e.preventDefault(); const form = e.target as HTMLFormElement; form.querySelector('output')!.value = JSON.stringify([...new FormData(form)]); }}>
    <sp-date-picker today=${TODAY} locale="en-US" label="Due date" name="due" value="2026-10-16" required></sp-date-picker>
    <sp-date-picker today=${TODAY} locale="en-US" label="Period" mode="range" start-name="from" end-name="to" .presets=${rangePresets}></sp-date-picker>
    <div style="display:flex;gap:var(--sp-form-group-gap)"><sp-button type="submit">Save</sp-button><sp-button type="reset" variant="secondary">Reset</sp-button></div><output></output></form>`,
  play: async ({ canvasElement }) => {
    const host = await ready(canvasElement);
    const period = await ready(canvasElement, 1);
    const form = canvasElement.querySelector('form')!;
    await openPopup(period);
    await userEvent.click([...root(period).querySelectorAll<HTMLButtonElement>('.preset')].find(b => b.textContent!.trim() === 'Last 7 days')!);
    await waitFor(() => expect(period.value).toBe('2026-10-10,2026-10-16'));
    await expect([...new FormData(form)]).toEqual([['due', '2026-10-16'], ['from', '2026-10-10'], ['to', '2026-10-16']]);
    host.value = ''; await host.updateComplete;
    await expect(host.validity.valueMissing).toBe(true);
    await expect(form.checkValidity()).toBe(false);
    form.reset(); await host.updateComplete;
    await expect(host.value).toBe('2026-10-16');
    await expect(period.value).toBe('');
    await waitFor(() => expect(host.input!.value).toBe('10/16/2026'));
  },
};

export const Motion: Story = {
  render: () => html`<div style=${stack}><p style="margin:0">The popup scales and fades in from the field (base duration, emphasized curve) and leaves faster (fast, standard). Pointer month turns slide a few pixels; Page Up and Page Down are instant. Reduced motion keeps only the fades.</p><sp-date-picker today=${TODAY} locale="en-US" label="Launch date" value="2026-10-16"></sp-date-picker></div>`,
  play: async ({ canvasElement }) => {
    const host = await ready(canvasElement);
    await openPopup(host);
    const popup = root(host).querySelector<HTMLElement>('.popup')!;
    await expect(getComputedStyle(popup).transitionProperty).toContain('opacity');
    await userEvent.click(root(host).querySelector<HTMLElement>('[part=next]')!);
    await expect(root(host).querySelector('.months')!.getAttribute('data-turn')).toBe('right');
  },
};
