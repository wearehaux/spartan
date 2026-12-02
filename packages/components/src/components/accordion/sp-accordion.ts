import { LitElement, html, nothing, svg, type PropertyValues, type TemplateResult } from 'lit';
import { html as staticHtml, unsafeStatic } from 'lit/static-html.js';
import { accordionStyles } from './sp-accordion.styles.js';
import { inBrowser } from '../shared/ui-sdk.js';
import type { SpAccordionItem } from './sp-accordion-item.js';

if (inBrowser) void import('@ui-sdk/web/accordion');

export type AccordionType = 'single' | 'multiple';
export type AccordionVariant = 'separated' | 'bordered' | 'flush';

/** One accordion item, passed through the `items` property. */
export interface AccordionItemData {
  /** Unique id. It is the value that appears in the accordion's `value`, and names the item's slots. */
  id: string;
  /** Trigger text. Replace it with rich content through the `trigger-<id>` slot. */
  title: string;
  /** Prevents the item from opening or closing. Its trigger stays focusable. */
  disabled?: boolean;
  /** Starts the item open when the accordion has no `value` of its own. */
  defaultOpen?: boolean;
  /** Plain panel text, used when the `panel-<id>` slot has no content. */
  content?: string;
}

export type AccordionChangeDetail = {
  /** The open item ids after the change. */
  value: string[];
  /** The item that opened or closed. Null when several changed at once, for example `closeAll()`. */
  id: string | null;
  /** Whether that item opens (true) or closes (false). Null when `id` is null. */
  open: boolean | null;
  /** Why: `trigger-press`, `find-in-page` or `imperative`. */
  reason: string;
};
export type AccordionOpenCompleteDetail = { id: string; open: boolean };

const NONE: string[] = [];
const csv = {
  fromAttribute: (v: string | null) => (v ? v.split(',').map(s => s.trim()).filter(Boolean) : []),
  toAttribute: (v: string[]) => v.join(','),
};
// Boolean attribute that defaults to on: absent or any value but "false" means on.
const defaultOn = { fromAttribute: (v: string | null) => v !== 'false', toAttribute: (v: boolean) => (v ? '' : 'false') };

const chevron = svg`<svg class="chevron" part="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6"></path></svg>`;

let uid = 0;

/**
 * A vertical stack of headings that each show or hide a section of content.
 *
 * The whole ui-sdk `ui-accordion` tree renders inside this element's shadow root, because ui-sdk
 * parts bind to their owner through DOM ancestry, which cannot cross shadow roots. Items come from
 * the `items` property or from child `<sp-accordion-item>` data carriers (non-rendering). Rich
 * content is projected through named slots rendered inside the ui parts.
 *
 * Tab moves between triggers (disabled ones included, so they can be discovered). Enter and Space
 * toggle the focused item. Arrow Up, Arrow Down, Home and End move focus between triggers, and
 * Arrow Down on the last trigger wraps to the first. Panels animate their height and respect
 * `prefers-reduced-motion`. Panels stay mounted while closed, so slotted content keeps its state.
 *
 * Events:
 * - `sp-change` (bubbles, composed, **cancelable**): fires before the open items change, from a
 *   press, find-in-page or an imperative call. `detail` is {@link AccordionChangeDetail}. Call
 *   `preventDefault()` to cancel. Setting `value` fires nothing.
 * - `sp-open-complete` (bubbles, composed): fires after an item's panel finishes opening or closing.
 *   `detail` is {@link AccordionOpenCompleteDetail}.
 *
 * @slot trigger-<id> - Rich trigger content for the item with that id. Replaces its `title`.
 * @slot panel-<id> - Panel content for the item with that id. A child `<sp-accordion-item>` is
 *   assigned here automatically.
 * @csspart base - The outer wrapper.
 * @csspart accordion - The element that groups the items. The border of the bordered variant is here.
 * @csspart item - One item.
 * @csspart heading - The heading that wraps a trigger.
 * @csspart trigger - The trigger button.
 * @csspart title - The trigger text wrapper.
 * @csspart chevron - The disclosure chevron.
 * @csspart panel - A panel, the element that animates its height.
 * @csspart content - The padded wrapper inside a panel.
 */
export class SpAccordion extends LitElement {
  static override styles = accordionStyles;

  static override properties = {
    type: { reflect: true },
    value: { converter: csv },
    collapsible: { converter: defaultOn, reflect: true },
    disabled: { type: Boolean, reflect: true },
    variant: { reflect: true },
    headingLevel: { type: Number, attribute: 'heading-level' },
    hiddenUntilFound: { type: Boolean, attribute: 'hidden-until-found' },
    items: { attribute: false },
    _carriers: { state: true },
  };

  /** `single` keeps one item open at a time. `multiple` lets items open independently. */
  declare type: AccordionType;
  /** The ids of the open items. Attribute form is comma separated. Setting it fires no event. */
  declare value: string[];
  /** In `single` mode, whether the open item can be closed. With `false` one item always stays open. */
  declare collapsible: boolean;
  /** Prevents every item from opening or closing. Triggers stay focusable. */
  declare disabled: boolean;
  /** `separated` gives each item its own surface, `bordered` one outlined group, `flush` only dividers. */
  declare variant: AccordionVariant;
  /** The heading level (1 to 6) that wraps each trigger. Pick one that fits the surrounding document. */
  declare headingLevel: number;
  /** Lets the browser's find in page match and open closed panels. */
  declare hiddenUntilFound: boolean;
  /** Item data. When empty, child `<sp-accordion-item>` carriers are used instead. */
  declare items: AccordionItemData[];
  declare _carriers: AccordionItemData[];

  #defaultsApplied = false;
  #uid = ++uid;
  #carrierEls: SpAccordionItem[] = [];

  constructor() {
    super();
    this.type = 'single';
    this.value = NONE;
    this.collapsible = true;
    this.disabled = false;
    this.variant = 'flush';
    this.headingLevel = 3;
    this.hiddenUntilFound = false;
    this.items = [];
    this._carriers = [];
    this.addEventListener('sp-accordion-item-update', () => this.#syncCarriers());
  }

  /** The element's ui-sdk controller, or null before ui-sdk has loaded. */
  get #api(): { open(v: string): boolean; close(v: string): boolean; toggle(v: string): boolean; openAll(): boolean; closeAll(): boolean; focus(v?: string): void } | null {
    return (this.renderRoot?.querySelector('ui-accordion') as unknown as { api?: never } | null)?.api ?? null;
  }

  /** Opens an item. In `single` mode this closes the others. Fires `sp-change`. */
  open(id: string) { return this.#api?.open(id) ?? false; }
  /** Closes an item, unless it must stay open. Fires `sp-change`. */
  close(id: string) { return this.#api?.close(id) ?? false; }
  /** Toggles an item. Fires `sp-change`. */
  toggle(id: string) { return this.#api?.toggle(id) ?? false; }
  /** Opens every enabled item. Only in `multiple` mode. */
  openAll() { return this.#api?.openAll() ?? false; }
  /** Closes every item that may close. */
  closeAll() { return this.#api?.closeAll() ?? false; }
  /** Moves focus to an item's trigger, or to the first trigger. */
  focusItem(id?: string) {
    const triggers = this.#triggers();
    const index = id === undefined ? 0 : this.#resolvedItems().findIndex(item => item.id === id);
    triggers[Math.max(index, 0)]?.focus();
  }

  #observer?: MutationObserver;

  override connectedCallback() {
    super.connectedCallback();
    this.#syncCarriers();
    // Carriers added or removed after first paint.
    this.#observer = new MutationObserver(() => this.#syncCarriers());
    this.#observer.observe(this, { childList: true });
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#observer?.disconnect();
  }

  #resolvedItems(): AccordionItemData[] {
    return this.items.length ? this.items : this._carriers;
  }

  #triggers() {
    return [...(this.renderRoot?.querySelectorAll<HTMLButtonElement>('ui-accordion-trigger > button') ?? [])];
  }

  // Carriers keep their data in attributes. Give each an id, then point it at its panel slot so it
  // is projected into the item's panel.
  #syncCarriers() {
    const els = [...this.children].filter((el): el is SpAccordionItem => el.localName === 'sp-accordion-item');
    this.#carrierEls = els;
    const next = els.map((el, index) => {
      if (!el.id) el.id = `sp-accordion-${this.#uid}-item-${index}`;
      const slot = `panel-${el.id}`;
      if (el.getAttribute('slot') !== slot) el.setAttribute('slot', slot);
      return { id: el.id, title: el.heading, disabled: el.disabled, defaultOpen: el.defaultOpen };
    });
    const same = next.length === this._carriers.length && next.every((item, i) => {
      const prev = this._carriers[i];
      return item.id === prev.id && item.title === prev.title && item.disabled === prev.disabled && item.defaultOpen === prev.defaultOpen;
    });
    if (!same) this._carriers = next;
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (this.#defaultsApplied) return;
    const items = this.#resolvedItems();
    if (!items.length) return;
    this.#defaultsApplied = true;
    if (this.value !== NONE) return;
    const open = items.filter(item => item.defaultOpen).map(item => item.id);
    if (open.length) this.value = this.type === 'multiple' ? open : open.slice(0, 1);
    void changed;
  }

  #keydown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const triggers = this.#triggers();
    const index = triggers.indexOf(event.composedPath()[0] as HTMLButtonElement);
    // Ignore keys from nested accordions and from content inside panels.
    if (index < 0) return;
    let next = -1;
    if (event.key === 'ArrowDown') next = (index + 1) % triggers.length;
    else if (event.key === 'ArrowUp') next = (index - 1 + triggers.length) % triggers.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = triggers.length - 1;
    if (next < 0) return;
    event.preventDefault();
    triggers[next].focus();
  };

  #onValueChange = (event: Event) => {
    if (event.target !== event.currentTarget) return;
    const detail = (event as CustomEvent<{ value: string[]; reason: string }>).detail;
    const before = this.value, after = [...detail.value];
    const opened = after.filter(id => !before.includes(id)), closed = before.filter(id => !after.includes(id));
    const changed = [...opened, ...closed];
    const id = changed.length === 1 ? changed[0] : null;
    const sp = new CustomEvent<AccordionChangeDetail>('sp-change', {
      bubbles: true, composed: true, cancelable: true,
      detail: { value: after, id, open: id === null ? null : opened.length === 1, reason: detail.reason },
    });
    if (!this.dispatchEvent(sp)) { event.preventDefault(); return; }
    this.value = after;
  };

  #onOpenComplete = (id: string) => (event: Event) => {
    const open = (event as CustomEvent<{ value: boolean }>).detail.value;
    this.dispatchEvent(new CustomEvent<AccordionOpenCompleteDetail>('sp-open-complete', { bubbles: true, composed: true, detail: { id, open } }));
  };

  #renderItem(item: AccordionItemData, tag: string): TemplateResult {
    const trigger = html`<span class="title" part="title"><slot name=${'trigger-' + item.id}>${item.title}</slot></span>${chevron}`;
    const heading = staticHtml`<${unsafeStatic(tag)} class="heading" part="heading"><ui-accordion-trigger class="trigger"><button type="button" part="trigger">${trigger}</button></ui-accordion-trigger></${unsafeStatic(tag)}>`;
    return html`
      <ui-accordion-item class="item" part="item" value=${item.id} ?disabled=${item.disabled} @openchangecomplete=${this.#onOpenComplete(item.id)}>
        <ui-accordion-header class="header">${heading}</ui-accordion-header>
        <ui-accordion-panel class="panel" part="panel">
          <div class="content" part="content"><slot name=${'panel-' + item.id}>${item.content ?? nothing}</slot></div>
        </ui-accordion-panel>
      </ui-accordion-item>
    `;
  }

  override render() {
    const level = Math.min(6, Math.max(1, Math.round(Number(this.headingLevel)) || 3));
    const tag = `h${level}`;
    return html`
      <div class="root" part="base" @keydown=${this.#keydown}>
        <ui-accordion
          class="accordion"
          part="accordion"
          ?multiple=${this.type === 'multiple'}
          collapsible=${String(this.collapsible)}
          ?disabled=${this.disabled}
          keep-mounted
          ?hidden-until-found=${this.hiddenUntilFound}
          .value=${this.value}
          @valuechange=${this.#onValueChange}
        >
          ${this.#resolvedItems().map(item => this.#renderItem(item, tag))}
        </ui-accordion>
        <slot class="carriers"></slot>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-accordion': SpAccordion;
  }
}
