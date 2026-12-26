import { LitElement, html, nothing, type PropertyValues } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { styles } from './sp-invoice-list.styles.js';
import '../../components/badge/define.js';
import '../../components/icon-button/define.js';
import '../../components/tooltip/define.js';
import '../../components/select/define.js';
import '../../components/skeleton/define.js';
import '../../components/alert/define.js';
import type { BadgeTone } from '../../components/badge/define.js';

export type InvoiceStatus = 'paid' | 'due' | 'overdue' | 'refunded';
export type InvoiceFilter = 'all' | InvoiceStatus;

export interface InvoiceListItem {
  /** Unique id, reported in `sp-invoice-list-download`. */
  id: string;
  /** Invoice number shown to people, for example `INV-1042`. */
  number: string;
  /** Issue date as an ISO 8601 string or a Date. */
  date: string | Date;
  amount: number;
  /** ISO 4217 code. Defaults to the element's `currency`. */
  currency?: string;
  status: InvoiceStatus;
}

export interface InvoiceListDownloadDetail { invoice: InvoiceListItem }
export interface InvoiceListFilterDetail { filter: InvoiceFilter }

const STATUS: Record<InvoiceStatus, { label: string; tone: BadgeTone }> = {
  paid: { label: 'Paid', tone: 'success' },
  due: { label: 'Due', tone: 'info' },
  overdue: { label: 'Overdue', tone: 'danger' },
  refunded: { label: 'Refunded', tone: 'neutral' },
};
const FILTERS: { value: InvoiceFilter; label: string }[] = [{ value: 'all', label: 'All statuses' }, ...(Object.keys(STATUS) as InvoiceStatus[]).map(s => ({ value: s, label: STATUS[s].label }))];
const DOWNLOAD = html`<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M8 2.5v8M4.5 7L8 10.5 11.5 7M3 13.5h10"/></svg>`;
const EMPTY = html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 3h9l3 3v15l-2-1.5L14 21l-2-1.5L10 21l-2-1.5L6 21z"/><path d="M9 9h6M9 13h4"/></svg>`;

/**
 * Billing history: one row per invoice with its date, number, amount, status and a download action, plus a
 * status filter, a loading skeleton and an empty state.
 *
 * The list is an ARIA table (`role="table"` with rows, column headers and cells), so it keeps its semantics
 * when the container is narrower than about 32rem and each row becomes a stacked card. The element never
 * fetches or downloads: the download button fires `sp-invoice-list-download` with the invoice, and the
 * filter fires `sp-invoice-list-filter-change` after it narrows the rows.
 *
 * Amounts use `Intl.NumberFormat` with the invoice or element currency, and dates `Intl.DateTimeFormat`, both
 * in `locale` (or the document language). Overdue invoices raise a danger notice above the table.
 *
 * With `animate` (or after `play()`), rows enter staggered by 40 ms, capped so the whole entrance stays under
 * 400 ms. A filter change made with a pointer fades the new rows in; one made with the keyboard is instant.
 *
 * @fires sp-invoice-list-download - A person pressed a row's download button. `detail` is `{ invoice }`.
 * @fires sp-invoice-list-filter-change - A person changed the status filter. `detail` is `{ filter }`.
 * @slot heading - Replaces the `heading` text.
 * @slot empty - Replaces the empty state.
 * @slot notice - Replaces the overdue notice.
 * @csspart toolbar - The row with the heading and the filter.
 * @csspart filter - The status `sp-select`.
 * @csspart table - The table.
 * @csspart row - A body row.
 * @csspart status - A status badge.
 * @csspart download - A download button.
 * @csspart empty - The empty state.
 */
export class SpInvoiceList extends LitElement {
  static override styles = styles;
  static override properties = {
    invoices: { type: Array },
    filter: { reflect: true },
    loading: { type: Boolean, reflect: true },
    heading: { reflect: true },
    currency: { reflect: true },
    locale: { reflect: true },
    skeletonRows: { type: Number, attribute: 'skeleton-rows', reflect: true },
    animated: { type: Boolean, reflect: true, attribute: 'animate' },
  };

  /** The invoices, newest first. As an attribute, a JSON array. */
  declare invoices: InvoiceListItem[];
  /** The status shown, or `all`. Setting it fires nothing. */
  declare filter: InvoiceFilter;
  /** Shows skeleton rows and sets `aria-busy` while invoices load. */
  declare loading: boolean;
  /** Visible title, also the accessible name of the table. */
  declare heading: string;
  declare currency: string;
  declare locale: string;
  /** Number of skeleton rows while loading. */
  declare skeletonRows: number;
  /** Plays the row entrance once connected, and again when loading ends. */
  declare animated: boolean;

  #keyboard = false;
  #entering = false;
  #timer = 0;

  constructor() {
    super();
    this.invoices = [];
    this.filter = 'all';
    this.loading = false;
    this.heading = 'Billing history';
    this.currency = 'USD';
    this.locale = '';
    this.skeletonRows = 4;
    this.animated = false;
    this.addEventListener('keydown', () => { this.#keyboard = true; }, { capture: true });
    this.addEventListener('pointerdown', () => { this.#keyboard = false; }, { capture: true });
  }

  /** The invoices that pass the current filter. */
  get visibleInvoices() { return this.filter === 'all' ? this.invoices : this.invoices.filter(i => i.status === this.filter); }

  /** Replays the staggered row entrance. */
  play() {
    this.#enter('data-entering');
  }

  #enter(attr: 'data-entering' | 'data-refresh') {
    this.removeAttribute('data-entering');
    this.removeAttribute('data-refresh');
    void this.offsetWidth;
    this.toggleAttribute(attr, true);
    clearTimeout(this.#timer);
    this.#timer = window.setTimeout(() => this.removeAttribute(attr), 800);
  }

  override connectedCallback() {
    super.connectedCallback();
    if (this.animated && !this.loading) this.play();
    else if (this.animated) this.#entering = true;
  }

  protected override updated(changed: PropertyValues<this>) {
    if (changed.has('loading') && changed.get('loading') === true && !this.loading && (this.animated || this.#entering)) {
      this.#entering = false;
      this.play();
    }
  }

  #locale() { return this.locale || document.documentElement.lang || undefined; }

  #money(i: InvoiceListItem) {
    try { return new Intl.NumberFormat(this.#locale(), { style: 'currency', currency: i.currency || this.currency || 'USD' }).format(i.amount); }
    catch { return String(i.amount); }
  }

  #date(value: string | Date) {
    const d = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(d.getTime())) return { text: String(value), iso: '' };
    return { text: new Intl.DateTimeFormat(this.#locale(), { dateStyle: 'medium', timeZone: 'UTC' }).format(d), iso: d.toISOString().slice(0, 10) };
  }

  #onFilter(e: Event) {
    e.stopPropagation();
    const next = (e.target as HTMLElement & { value: string }).value as InvoiceFilter;
    if (!next || next === this.filter) return;
    this.filter = next;
    if (!this.#keyboard) this.#enter('data-refresh');
    this.dispatchEvent(new CustomEvent<InvoiceListFilterDetail>('sp-invoice-list-filter-change', { detail: { filter: next }, bubbles: true, composed: true }));
  }

  #download(invoice: InvoiceListItem) {
    this.dispatchEvent(new CustomEvent<InvoiceListDownloadDetail>('sp-invoice-list-download', { detail: { invoice }, bubbles: true, composed: true }));
  }

  #row(i: InvoiceListItem, index: number) {
    const date = this.#date(i.date);
    const status = STATUS[i.status] ?? STATUS.due;
    return html`<div class="row" part="row" role="row" data-status=${i.status} style="--_i:${Math.min(index, 4)}">
      <div class="cell number" role="cell"><span class="primary">${i.number}</span></div>
      <div class="cell date" role="cell"><time datetime=${date.iso || nothing}>${date.text}</time></div>
      <div class="cell amount" role="cell">${this.#money(i)}</div>
      <div class="cell status" role="cell"><sp-badge part="status" tone=${status.tone} variant="soft" size="sm" dot>${status.label}</sp-badge></div>
      <div class="cell action" role="cell">
        <sp-tooltip content="Download PDF" placement="top">
          <sp-icon-button part="download" class="download" variant="ghost" size="sm" label=${`Download invoice ${i.number}`} @click=${() => this.#download(i)}>${DOWNLOAD}</sp-icon-button>
        </sp-tooltip>
      </div>
    </div>`;
  }

  #skeleton() {
    return Array.from({ length: Math.max(1, this.skeletonRows) }, () => html`<div class="row skeleton" role="row" aria-hidden="true">
      <div class="cell number" role="cell"><sp-skeleton variant="text" width="70%"></sp-skeleton></div>
      <div class="cell date" role="cell"><sp-skeleton variant="text" width="60%"></sp-skeleton></div>
      <div class="cell amount" role="cell"><sp-skeleton variant="text" width="50%"></sp-skeleton></div>
      <div class="cell status" role="cell"><sp-skeleton variant="rect" width="4rem" height="1.25rem"></sp-skeleton></div>
      <div class="cell action" role="cell"><sp-skeleton variant="rect" width="2rem" height="2rem"></sp-skeleton></div>
    </div>`);
  }

  #empty() {
    const filtered = this.filter !== 'all' && this.invoices.length > 0;
    const title = filtered ? `No ${STATUS[this.filter as InvoiceStatus].label.toLowerCase()} invoices` : 'No invoices yet';
    const text = filtered ? 'Try another status to see more of your billing history.' : 'Invoices appear here after your first billing cycle.';
    return html`<div class="empty" part="empty"><slot name="empty"><span class="empty-icon">${EMPTY}</span><p class="empty-title">${title}</p><p class="empty-text">${text}</p></slot></div>`;
  }

  #notice() {
    if (this.loading) return nothing;
    const overdue = this.invoices.filter(i => i.status === 'overdue');
    if (!overdue.length) return nothing;
    const total = overdue.reduce((sum, i) => sum + i.amount, 0);
    const money = this.#money({ ...overdue[0], amount: total });
    return html`<slot name="notice"><sp-alert class="notice" tone="danger" variant="soft"><span slot="title">${overdue.length === 1 ? '1 invoice is overdue' : `${overdue.length} invoices are overdue`}</span>Pay ${money} to keep your workspace active.</sp-alert></slot>`;
  }

  protected override render() {
    const rows = this.visibleInvoices;
    const busy = this.loading;
    const showEmpty = !busy && rows.length === 0;
    const status = busy ? 'Loading invoices' : `${rows.length} ${rows.length === 1 ? 'invoice' : 'invoices'}`;
    return html`<div class="root">
      <div class="toolbar" part="toolbar">
        <h3 class="heading" id="heading"><slot name="heading">${this.heading}</slot></h3>
        <sp-select class="filter" part="filter" size="sm" aria-label="Filter by status" .items=${FILTERS} .value=${this.filter} ?disabled=${busy} @change=${this.#onFilter} @input=${(e: Event) => e.stopPropagation()}></sp-select>
      </div>
      ${this.#notice()}
      <div class="table" part="table" role="table" aria-labelledby="heading" aria-busy=${busy ? 'true' : 'false'} ?hidden=${showEmpty}>
        <div class="group head" role="rowgroup">
          <div class="row header" role="row">
            <div class="cell number" role="columnheader">Invoice</div>
            <div class="cell date" role="columnheader">Date</div>
            <div class="cell amount" role="columnheader">Amount</div>
            <div class="cell status" role="columnheader">Status</div>
            <div class="cell action" role="columnheader"><span class="sr">Download</span></div>
          </div>
        </div>
        <div class="group body" role="rowgroup">${busy ? this.#skeleton() : repeat(rows, i => i.id, (i, n) => this.#row(i, n))}</div>
      </div>
      ${showEmpty ? this.#empty() : nothing}
      <div class="sr" role="status">${status}</div>
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap { 'sp-invoice-list': SpInvoiceList; }
}
