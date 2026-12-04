import { LitElement, html, nothing, svg, type PropertyValues } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { html as staticHtml, unsafeStatic } from 'lit/static-html.js';
import { paginationStyles } from './sp-pagination.styles.js';
import { inBrowser } from '../shared/ui-sdk.js';

if (inBrowser) void import('@ui-sdk/web/pagination');

export type PaginationSize = 'base' | 'sm';
/** `auto` collapses to "Page 3 of 20" when the page list does not fit. */
export type PaginationVariant = 'auto' | 'full' | 'compact';
/** What asked for the page change. `imperative` (a script setting `page`) never fires `sp-page-change`. */
export type PaginationReason = 'item-press' | 'previous-press' | 'next-press' | 'first-press' | 'last-press';

export interface PaginationChangeDetail {
  /** The page the person chose, from 1. */
  page: number;
  /** Which control was pressed. */
  reason: PaginationReason | (string & {});
  /** `keyboard`, `mouse`, `touch`, `pen` or `virtual`, when ui-sdk reports it. */
  source?: string;
}

type UiPagination = HTMLElement & { page: number; getHref?: (page: number) => string };

const chevronLeft = svg`<path d="m14.5 6-6 6 6 6"/>`;
const chevronRight = svg`<path d="m9.5 6 6 6-6 6"/>`;
const doubleLeft = svg`<path d="m12.5 6-6 6 6 6"/><path d="m18.5 6-6 6 6 6"/>`;
const doubleRight = svg`<path d="m5.5 6 6 6-6 6"/><path d="m11.5 6 6 6-6 6"/>`;
const glyph = (shapes: unknown) =>
  html`<svg class="glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes}</svg>`;

/**
 * Page navigation for lists and tables, built on ui-sdk Pagination. The whole `ui-pagination` tree renders
 * in this element's shadow root, so ui-sdk binds the parts and owns the `navigation` landmark, the list,
 * `aria-current="page"`, the disabled ends (they stay focusable, as buttons) and the range with its gaps.
 *
 * Give it the page count (`count`), or `total` items and a `page-size`. Pages are buttons by default. Set
 * the `href` function property, or `href-template="?page={page}"`, to render real links, so middle-click,
 * open in a new tab and server rendering keep working.
 *
 * A person's choice fires the cancelable, bubbling `sp-page-change` with `{ page, reason, source }`. It also
 * fires in link mode, before the browser follows the link. Calling `preventDefault()` keeps the current page
 * and stops a link from navigating, which is how to control the page from outside or from a router: cancel,
 * navigate yourself, then set `page`. Setting `page` from script fires no event, like a native input.
 *
 * When the full list does not fit its container, `variant="auto"` (the default) collapses it to Previous,
 * "Page 3 of 20" and Next. Use `variant="full"` or `"compact"` to force either.
 *
 * Every accessible name is a property so it can be localized: `label`, `previous-label`, `next-label`,
 * `first-label`, `last-label` and `status-label` (with `{page}` and `{count}`).
 *
 * @fires sp-page-change - A person chose a page. `detail` is `{ page, reason, source }`. Cancelable, bubbles.
 * @slot summary - Optional text beside the controls, for example "21 to 30 of 245". Not part of the navigation.
 * @csspart base - The wrapper of the summary and the navigation.
 * @csspart summary - The summary slot.
 * @csspart nav - The navigation landmark (`ui-pagination`).
 * @csspart list - The list of controls.
 * @csspart page - A page number control.
 * @csspart step - A previous, next, first or last control.
 * @csspart ellipsis - The gap between page groups.
 * @csspart status - The "Page 3 of 20" text shown when collapsed.
 */
export class SpPagination extends LitElement {
  static override styles = paginationStyles;

  static override properties = {
    page: { type: Number, reflect: true },
    count: { type: Number, reflect: true },
    total: { type: Number, reflect: true },
    pageSize: { type: Number, attribute: 'page-size', reflect: true },
    siblings: { type: Number, reflect: true },
    boundaries: { type: Number, reflect: true },
    size: { reflect: true },
    variant: { reflect: true },
    disabled: { type: Boolean, reflect: true },
    firstLast: { type: Boolean, attribute: 'first-last', reflect: true },
    stepLabels: { type: Boolean, attribute: 'step-labels', reflect: true },
    hrefTemplate: { attribute: 'href-template' },
    href: { attribute: false },
    label: {},
    previousLabel: { attribute: 'previous-label' },
    nextLabel: { attribute: 'next-label' },
    firstLabel: { attribute: 'first-label' },
    lastLabel: { attribute: 'last-label' },
    statusLabel: { attribute: 'status-label' },
  };

  /** The current page, from 1. A page past the end reads as the last page. */
  declare page: number;
  /** How many pages there are. Wins over `total`. */
  declare count: number | undefined;
  /** How many items there are, to calculate the page count from `page-size`. */
  declare total: number | undefined;
  /** How many items fit on a page, with `total`. */
  declare pageSize: number;
  /** How many pages show on each side of the current one. */
  declare siblings: number;
  /** How many pages always show at each end. */
  declare boundaries: number;
  /** Control height and type scale, following the Button sizes. */
  declare size: PaginationSize;
  /** `auto` collapses to "Page 3 of 20" when the list does not fit; `full` and `compact` force a layout. */
  declare variant: PaginationVariant;
  /** Every page and step does nothing, like while results load. Focus and the current page stay visible. */
  declare disabled: boolean;
  /** Adds First and Last steps. */
  declare firstLast: boolean;
  /** Shows the Previous and Next text beside the arrow. The text is always in the accessible name. */
  declare stepLabels: boolean;
  /** A URL pattern with `{page}`, for example `?page={page}`. Renders pages and steps as links. */
  declare hrefTemplate: string | undefined;
  /** Builds the URL of a page. Renders pages and steps as links. Wins over `href-template`. */
  declare href: ((page: number) => string) | undefined;
  /** Accessible name of the navigation landmark. Name each one when a page has more than one. */
  declare label: string;
  declare previousLabel: string;
  declare nextLabel: string;
  declare firstLabel: string;
  declare lastLabel: string;
  /** Text of the compact view. `{page}` and `{count}` are replaced. */
  declare statusLabel: string;

  #resize: ResizeObserver | undefined;
  #mutations: MutationObserver | undefined;
  #observedList: Element | null = null;
  #measuring = false;

  constructor() {
    super();
    this.page = 1;
    this.count = undefined;
    this.total = undefined;
    this.pageSize = 10;
    this.siblings = 1;
    this.boundaries = 1;
    this.size = 'base';
    this.variant = 'auto';
    this.disabled = false;
    this.firstLast = false;
    this.stepLabels = false;
    this.hrefTemplate = undefined;
    this.href = undefined;
    this.label = 'Pagination';
    this.previousLabel = 'Previous page';
    this.nextLabel = 'Next page';
    this.firstLabel = 'First page';
    this.lastLabel = 'Last page';
    this.statusLabel = 'Page {page} of {count}';
  }

  /** How many pages there are, at least 1. */
  get pageCount(): number {
    if (this.count !== undefined && this.count !== null && Number.isFinite(this.count)) return Math.max(1, Math.floor(this.count));
    if (this.total !== undefined && this.total !== null && Number.isFinite(this.total)) return Math.max(1, Math.ceil(this.total / Math.max(1, this.pageSize || 10)));
    return 1;
  }

  /** The page that is shown: `page` kept inside 1 to `pageCount`. */
  get currentPage(): number { return Math.min(Math.max(1, Math.floor(Number(this.page) || 1)), this.pageCount); }

  /** Whether the compact "Page 3 of 20" view is showing. Set by the component, read-only. */
  get collapsed(): boolean { return this.hasAttribute('data-collapsed'); }

  get #hrefFn(): ((page: number) => string) | undefined {
    if (this.href) return this.href;
    const template = this.hrefTemplate;
    return template ? (page: number) => template.replaceAll('{page}', String(page)) : undefined;
  }

  get #ui() { return this.renderRoot?.querySelector<UiPagination>('ui-pagination') ?? null; }
  get #list() { return this.renderRoot?.querySelector<HTMLElement>('ui-pagination-list') ?? null; }

  /** Moves focus to the current page, or to Next (then Previous) when the compact view hides the pages. */
  override focus(options?: FocusOptions) {
    const root = this.renderRoot;
    const visible = (el: HTMLElement | null) => (el && el.getClientRects().length > 0 ? el : null);
    const target =
      visible(root.querySelector<HTMLElement>('[aria-current="page"]')) ??
      visible(root.querySelector<HTMLElement>('ui-pagination-next > :is(button, a)')) ??
      visible(root.querySelector<HTMLElement>('ui-pagination-previous > :is(button, a)'));
    target?.focus(options);
  }

  override connectedCallback() {
    super.connectedCallback();
    this.#resize ??= new ResizeObserver(() => this.#measure());
    this.#resize.observe(this);
    this.#mutations ??= new MutationObserver(() => this.#measure());
  }

  override disconnectedCallback() {
    this.#resize?.disconnect();
    this.#mutations?.disconnect();
    this.#observedList = null;
    super.disconnectedCallback();
  }

  protected override updated(_changed: PropertyValues<this>) {
    // ui-sdk owns the page state, so write the shown page to it only when it differs. The write comes back
    // as an `imperative` pagechange, which is not a person's choice and fires no event here.
    const ui = this.#ui;
    if (ui) {
      const shown = this.currentPage;
      if (typeof ui.page === 'number' && ui.page !== shown) ui.page = shown;
    }
    // ui-sdk adds the page entries in a microtask, so watch the list to measure once they exist.
    const list = this.#list;
    if (list !== this.#observedList) {
      this.#mutations?.disconnect();
      this.#observedList = list;
      if (list) this.#mutations?.observe(list, { childList: true });
    }
    this.#measure();
  }

  /**
   * Decides between the full list and the compact view. In `auto` it shows the full list, compares the
   * width it needs with the width it has, and keeps the compact view only when it does not fit. All of it
   * happens in one task, before the browser paints, so nothing flickers.
   */
  #measure() {
    if (this.#measuring) return;
    this.#measuring = true;
    try {
      if (this.variant === 'compact') this.toggleAttribute('data-collapsed', true);
      else if (this.variant === 'full') this.toggleAttribute('data-collapsed', false);
      else {
        const list = this.#list, nav = this.#ui;
        if (!list || !nav) return;
        this.removeAttribute('data-collapsed');
        // Measure the items, not scrollWidth: the hit-area layers of the end controls stick out of the list.
        const boxes = [...list.children].filter(child => child.localName === 'ui-pagination-item').map(child => child.getBoundingClientRect()).filter(box => box.width > 0);
        const needed = boxes.length ? Math.max(...boxes.map(box => box.right)) - Math.min(...boxes.map(box => box.left)) : 0;
        const overflows = needed > nav.clientWidth + 1;
        this.toggleAttribute('data-collapsed', overflows);
      }
    } finally {
      this.#measuring = false;
    }
  }

  #onPageChange = (event: Event) => {
    const { value, reason, source } = (event as CustomEvent<{ value: number | null; reason: string; source?: string }>).detail;
    // Our own property writes come back as `imperative`; they are not a person's choice.
    if (reason === 'imperative' || value == null) return;
    const announced = new CustomEvent<PaginationChangeDetail>('sp-page-change', { detail: { page: value, reason, source }, bubbles: true, composed: true, cancelable: true });
    // A canceled change keeps the page and, for a link, stops the browser from following it.
    if (!this.dispatchEvent(announced)) { event.preventDefault(); return; }
    this.page = value;
  };

  #status(page: number, count: number) {
    return this.statusLabel.replaceAll('{page}', String(page)).replaceAll('{count}', String(count));
  }

  override render() {
    const count = this.pageCount, page = this.currentPage;
    const href = this.#hrefFn;
    const tag = unsafeStatic(href ? 'a' : 'button');
    const step = (name: 'first' | 'previous' | 'next' | 'last', label: string, icon: unknown, labelled: boolean) => staticHtml`
      <ui-pagination-item>
        <ui-pagination-${unsafeStatic(name)}>
          <${tag} class=${labelled ? 'control step' : 'control step icon-only'} part="step" data-step=${name}>
            ${labelled && name === 'next' ? html`<span class="step-label">${label}</span>${icon}` : html`${icon}<span class=${labelled ? 'step-label' : 'sr-only'}>${label}</span>`}
          </${tag}>
        </ui-pagination-${unsafeStatic(name)}>
      </ui-pagination-item>`;
    // Previous and Next may show their text; First and Last are always icon only.
    const labelled = this.stepLabels;

    return html`
      <div class="root" part="base">
        <slot name="summary" part="summary"></slot>
        ${keyed(`${href ? 'a' : 'button'}|${this.firstLast}|${labelled}`, staticHtml`
          <ui-pagination class="nav" part="nav" aria-label=${this.label || nothing}
            page-count=${count} default-page=${page} siblings=${Math.max(0, Math.floor(this.siblings))} boundaries=${Math.max(0, Math.floor(this.boundaries))}
            ?disabled=${this.disabled} .getHref=${href} @pagechange=${this.#onPageChange}>
            <ui-pagination-list class="list" part="list">
              ${this.firstLast ? step('first', this.firstLabel, glyph(doubleLeft), false) : nothing}
              ${step('previous', this.previousLabel, glyph(chevronLeft), labelled)}
              <template>
                <ui-pagination-item>
                  <ui-pagination-link>
                    <${tag} class="control page" part="page"></${tag}>
                  </ui-pagination-link>
                </ui-pagination-item>
              </template>
              <template data-ellipsis>
                <ui-pagination-item>
                  <ui-pagination-ellipsis class="ellipsis" part="ellipsis"><svg class="glyph" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5.5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="18.5" cy="12" r="1.5"/></svg></ui-pagination-ellipsis>
                </ui-pagination-item>
              </template>
              <ui-pagination-item class="status-item"><span class="status" part="status" aria-current="page" aria-live="polite">${this.#status(page, count)}</span></ui-pagination-item>
              ${step('next', this.nextLabel, glyph(chevronRight), labelled)}
              ${this.firstLast ? step('last', this.lastLabel, glyph(doubleRight), false) : nothing}
            </ui-pagination-list>
          </ui-pagination>`)}
      </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-pagination': SpPagination;
  }
}
