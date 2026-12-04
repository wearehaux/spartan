import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { SpInvoiceList } from './define.js';

// The package marks only component define files as side effects, so keep a binding to stop a production build from dropping this one.
import type { InvoiceListItem } from './sp-invoice-list.js';

const INVOICES: InvoiceListItem[] = [
  { id: 'in_1046', number: 'INV-1046', date: '2026-11-01', amount: 228, status: 'due' },
  { id: 'in_1045', number: 'INV-1045', date: '2026-10-01', amount: 228, status: 'paid' },
  { id: 'in_1044', number: 'INV-1044', date: '2026-09-01', amount: 196.5, status: 'paid' },
  { id: 'in_1043', number: 'INV-1043', date: '2026-08-01', amount: 196.5, status: 'refunded' },
  { id: 'in_1042', number: 'INV-1042', date: '2026-07-01', amount: 144, status: 'paid' },
];
const OVERDUE: InvoiceListItem[] = [
  { id: 'in_2051', number: 'INV-2051', date: '2026-11-01', amount: 590, status: 'overdue' },
  { id: 'in_2050', number: 'INV-2050', date: '2026-10-01', amount: 590, status: 'overdue' },
  ...INVOICES.slice(1),
];

type Args = { loading: boolean; animate: boolean; currency: string; onDownload: (e: Event) => void; onFilter: (e: Event) => void };
const meta: Meta<Args> = {
  title: 'Templates/Invoice List',
  component: 'sp-invoice-list',
  args: { loading: false, animate: false, currency: 'USD', onDownload: fn(), onFilter: fn() },
  argTypes: { onDownload: { table: { disable: true } }, onFilter: { table: { disable: true } } },
  render: a => html`<sp-invoice-list .invoices=${INVOICES} currency=${a.currency} ?loading=${a.loading} ?animate=${a.animate} @sp-invoice-list-download=${a.onDownload} @sp-invoice-list-filter-change=${a.onFilter}></sp-invoice-list>`,
  parameters: { layout: 'padded', docs: { description: { component: 'Billing history as an ARIA table: date, number, amount in the invoice currency, a status badge and a download button with a tooltip. A status filter, a loading skeleton and an empty state are built in. Under about 32rem of container width each row becomes a stacked card. The element never fetches or downloads.' } } },
};
export default meta;
type Story = StoryObj<Args>;

const host = (root: HTMLElement) => root.querySelector<SpInvoiceList>('sp-invoice-list')!;
const rows = (el: SpInvoiceList) => [...el.shadowRoot!.querySelectorAll<HTMLElement>('.body .row')];

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    await expect(el.shadowRoot!.querySelector('[role=table]')).toHaveAccessibleName('Billing history');
    await expect(rows(el).length).toBe(5);
    await expect(rows(el)[2].querySelector('.amount')!.textContent!.trim()).toBe('$196.50');
    await expect(rows(el)[0].querySelector('sp-badge')!.textContent!.trim()).toBe('Due');
    const button = rows(el)[1].querySelector('sp-icon-button')!;
    await expect(button.getAttribute('label')).toBe('Download invoice INV-1045');
    await userEvent.click(button);
    await expect(args.onDownload).toHaveBeenCalledWith(expect.objectContaining({ detail: { invoice: expect.objectContaining({ id: 'in_1045' }) } }));
    // Filter to refunded through the select.
    const select = el.shadowRoot!.querySelector('sp-select')!;
    await userEvent.click(select.trigger!);
    await waitFor(() => expect(select.shadowRoot!.querySelector('[part~=item][value=refunded]')).toBeTruthy());
    await userEvent.click(select.shadowRoot!.querySelector<HTMLElement>('[part~=item][value=refunded]')!);
    await waitFor(() => expect(el.filter).toBe('refunded'));
    await expect(args.onFilter).toHaveBeenCalledWith(expect.objectContaining({ detail: { filter: 'refunded' } }));
    await waitFor(() => expect(rows(el).length).toBe(1));
  },
};

export const Loading: Story = {
  args: { loading: true },
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    await expect(el.shadowRoot!.querySelector('[role=table]')!.getAttribute('aria-busy')).toBe('true');
    await expect(el.shadowRoot!.querySelectorAll('sp-skeleton').length).toBeGreaterThan(0);
    await expect(el.shadowRoot!.querySelector('[role=status]')!.textContent).toBe('Loading invoices');
    el.loading = false;
    await el.updateComplete;
    await expect(rows(el).length).toBe(5);
  },
};

export const Empty: Story = {
  render: () => html`<sp-invoice-list .invoices=${[]}></sp-invoice-list>`,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    await expect(el.shadowRoot!.querySelector('[role=table]')!.hasAttribute('hidden')).toBe(true);
    await expect(el.shadowRoot!.querySelector('.empty-title')!.textContent).toBe('No invoices yet');
  },
};

export const Overdue: Story = {
  render: a => html`<sp-invoice-list .invoices=${OVERDUE} filter="overdue" @sp-invoice-list-download=${a.onDownload}></sp-invoice-list>`,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    await expect(el.shadowRoot!.querySelector('sp-alert')!.textContent).toContain('2 invoices are overdue');
    await expect(el.shadowRoot!.querySelector('sp-alert')!.textContent).toContain('$1,180.00');
    await expect(rows(el).length).toBe(2);
  },
};

export const Animated: Story = {
  args: { animate: true },
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await waitFor(() => expect(el.hasAttribute('data-entering')).toBe(true));
    await expect(rows(el).map(r => getComputedStyle(r).animationDelay)).toEqual(['0s', '0.04s', '0.08s', '0.12s', '0.16s']);
  },
};

export const Narrow: Story = {
  render: () => html`<div style="inline-size:320px;max-inline-size:100%"><sp-invoice-list .invoices=${OVERDUE}></sp-invoice-list></div>`,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    await expect(getComputedStyle(rows(el)[0]).gridTemplateAreas).toContain('number');
    await expect(el.scrollWidth).toBeLessThanOrEqual(320);
  },
};

const section = (attrs: Record<string, string>, body: unknown) => html`<section style="padding:16px;background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default)" data-sp-mode-style=${attrs.style ?? ''} data-sp-mode-color-scheme=${attrs.scheme ?? 'Light'} data-sp-mode-density=${attrs.density ?? 'Relaxed'} dir=${attrs.dir ?? 'ltr'}>${body}</section>`;
export const Styles: Story = { render: () => html`<div style="display:grid;gap:16px">${['Atlas', 'Selene', 'Helios', 'Ares'].map(style => section({ style }, html`<p style="margin:0 0 8px">${style}</p><sp-invoice-list .invoices=${INVOICES.slice(0, 3)}></sp-invoice-list>`))}</div>` };
export const Dark: Story = { render: () => section({ scheme: 'Dark', style: 'Helios' }, html`<sp-invoice-list .invoices=${OVERDUE}></sp-invoice-list>`) };
export const Density: Story = { render: () => html`<div style="display:grid;gap:16px">${['Relaxed', 'Compact'].map(density => section({ density }, html`<sp-invoice-list .invoices=${INVOICES.slice(0, 3)}></sp-invoice-list>`))}</div>` };
export const RTL: Story = { render: () => section({ dir: 'rtl' }, html`<sp-invoice-list .invoices=${INVOICES} currency="EUR" locale="de-DE"></sp-invoice-list>`) };
