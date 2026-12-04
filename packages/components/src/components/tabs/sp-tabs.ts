import { LitElement, css, html, nothing, type PropertyValues } from 'lit';
import { tabsStyles } from './sp-tabs.styles.js';
import { inBrowser } from '../shared/ui-sdk.js';

if (inBrowser) void import('@ui-sdk/web/tabs');

export type TabsOrientation = 'horizontal' | 'vertical';
export type TabsVariant = 'underline' | 'pill';
export type TabsActivation = 'automatic' | 'manual';
export type TabsSize = 'base' | 'sm';

/** One tab and its panel. Provide a list through `items`, or as `<sp-tab>` children. */
export interface TabItem {
  /** Unique id that pairs the tab with its panel. Reported in `sp-change`. */
  value: string;
  /** Tab text. Replace it with rich content through the `tab-<value>` slot. */
  label: string;
  /** Focusable but not selectable, as the tabs pattern asks. */
  disabled?: boolean;
  /** Plain-text panel content. Use the `panel-<value>` slot for markup. */
  content?: string;
}

export interface TabsChangeDetail {
  /** The tab that was chosen. */
  value: string;
  /** What asked for the change, for example `item-press`, `list-navigation` or `find-in-page`. */
  reason: string;
  /** `keyboard`, `mouse`, `touch`, `pen` or `virtual`, when ui-sdk reports it. */
  source?: string;
}

type UiTabs = HTMLElement & { value: string | null; api: { focus(): void } };

/**
 * Describes one tab and carries its panel content. It renders nothing by itself: `sp-tabs` reads
 * `value`, `label` and `disabled`, then projects the element into that tab's panel. Put the panel
 * markup inside it.
 *
 * @attr value - Unique id of the tab.
 * @attr label - Tab text.
 * @attr disabled - Focusable but not selectable.
 */
export class SpTab extends LitElement {
  static override styles = css`
    :host {
      display: block;
    }

    :host([hidden]) {
      display: none;
    }
  `;

  protected override render() { return html`<slot></slot>`; }
  get value() { return this.getAttribute('value') ?? ''; }
  set value(next: string) { this.setAttribute('value', next); }
  get label() { return this.getAttribute('label') ?? ''; }
  set label(next: string) { this.setAttribute('label', next); }
  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(next: boolean) { this.toggleAttribute('disabled', Boolean(next)); }
}

/**
 * A tablist with one panel per tab, built on ui-sdk Tabs. The whole `ui-tabs` tree renders in this
 * element's shadow root, so ui-sdk binds the parts and owns ARIA (`tablist`, `tab`, `tabpanel`,
 * `aria-selected`, `aria-controls`), the roving tab stop, Arrow, Home and End keys, and activation.
 *
 * Provide tabs as `items` (data) or as `<sp-tab value label>` children whose content is the panel.
 * Items win when both are present. Rich tab labels (icon, badge) go in a slotted element with
 * `slot="tab-<value>"`; rich panels with `slot="panel-<value>"` when using `items`.
 *
 * Selection is uncontrolled by default. `value` selects a tab without firing an event, like a native
 * input. A user choice fires the cancelable, bubbling `sp-change`. Call `preventDefault()` to keep the
 * current tab, which is how to control the tabs: cancel, validate, then set `value` yourself.
 *
 * Known limit: ui-sdk makes a panel a tab stop unless its own children hold a focusable element, and
 * slotted content is not its child. A panel with a field is therefore one extra Tab stop before it.
 *
 * A tab list wider (or, when vertical, taller) than its container scrolls inside the list, scrolls the
 * selected tab into view, and shows a fade at the clipped edge.
 *
 * @fires sp-change - A person chose a tab. `detail` is `{ value, reason, source }`. Cancelable.
 * @slot - `<sp-tab>` children (data carriers whose content is the panel).
 * @slot tab-<value> - Replaces the text of the tab with this value.
 * @slot panel-<value> - Content of the panel with this value (for `items`).
 * @csspart base - The tabs root.
 * @csspart frame - Wrapper around the list that draws the baseline.
 * @csspart list - The scrolling tablist.
 * @csspart tab - A tab button.
 * @csspart indicator - The sliding underline or pill behind the selected tab.
 * @csspart panel - A tab panel.
 */
export class SpTabs extends LitElement {
  static override styles = tabsStyles;

  static override properties = {
    value: { reflect: true },
    orientation: { reflect: true },
    variant: { reflect: true },
    activation: { reflect: true },
    size: { reflect: true },
    loop: { type: Boolean, reflect: true, converter: { fromAttribute: (v: string | null) => v !== 'false', toAttribute: (v: boolean) => (v ? '' : 'false') } },
    lazy: { type: Boolean, reflect: true },
    label: {},
    items: { attribute: false },
    _childItems: { state: true },
  };

  /** The selected tab. Empty selects the first enabled tab (and then reports it here). */
  declare value: string;
  /** Which arrow keys move between tabs, and how the list is laid out. */
  declare orientation: TabsOrientation;
  /** `underline` marks the selected tab with a bar; `pill` with a raised pill in a muted track. */
  declare variant: TabsVariant;
  /** `automatic` selects a tab as soon as an arrow key focuses it; `manual` waits for Enter or Space. */
  declare activation: TabsActivation;
  /** Tab height and type scale, following the Button sizes. */
  declare size: TabsSize;
  /** Whether arrow keys wrap past the first and last tab. Write `loop="false"` to stop at the ends. */
  declare loop: boolean;
  /** Renders a panel's content only after its tab was first selected. It stays mounted afterwards. */
  declare lazy: boolean;
  /** Accessible name of the tablist. Required when more than one tablist is on the page. */
  declare label: string;
  /** The tabs as data. Takes precedence over `<sp-tab>` children. */
  declare items: TabItem[] | undefined;
  declare _childItems: TabItem[];

  #observer: MutationObserver | undefined;
  #resize: ResizeObserver | undefined;
  #visited = new Set<string>();
  #selected = '';

  constructor() {
    super();
    this.value = '';
    this.orientation = 'horizontal';
    this.variant = 'underline';
    this.activation = 'automatic';
    this.size = 'base';
    this.loop = true;
    this.lazy = false;
    this.label = '';
    this.items = undefined;
    this._childItems = [];
  }

  get #items(): TabItem[] { return this.items?.length ? this.items : this._childItems; }
  get #uiTabs() { return this.renderRoot?.querySelector<UiTabs>('ui-tabs') ?? null; }
  get #list() { return this.renderRoot?.querySelector<HTMLElement>('.list') ?? null; }

  /** The tab that is shown: `value` when it names an enabled tab, else the first enabled tab. */
  get selectedValue() { return this.#selected; }

  /** Selects a tab like setting `value`: no `sp-change` fires. */
  select(value: string) { this.value = value; }
  /** Moves focus to the selected tab, or the tab that holds the tab stop. */
  override focus() { this.#uiTabs?.api?.focus(); }

  override connectedCallback() {
    super.connectedCallback();
    this.#readChildren();
    this.#observer ??= new MutationObserver(() => this.#readChildren());
    this.#observer.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ['value', 'label', 'disabled'] });
  }

  override disconnectedCallback() {
    this.#observer?.disconnect();
    this.#resize?.disconnect();
    this.#resize = undefined;
    super.disconnectedCallback();
  }

  /** Reads `<sp-tab>` children and gives each the slot of its panel. */
  #readChildren() {
    const next: TabItem[] = [];
    [...this.children].forEach((child, index) => {
      if (child.localName !== 'sp-tab') return;
      const value = child.getAttribute('value') ?? String(index);
      const slot = `panel-${value}`;
      if (child.getAttribute('slot') !== slot) child.setAttribute('slot', slot);
      next.push({ value, label: child.getAttribute('label') ?? value, disabled: child.hasAttribute('disabled') });
    });
    if (JSON.stringify(next) !== JSON.stringify(this._childItems)) this._childItems = next;
  }

  protected override willUpdate(_changed: PropertyValues<this>) {
    const items = this.#items;
    const enabled = items.filter(item => !item.disabled);
    this.#selected = enabled.find(item => item.value === this.value)?.value ?? enabled[0]?.value ?? '';
    // An unset value reports the default tab, so a reader of `value` always sees what is shown.
    if (!this.value && this.#selected) this.value = this.#selected;
    if (this.#selected) this.#visited.add(this.#selected);
  }

  protected override firstUpdated() {
    this.#resize = new ResizeObserver(() => this.#measureOverflow());
    const list = this.#list;
    if (list) this.#resize.observe(list);
  }

  protected override updated() {
    // ui-sdk owns selection state, so write the shown tab to it only when it differs.
    const ui = this.#uiTabs;
    if (ui && this.#selected && ui.value !== this.#selected) ui.value = this.#selected;
    this.#measureOverflow();
  }

  /** Marks which edges of the list are clipped, in physical directions, so CSS can fade them. */
  #measureOverflow() {
    const list = this.#list;
    if (!list) return;
    const vertical = this.orientation === 'vertical';
    let start = false, end = false;
    if (vertical) {
      start = list.scrollTop > 1;
      end = list.scrollHeight - list.clientHeight - list.scrollTop > 1;
    } else {
      const rtl = getComputedStyle(list).direction === 'rtl';
      const max = list.scrollWidth - list.clientWidth;
      const [min, top] = rtl ? [-max, 0] : [0, max];
      start = list.scrollLeft - min > 1; // clipped at the left
      end = top - list.scrollLeft > 1; // clipped at the right
    }
    list.toggleAttribute('data-fade-start', start);
    list.toggleAttribute('data-fade-end', end);
  }

  #onValueChange = (event: Event) => {
    const { value, reason, source } = (event as CustomEvent<{ value: string | null; reason: string; source?: string }>).detail;
    // Motion follows the input: a pointer slides the indicator and fades the panel in, the keyboard moves
    // both at once, and a `value` write slides the indicator only. This runs before ui-sdk moves the
    // indicator, so the right timing is already in place.
    const root = event.currentTarget as HTMLElement;
    if (reason === 'imperative') delete root.dataset.input;
    else root.dataset.input = source === 'keyboard' ? 'keyboard' : 'pointer';
    // Our own property writes come back as `imperative`; they are not a person's choice.
    if (reason === 'imperative' || value == null) return;
    const announced = new CustomEvent<TabsChangeDetail>('sp-change', { detail: { value, reason, source }, bubbles: true, composed: true, cancelable: true });
    if (!this.dispatchEvent(announced)) { event.preventDefault(); return; }
    this.value = value;
  };

  override render() {
    const items = this.#items;
    return html`
      <ui-tabs class="tabs" part="base" orientation=${this.orientation === 'vertical' ? 'vertical' : 'horizontal'}
        activation=${this.activation === 'manual' ? 'manual' : 'automatic'} loop=${this.loop ? nothing : 'false'}
        default-value=${this.#selected || nothing} @valuechange=${this.#onValueChange}>
        <div class="frame" part="frame">
          <ui-tabs-list class="list" part="list" aria-label=${this.label || nothing} @scroll=${() => this.#measureOverflow()}>
            ${items.map(item => html`<ui-tabs-tab value=${item.value} ?disabled=${item.disabled}><button type="button" part="tab"><slot name=${'tab-' + item.value}>${item.label}</slot></button></ui-tabs-tab>`)}
            <ui-tabs-indicator part="indicator"></ui-tabs-indicator>
          </ui-tabs-list>
        </div>
        ${items.map(item => html`<ui-tabs-panel value=${item.value} part="panel">${this.lazy && !this.#visited.has(item.value) ? nothing : html`<slot name=${'panel-' + item.value}>${item.content ?? nothing}</slot>`}</ui-tabs-panel>`)}
      </ui-tabs>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-tabs': SpTabs;
    'sp-tab': SpTab;
  }
}
