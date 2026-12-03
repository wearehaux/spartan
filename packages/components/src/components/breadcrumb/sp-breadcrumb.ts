import { LitElement, css, html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { breadcrumbStyles } from './sp-breadcrumb.styles.js';
import { inBrowser } from '../shared/ui-sdk.js';

if (inBrowser) void import('@ui-sdk/web/menu');

export type BreadcrumbSize = 'md' | 'sm';
/** `chevron` and `slash` draw the built-in glyph; any other string is used as the separator text. */
export type BreadcrumbSeparator = 'chevron' | 'slash' | (string & {});

/** One step of the trail. Provide a list through `items`, or as `<sp-breadcrumb-item>` children. */
export interface BreadcrumbItem {
  /** Text of the step. Long labels truncate, and a native `title` shows the full text while clipped. */
  label: string;
  /** Where the step goes. A step without `href` is shown as text. The current page never links. */
  href?: string;
  /** Marks the current page. When no item is marked, the last item is the current page. */
  current?: boolean;
  /** Unique id. Names the `icon-<value>` slot and is reported in events. Defaults to the index. */
  value?: string;
  /** Link `target`, for example `_blank`. A click on a link with another target is not intercepted. */
  target?: string;
  /** Link `rel`. */
  rel?: string;
}

export interface BreadcrumbNavigateDetail {
  /** The link that was activated. */
  href: string;
  /** Position of the item in the full trail, including items hidden in the overflow menu. */
  index: number;
  /** The item that was activated. */
  item: BreadcrumbItem & { value: string };
  /** Whether the visible trail or the overflow menu was used. */
  source: 'link' | 'menu';
  /** The click behind the request. Cancel the event to stop the browser from following the link. */
  originalEvent: MouseEvent;
}

type ResolvedItem = BreadcrumbItem & { value: string };

/**
 * Describes one step of a breadcrumb and carries no visuals. `sp-breadcrumb` reads `label` (or the text
 * content), `href`, `value`, `current`, `target` and `rel`, then renders the whole trail in its own shadow
 * root. The carrier is hidden, so it never appears outside its parent.
 *
 * @attr label - Text of the step. Falls back to the element's text content.
 * @attr href - Where the step goes.
 * @attr value - Unique id, used for the `icon-<value>` slot.
 * @attr current - Marks the current page.
 * @attr target - Link target.
 * @attr rel - Link rel.
 */
export class SpBreadcrumbItem extends LitElement {
  static override styles = css`
    :host { display: none; }
  `;

  protected override render() { return html`<slot></slot>`; }
  get label() { return this.getAttribute('label') ?? this.textContent?.trim() ?? ''; }
  set label(next: string) { this.setAttribute('label', next); }
  get href() { return this.getAttribute('href') ?? ''; }
  set href(next: string) { this.setAttribute('href', next); }
  get value() { return this.getAttribute('value') ?? ''; }
  set value(next: string) { this.setAttribute('value', next); }
  get current() { return this.hasAttribute('current'); }
  set current(next: boolean) { this.toggleAttribute('current', Boolean(next)); }
}

/**
 * The page hierarchy of an app, as a labelled `nav` with an ordered list. The last step is the current
 * page: it carries `aria-current="page"` and is not a link. Every other step with an `href` is a real
 * `<a>`, so middle click, new tab and copy link work. The whole trail, including the overflow menu built
 * on ui-sdk Menu, renders in this element's shadow root so ui-sdk binds its parts.
 *
 * Provide steps as `items` (data) or as `<sp-breadcrumb-item label href>` children. Items win when both
 * are present. A leading icon goes in a child with `slot="icon-<value>"`, where `value` is the item's
 * `value` or its index. A custom separator is any child with `slot="separator"`: it is cloned into every
 * separator and never shown itself.
 *
 * Routing: a plain click on a link fires the cancelable, bubbling `sp-breadcrumb-navigate`. Call
 * `preventDefault()` to stop the browser from following the link and navigate with your router. Clicks
 * with a modifier key, a non-primary button, or a link `target` other than the page are left to the browser.
 *
 * Overflow: when `max-items` is set and the trail is longer, the middle collapses. `items-before-collapse`
 * steps stay at the start, the rest of the `max-items` budget stays at the end, and the hidden steps open
 * in a menu from an ellipsis button. The menu lists real links, so it follows the same routing rules.
 * Escape closes it and returns focus to the button. The ellipsis keeps a 44px hit area.
 *
 * @fires sp-breadcrumb-navigate - A link was activated with a plain click or Enter. Cancelable. `detail` is `{ href, index, item, source, originalEvent }`.
 * @slot icon-<value> - Leading icon of the item with this value (or index). Decorative, hidden from assistive technology.
 * @slot separator - A template for the separator. Cloned into every separator, never shown itself.
 * @csspart base - The `nav`.
 * @csspart list - The ordered list.
 * @csspart item - A list item, including the ellipsis item.
 * @csspart link - A link step.
 * @csspart page - The current page.
 * @csspart text - A step without a link that is not the current page.
 * @csspart icon - The leading icon container.
 * @csspart label - The step text.
 * @csspart separator - A separator.
 * @csspart ellipsis - The overflow button.
 * @csspart menu - The overflow menu panel.
 */
export class SpBreadcrumb extends LitElement {
  static override styles = breadcrumbStyles;

  static override properties = {
    label: {},
    size: { reflect: true },
    separator: { reflect: true },
    maxItems: { type: Number, attribute: 'max-items', reflect: true },
    itemsBeforeCollapse: { type: Number, attribute: 'items-before-collapse', reflect: true },
    overflowLabel: { attribute: 'overflow-label' },
    items: { attribute: false },
    _childItems: { state: true },
  };

  /** Accessible name of the navigation landmark. Give each breadcrumb on a page a distinct name. */
  declare label: string;
  /** Type scale, icon size and spacing. */
  declare size: BreadcrumbSize;
  /** `chevron` (default), `slash`, or any text such as `>` or `|`. A `slot="separator"` child overrides it. */
  declare separator: BreadcrumbSeparator;
  /** Most steps to show before the middle collapses into the ellipsis menu. `0` never collapses. */
  declare maxItems: number;
  /** Steps kept at the start when collapsed. The remaining `max-items` budget stays at the end. */
  declare itemsBeforeCollapse: number;
  /** Accessible name of the ellipsis button and the menu it opens. */
  declare overflowLabel: string;
  /** The steps as data. Takes precedence over `<sp-breadcrumb-item>` children. */
  declare items: BreadcrumbItem[] | undefined;
  declare _childItems: BreadcrumbItem[];

  #observer: MutationObserver | undefined;
  #resize: ResizeObserver | undefined;

  constructor() {
    super();
    this.label = 'Breadcrumb';
    this.size = 'md';
    this.separator = 'chevron';
    this.maxItems = 0;
    this.itemsBeforeCollapse = 1;
    this.overflowLabel = 'Show hidden pages';
    this.items = undefined;
    this._childItems = [];
  }

  get #resolved(): ResolvedItem[] {
    const source = this.items?.length ? this.items : this._childItems;
    return source.map((item, index) => ({ ...item, value: item.value || String(index) }));
  }

  override connectedCallback() {
    super.connectedCallback();
    this.#readChildren();
    this.#observer ??= new MutationObserver(() => { this.#readChildren(); this.requestUpdate(); });
    this.#observer.observe(this, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['label', 'href', 'value', 'current', 'target', 'rel'] });
  }

  override disconnectedCallback() {
    this.#observer?.disconnect();
    this.#resize?.disconnect();
    this.#resize = undefined;
    super.disconnectedCallback();
  }

  #readChildren() {
    const next: BreadcrumbItem[] = [];
    for (const child of this.children) {
      if (child.localName !== 'sp-breadcrumb-item') continue;
      const item: BreadcrumbItem = { label: child.getAttribute('label') ?? child.textContent?.trim() ?? '' };
      const href = child.getAttribute('href');
      if (href) item.href = href;
      const value = child.getAttribute('value');
      if (value) item.value = value;
      if (child.hasAttribute('current')) item.current = true;
      const target = child.getAttribute('target');
      if (target) item.target = target;
      const rel = child.getAttribute('rel');
      if (rel) item.rel = rel;
      next.push(item);
    }
    if (JSON.stringify(next) !== JSON.stringify(this._childItems)) this._childItems = next;
  }

  protected override firstUpdated() {
    this.#resize = new ResizeObserver(() => this.#syncTitles());
    const list = this.renderRoot.querySelector('ol');
    if (list) this.#resize.observe(list);
  }

  protected override updated(_changed: PropertyValues<this>) {
    this.#syncTitles();
  }

  /** A native `title` carries the full text of a clipped label, so no tooltip component is needed. */
  #syncTitles() {
    for (const el of this.renderRoot.querySelectorAll<HTMLElement>('.label')) {
      if (el.scrollWidth > el.clientWidth + 1) el.setAttribute('title', el.textContent?.trim() ?? '');
      else el.removeAttribute('title');
    }
  }

  /** The index of the current page: the first marked item, else the last. */
  #currentIndex(items: ResolvedItem[]) {
    const marked = items.findIndex(item => item.current);
    return marked >= 0 ? marked : items.length - 1;
  }

  /** Which items stay visible at the start and the end, and which collapse into the menu. */
  #plan(items: ResolvedItem[]) {
    const max = Math.floor(this.maxItems);
    if (!(max >= 2) || items.length <= max) return { head: items.length, tailStart: items.length };
    const head = Math.min(Math.max(0, Math.floor(this.itemsBeforeCollapse) || 0), max - 1);
    return { head, tailStart: items.length - (max - head) };
  }

  #onClick = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.composedPath().find((node): node is HTMLAnchorElement => node instanceof HTMLAnchorElement && node.dataset.index !== undefined);
    if (!link) return;
    if (link.target && link.target !== '_self') return;
    const items = this.#resolved;
    const index = Number(link.dataset.index);
    const item = items[index];
    if (!item?.href) return;
    const source = link.dataset.source === 'menu' ? 'menu' : 'link';
    const announced = new CustomEvent<BreadcrumbNavigateDetail>('sp-breadcrumb-navigate', { detail: { href: item.href, index, item, source, originalEvent: event }, bubbles: true, composed: true, cancelable: true });
    if (!this.dispatchEvent(announced)) event.preventDefault();
  };

  #separator(): TemplateResult {
    const template = this.querySelector(':scope > [slot="separator"]');
    if (template) return html`<span class="separator" part="separator" aria-hidden="true" data-kind="custom">${template.cloneNode(true)}</span>`;
    const kind = this.separator === 'slash' ? 'slash' : !this.separator || this.separator === 'chevron' ? 'chevron' : 'text';
    return html`<span class="separator" part="separator" aria-hidden="true" data-kind=${kind}>${kind === 'text' ? this.separator : nothing}</span>`;
  }

  #icon(item: ResolvedItem) {
    return html`<span class="icon" part="icon" aria-hidden="true"><slot name=${'icon-' + item.value} @slotchange=${(e: Event) => {
      const slot = e.target as HTMLSlotElement;
      slot.parentElement!.toggleAttribute('data-filled', slot.assignedNodes().length > 0);
    }}></slot></span>`;
  }

  #step(item: ResolvedItem, index: number, current: boolean) {
    const inner = html`${this.#icon(item)}<span class="label" part="label">${item.label}</span>`;
    if (current) return html`<span class="page" part="page" aria-current="page">${inner}</span>`;
    if (item.href) return html`<a class="link" part="link" href=${item.href} target=${ifDefined(item.target)} rel=${ifDefined(item.rel)} data-index=${index} data-source="link">${inner}</a>`;
    return html`<span class="text" part="text">${inner}</span>`;
  }

  #ellipsis(hidden: { item: ResolvedItem; index: number }[]) {
    return html`<li class="ellipsis-item" part="item">
      <ui-menu>
        <ui-menu-trigger><button type="button" class="ellipsis" part="ellipsis" aria-label=${this.overflowLabel}><span class="dots" aria-hidden="true"></span></button></ui-menu-trigger>
        <ui-menu-content part="menu" side="bottom" align="start" side-offset="4" aria-label=${this.overflowLabel}>
          ${hidden.map(({ item, index }) => item.href
            ? html`<ui-menu-item as-child value=${item.value}><a href=${item.href} target=${ifDefined(item.target)} rel=${ifDefined(item.rel)} data-index=${index} data-source="menu"><span>${item.label}</span></a></ui-menu-item>`
            : html`<ui-menu-item value=${item.value} disabled><span>${item.label}</span></ui-menu-item>`)}
        </ui-menu-content>
      </ui-menu>
      ${this.#separator()}
    </li>`;
  }

  override render() {
    const items = this.#resolved;
    const current = this.#currentIndex(items);
    const { head, tailStart } = this.#plan(items);
    const rows: TemplateResult[] = [];
    const step = (item: ResolvedItem, index: number) => html`<li part="item" ?data-current=${index === current}>${this.#step(item, index, index === current)}${index < items.length - 1 ? this.#separator() : nothing}</li>`;
    items.slice(0, head).forEach((item, index) => rows.push(step(item, index)));
    if (tailStart > head) rows.push(this.#ellipsis(items.slice(head, tailStart).map((item, offset) => ({ item, index: head + offset }))));
    items.slice(tailStart).forEach((item, offset) => rows.push(step(item, tailStart + offset)));
    return html`<nav part="base" aria-label=${this.label || nothing} @click=${this.#onClick}><ol part="list">${rows}</ol></nav>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-breadcrumb': SpBreadcrumb;
    'sp-breadcrumb-item': SpBreadcrumbItem;
  }
}
