import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import './define.js';
import type { CalendarMode, CalendarWeekdayFormat, SpCalendar } from './define.js';

// Every story pins `today` so the grid does not depend on the day the suite runs.
const TODAY = '2026-10-16';

type Args = { mode: CalendarMode; value: string; min: string; max: string; months: number; weekStartsOn: number; weekdayFormat: CalendarWeekdayFormat; locale: string; fixedWeeks: boolean; disabled: boolean; readOnly: boolean; onChange: (event: Event) => void; onMonthChange: (event: Event) => void };
const meta: Meta<Args> = {
  title: 'Components/Calendar',
  component: 'sp-calendar',
  args: { mode: 'single', value: '2026-10-16', min: '', max: '', months: 1, weekStartsOn: 0, weekdayFormat: 'short', locale: 'en-US', fixedWeeks: false, disabled: false, readOnly: false, onChange: fn(), onMonthChange: fn() },
  argTypes: {
    mode: { control: 'inline-radio', options: ['single', 'range'] },
    months: { control: 'inline-radio', options: [1, 2] },
    weekStartsOn: { control: { type: 'number', min: 0, max: 6 } },
    weekdayFormat: { control: 'inline-radio', options: ['narrow', 'short', 'long'] },
    onChange: { table: { disable: true } },
    onMonthChange: { table: { disable: true } },
  },
  render: a => html`<sp-calendar today=${TODAY} mode=${a.mode} value=${a.value} min=${a.min} max=${a.max} months=${a.months} week-starts-on=${a.weekStartsOn} weekday-format=${a.weekdayFormat} locale=${a.locale} ?fixed-weeks=${a.fixedWeeks} ?disabled=${a.disabled} ?readonly=${a.readOnly} @change=${a.onChange} @sp-month-change=${a.onMonthChange}></sp-calendar>`,
  parameters: {
    layout: 'padded',
    docs: { description: { component: 'Month grid on ui-sdk Calendar for one date or a range. The whole ui-calendar tree renders in the shadow root, so ui-sdk owns the APG date grid: one Tab stop, arrows by day and week, Home and End, Page Up and Page Down by month (Shift by year), Enter and Space to pick, Escape to drop an unfinished range. Values are ISO dates; a range is `start,end`. `min`, `max` and `unavailable` limit what can be picked, `locale` and `week-starts-on` set names and the first column, `months="2"` shows two months. The selected day and range ends use the System selection roles. A month turned with the pointer slides a few pixels in from its side; keys turn it instantly. Fires `change` and `sp-month-change`. Parts: calendar, header, previous, next, heading, months, grid, weekdays, weekday, weeks, day.' } },
  },
};
export default meta;
type Story = StoryObj<Args>;

const stack = 'display:grid;gap:var(--sp-space-section-gap);max-inline-size:100%;justify-items:start';
const row = 'display:flex;flex-wrap:wrap;gap:var(--sp-space-section-gap);max-inline-size:100%';
const root = (host: SpCalendar) => host.shadowRoot!;
const day = (host: SpCalendar, date: string) => root(host).querySelector<HTMLElement>(`ui-calendar-day[value="${date}"]`)!;
const heading = (host: SpCalendar) => root(host).querySelector('ui-calendar-heading')!.textContent!.trim();
const ready = async (canvas: HTMLElement, index = 0) => {
  const host = canvas.querySelectorAll<SpCalendar>('sp-calendar')[index];
  await host.updateComplete;
  await waitFor(() => expect(root(host).querySelectorAll('ui-calendar-day').length).toBeGreaterThan(27));
  return host;
};

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const host = await ready(canvasElement);
    await expect(heading(host)).toBe('October 2026');
    await expect(day(host, '2026-10-16').getAttribute('aria-selected')).toBe('true');
    await expect(day(host, '2026-10-16').getAttribute('aria-current')).toBe('date');
    await expect(root(host).querySelector('[role=grid]')!.getAttribute('aria-label')).toBe('October 2026');
    await userEvent.click(day(host, '2026-10-20'));
    await waitFor(() => expect(host.value).toBe('2026-10-20'));
    await expect(args.onChange).toHaveBeenCalledTimes(1);
    // Keyboard: arrows move by day, Enter picks, Page Down turns a month instantly.
    day(host, '2026-10-20').focus();
    await userEvent.keyboard('{ArrowRight}{Enter}');
    await waitFor(() => expect(host.value).toBe('2026-10-21'));
    await userEvent.keyboard('{PageDown}');
    await waitFor(() => expect(heading(host)).toBe('November 2026'));
    await expect(root(host).querySelector('.months')!.hasAttribute('data-turn')).toBe(false);
    await expect(args.onMonthChange).toHaveBeenCalledTimes(1);
    // Setting value from script fires nothing.
    host.value = '2026-11-02'; await host.updateComplete;
    await waitFor(() => expect(day(host, '2026-11-02').getAttribute('aria-selected')).toBe('true'));
    await expect(args.onChange).toHaveBeenCalledTimes(2);
  },
};

export const Range: Story = {
  args: { mode: 'range', value: '2026-10-12,2026-10-16' },
  play: async ({ canvasElement, args }) => {
    const host = await ready(canvasElement);
    await expect(day(host, '2026-10-12').hasAttribute('data-range-start')).toBe(true);
    await expect(day(host, '2026-10-14').hasAttribute('data-range-middle')).toBe(true);
    await expect(day(host, '2026-10-16').hasAttribute('data-range-end')).toBe(true);
    await userEvent.click(day(host, '2026-10-05'));
    await expect(host.value).toBe('2026-10-12,2026-10-16');
    await userEvent.click(day(host, '2026-10-09'));
    await waitFor(() => expect(host.value).toBe('2026-10-05,2026-10-09'));
    await expect(args.onChange).toHaveBeenCalledTimes(1);
  },
};

export const MinMax: Story = {
  args: { min: '2026-10-05', max: '2026-11-20' },
  play: async ({ canvasElement }) => {
    const host = await ready(canvasElement);
    await expect(day(host, '2026-10-04').hasAttribute('data-disabled')).toBe(true);
    await expect(root(host).querySelector('[part=previous]')!.getAttribute('aria-disabled')).toBe('true');
    await userEvent.click(day(host, '2026-10-04'));
    await expect(host.value).toBe('2026-10-16');
  },
};

export const DisabledDates: Story = {
  render: () => html`<sp-calendar today=${TODAY} value="2026-10-16" .unavailable=${['2026-10-08', { from: '2026-10-20', to: '2026-10-23' }, { weekday: [0, 6] }]}></sp-calendar>`,
  play: async ({ canvasElement }) => {
    const host = await ready(canvasElement);
    for (const date of ['2026-10-08', '2026-10-21', '2026-10-17']) await expect(day(host, date).hasAttribute('data-unavailable')).toBe(true);
    await expect(day(host, '2026-10-08').getAttribute('aria-disabled')).toBe('true');
    await userEvent.click(day(host, '2026-10-08'));
    await expect(host.value).toBe('2026-10-16');
  },
};

export const TwoMonths: Story = {
  args: { mode: 'range', months: 2, value: '2026-10-26,2026-11-04' },
  play: async ({ canvasElement }) => {
    const host = await ready(canvasElement);
    await expect(root(host).querySelectorAll('[role=grid]').length).toBe(2);
    await expect(heading(host)).toMatch(/October.*November 2026/);
    await expect(day(host, '2026-11-02').hasAttribute('data-range-middle')).toBe(true);
  },
};

export const Locale: Story = {
  render: () => html`<div style=${row}>
    <sp-calendar today=${TODAY} value="2026-10-16" locale="de-DE" week-starts-on="1" weekday-format="narrow" previous-label="Vorheriger Monat" next-label="Nächster Monat"></sp-calendar>
    <sp-calendar today=${TODAY} value="2026-10-16" locale="ja-JP"></sp-calendar></div>`,
  play: async ({ canvasElement }) => {
    const host = await ready(canvasElement);
    await expect(heading(host)).toBe('Oktober 2026');
    await expect(root(host).querySelector('ui-calendar-weekday')!.getAttribute('aria-label')).toBe('Montag');
  },
};

export const Disabled: Story = {
  render: () => html`<div style=${row}><sp-calendar today=${TODAY} value="2026-10-16" disabled></sp-calendar><sp-calendar today=${TODAY} value="2026-10-16" readonly></sp-calendar></div>`,
  play: async ({ canvasElement }) => {
    const host = await ready(canvasElement);
    await expect(root(host).querySelector('ui-calendar-day[tabindex="0"]')).toBeNull();
    const readonly = await ready(canvasElement, 1);
    await userEvent.click(day(readonly, '2026-10-20'));
    await expect(readonly.value).toBe('2026-10-16');
  },
};

export const Styles: Story = {
  render: () => html`<div style=${row}>${['Atlas', 'Selene', 'Helios', 'Ares'].map(style => html`<section data-sp-mode-style=${style} style="display:grid;gap:var(--sp-prim-space-2)"><strong>${style}</strong><sp-calendar today=${TODAY} mode="range" value="2026-10-12,2026-10-16"></sp-calendar></section>`)}</div>`,
};

export const Schemes: Story = {
  render: () => html`<div style=${row}>${[['Light', 'Normal'], ['Dark', 'Normal'], ['Light', 'High'], ['Dark', 'High']].map(([scheme, contrast]) => html`<section data-sp-mode-color-scheme=${scheme} data-sp-mode-contrast=${contrast} data-sp-mode-primary="Purple" style="display:grid;gap:var(--sp-prim-space-2);padding:var(--sp-surface-content-padding);background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default)"><strong>${scheme}${contrast === 'High' ? ', high contrast' : ''}</strong><sp-calendar today=${TODAY} mode="range" value="2026-10-12,2026-10-16"></sp-calendar></section>`)}</div>`,
};

export const Density: Story = {
  render: () => html`<div style=${row}>${['Relaxed', 'Compact'].map(density => html`<section data-sp-mode-density=${density} style="display:grid;gap:var(--sp-prim-space-2)"><strong>${density}</strong><sp-calendar today=${TODAY} value="2026-10-16"></sp-calendar></section>`)}</div>`,
  play: async ({ canvasElement }) => {
    const relaxed = await ready(canvasElement), compact = await ready(canvasElement, 1);
    await expect(day(relaxed, '2026-10-20').getBoundingClientRect().height).toBe(44);
    await expect(day(compact, '2026-10-20').getBoundingClientRect().height).toBe(36);
  },
};

export const RTL: Story = {
  render: () => html`<div dir="rtl" lang="ar"><sp-calendar today=${TODAY} value="2026-10-16" locale="ar-EG" previous-label="الشهر السابق" next-label="الشهر التالي"></sp-calendar></div>`,
  play: async ({ canvasElement }) => {
    const host = await ready(canvasElement);
    const a = day(host, '2026-10-13').getBoundingClientRect(), b = day(host, '2026-10-14').getBoundingClientRect();
    await expect(b.left).toBeLessThan(a.left);
    day(host, '2026-10-16').focus();
    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() => expect(root(host).activeElement?.getAttribute('value')).toBe('2026-10-17'));
  },
};

export const Motion: Story = {
  render: () => html`<div style=${stack}><p style="margin:0;max-inline-size:40ch">Press Next or Previous with the pointer: the grid slides a few pixels in from the side the month comes from. Page Up and Page Down turn instantly. Selecting a day fills it with the fast duration; hover is instant.</p><sp-calendar today=${TODAY} value="2026-10-16"></sp-calendar></div>`,
  play: async ({ canvasElement }) => {
    const host = await ready(canvasElement);
    const months = root(host).querySelector('.months')!;
    await userEvent.click(root(host).querySelector<HTMLElement>('[part=next]')!);
    await waitFor(() => expect(heading(host)).toBe('November 2026'));
    await expect(months.getAttribute('data-turn')).toBe('right');
    await waitFor(() => expect(months.hasAttribute('data-turn')).toBe(false));
    await userEvent.click(root(host).querySelector<HTMLElement>('[part=previous]')!);
    await expect(months.getAttribute('data-turn')).toBe('left');
  },
};
