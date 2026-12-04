import { LitElement, html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { accessibleLabelText, watchLabelAssociations } from '../shared/accessible-label.js';
import { inBrowser } from '../shared/ui-sdk.js';
import { carrierText } from '../select/sp-select-item.js';
import '../spinner/define.js';
import { comboboxStyles } from './sp-combobox.styles.js';

if (inBrowser) void import('@ui-sdk/web/combobox');

export type ComboboxSize = 'sm' | 'base';
export type ComboboxAppearance = 'default' | 'outlined' | 'filled';
export type ComboboxFilter = 'contains' | 'startsWith' | 'none';

/** One option. Provide a list through `items`, or as `<sp-combobox-item>` children. */
export interface ComboboxItem {
  /** What the value becomes when the option is chosen. Unique and not empty. */
  value: string;
  /** The text shown in the list, matched by filtering, and shown in the input or chip once chosen. Defaults to `value`. */
  label?: string;
  /** Secondary text under the label. Rich markup goes in a `description-<value>` slot. */
  description?: string;
  /** More words that filtering matches, such as a username or a local name. */
  keywords?: string[];
  /** Skips the option: arrow keys pass it and it cannot be chosen. */
  disabled?: boolean;
}
/** A titled run of options. */
export interface ComboboxGroup {
  type: 'group';
  label: string;
  items: ComboboxItem[];
}
export interface ComboboxSeparator {
  type: 'separator';
}
/** Everything the `items` property accepts, in list order. */
export type ComboboxEntry = ComboboxItem | ComboboxGroup | ComboboxSeparator;

interface Option {
  value: string;
  label: string;
  description: string;
  keywords: string[];
  disabled: boolean;
  /** A decorative icon cloned from an `sp-combobox-item` carrier. */
  start?: Node;
  /** Rich description cloned from an `sp-combobox-item` carrier. */
  descriptionNode?: Node;
}
type Entry = { type: 'item'; item: Option } | { type: 'group'; label: string; items: Option[] } | { type: 'separator' };

/** The ui-sdk Combobox root, with the parts of its API this component uses. */
type UiCombobox = HTMLElement & {
  open: boolean;
  value: unknown;
  query: string;
  itemToLabel?: (value: unknown) => string;
  api?: { setOpen(open: boolean, options?: { reason?: string }): boolean; isOpen(): boolean; setQuery(query: string, options?: { reason?: string }): boolean };
};
type UiDetail<T = unknown> = { value: T; reason: string; event?: Event };

const CONFIG_MESSAGE = 'Combobox items need unique, non-empty values.';
const REQUIRED_MESSAGE = 'Choose an option.';
/** Reasons for a value change that this element caused itself, or that a form caused: never a user edit. */
const QUIET = new Set(['reset', 'restore', 'imperative']);

/**
 * Searchable select on ui-sdk Combobox. Typing filters the options; the arrow keys move a highlight
 * while focus stays in the input (`aria-activedescendant`); Enter chooses; Escape closes and brings
 * back the chosen label. With `multiple`, each chosen option becomes a removable chip inside the field,
 * the list stays open as options toggle, and Backspace in the empty input removes the last chip.
 *
 * The input, chips, popup and every option render in this element's shadow root, because ui-sdk parts
 * bind to their owner through DOM ancestry, which does not cross shadow roots. ui-sdk owns filtering,
 * keyboard, pointer, focus, positioning and ARIA.
 *
 * Provide options with the `items` property (data), or with `sp-combobox-item`, `sp-combobox-group` and
 * `sp-combobox-separator` children. Those children are hidden data carriers: they render nothing, and
 * the combobox reads their attributes and text (and watches them for changes). `items` wins when both
 * are present. A carrier or group that is `hidden` or `inert` leaves the list.
 *
 * Server results: set `filter="none"`, listen for `sp-search`, set `loading` while the request runs, then
 * replace `items`. The list shows a loading row and announces it; `empty` shows when nothing matched.
 *
 * The control is form associated: it submits the chosen value under `name` (one entry per chip with
 * `multiple`), never the typed text. Setting `value` or `values` from script fires no event. A user
 * choice, removal or clear fires one `input` and one `change`.
 *
 * Name it with `label`, a `label` slot, `aria-label`, `labelled-by` or a `<label for>`.
 *
 * @fires input - The value changed through the user. Bubbles and composes. Read `value` or `values`.
 * @fires change - Same moment as `input`. Bubbles and composes.
 * @fires sp-search - The typed text changed. `detail.query` holds it. Bubbles and composes.
 * @slot - `sp-combobox-item`, `sp-combobox-group` and `sp-combobox-separator` children.
 * @slot label - Rich visible label, instead of the `label` property.
 * @slot description - Rich helper text, instead of the `description` property.
 * @slot error - Rich error text, instead of the `error` property.
 * @slot start - A decorative icon at the start of the field.
 * @slot empty - Shown in the list when nothing matches. Defaults to "No results".
 * @slot loading - Shown in the list while `loading`. Defaults to "Loading".
 * @slot start-<value> - A decorative icon for the option with this value (for `items`).
 * @slot description-<value> - Rich description for the option with this value (for `items`).
 * @csspart label - The visible label.
 * @csspart field - The field frame.
 * @csspart start - The leading icon of the field.
 * @csspart chips - The chip row, with `multiple`.
 * @csspart chip - A chip.
 * @csspart chip-remove - The remove button of a chip.
 * @csspart input - The text input.
 * @csspart clear - The clear button.
 * @csspart toggle - The button that opens and closes the list.
 * @csspart description - The helper text.
 * @csspart error - The error text.
 * @csspart content - The popup.
 * @csspart viewport - The scrolling area.
 * @csspart list - The listbox.
 * @csspart status - The loading row.
 * @csspart empty - The empty message.
 * @csspart group - A group.
 * @csspart group-label - A group heading.
 * @csspart separator - A separator.
 * @csspart item - An option.
 * @csspart item-start - The icon of an option.
 * @csspart item-content - The text column of an option.
 * @csspart item-label - The label of an option. Matched text is a `mark`.
 * @csspart item-description - The description of an option.
 * @csspart item-indicator - The check of a selected option.
 */
export class SpCombobox extends LitElement {
  static formAssociated = true;
  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true };
  static override styles = comboboxStyles;

  static override properties = {
    value: { attribute: false, noAccessor: true },
    values: { attribute: false, noAccessor: true },
    defaultValue: { attribute: 'value' },
    items: { attribute: false },
    name: { reflect: true },
    size: { reflect: true },
    appearance: { reflect: true },
    label: {},
    description: {},
    error: {},
    placeholder: {},
    disabled: { type: Boolean, reflect: true },
    readOnly: { type: Boolean, reflect: true, attribute: 'readonly' },
    required: { type: Boolean, reflect: true },
    invalid: { type: Boolean, reflect: true },
    open: { type: Boolean, reflect: true },
    multiple: { type: Boolean, reflect: true },
    clearable: { type: Boolean },
    loading: { type: Boolean, reflect: true },
    filter: {},
    maxSelected: { type: Number, attribute: 'max-selected' },
    autoHighlight: { attribute: 'auto-highlight', converter: (v: string | null) => v !== 'false' },
    ariaLabel: { attribute: 'aria-label' },
    labelledBy: { attribute: 'labelled-by' },
    describedBy: { attribute: 'described-by' },
    align: { reflect: true },
    side: { reflect: true },
  };

  /** The value the combobox starts with, and the one a form reset returns to. The `value` attribute; comma-separated with `multiple`. */
  declare defaultValue: string;
  /** The options as data. When it has entries it replaces the `sp-combobox-item` children. */
  declare items: ComboboxEntry[] | undefined;
  declare name: string;
  declare size: ComboboxSize;
  declare appearance: ComboboxAppearance;
  declare label: string;
  declare description: string;
  declare error: string;
  declare placeholder: string;
  declare disabled: boolean;
  declare readOnly: boolean;
  declare required: boolean;
  declare invalid: boolean;
  declare open: boolean;
  /** Several options can be chosen; each shows as a removable chip. */
  declare multiple: boolean;
  /** Shows a clear button while there is a value or text. */
  declare clearable: boolean;
  /** Results are on their way: the list shows a loading row and is busy. */
  declare loading: boolean;
  /** How typing narrows the list. `none` keeps every item, for results a server already filtered. */
  declare filter: ComboboxFilter;
  /** With `multiple`, how many options can be chosen. Other options disable once it is reached. */
  declare maxSelected: number | undefined;
  /** Highlights the first match while typing, so Enter chooses it. Set `auto-highlight="false"` to turn it off. */
  declare autoHighlight: boolean;
  declare ariaLabel: string | null;
  declare labelledBy: string;
  declare describedBy: string;
  declare align: 'start' | 'end';
  declare side: 'top' | 'bottom';

  readonly #internals: ElementInternals;
  #values: string[] = [];
  #dirty = false;
  #formDisabled = false;
  #customError = '';
  #showValidity = false;
  #configError = '';
  #entries: Entry[] = [];
  #options: Option[] = [];
  #signature = '';
  #labelSignature: string | null = null;
  #observer: MutationObserver | undefined;
  #labelObserver: MutationObserver | undefined;
  #stopAssociations: (() => void) | undefined;

  constructor() {
    super();
    this.#internals = this.attachInternals();
    this.defaultValue = '';
    this.items = undefined;
    this.name = '';
    this.size = 'base';
    this.appearance = 'default';
    this.label = '';
    this.description = '';
    this.error = '';
    this.placeholder = 'Search';
    this.disabled = false;
    this.readOnly = false;
    this.required = false;
    this.invalid = false;
    this.open = false;
    this.multiple = false;
    this.clearable = false;
    this.loading = false;
    this.filter = 'contains';
    this.maxSelected = undefined;
    this.autoHighlight = true;
    this.ariaLabel = null;
    this.labelledBy = '';
    this.describedBy = '';
    this.align = 'start';
    this.side = 'bottom';
    this.addEventListener('invalid', () => { this.#showValidity = true; this.requestUpdate(); });
    // An external `<label for>` clicks the host: move focus to the input without opening the list.
    this.addEventListener('click', event => {
      if (event.composedPath()[0] === this) setTimeout(() => { if (!event.defaultPrevented && !this.controlDisabled) this.input?.focus(); }, 0);
    });
  }

  /** The text input, for integration that needs the native element. */
  get input() { return this.renderRoot?.querySelector<HTMLInputElement>('.control') ?? null; }
  get #root() { return this.renderRoot?.querySelector<UiCombobox>('.root') ?? null; }
  get controlDisabled() { return this.disabled || this.#formDisabled; }

  /** The chosen value, or an empty string. With `multiple`, the chosen values joined with commas. */
  get value() { return this.multiple ? this.#values.join(',') : (this.#values[0] ?? ''); }
  set value(value: string) { this.values = this.#parse(String(value ?? '')); }
  /** The chosen values, in the order they were chosen. One value at most without `multiple`. */
  get values() { return [...this.#values]; }
  set values(values: string[]) {
    const old = this.#values;
    this.#dirty = true;
    const next = [...new Set((values ?? []).map(String).filter(Boolean))];
    this.#values = this.multiple ? next : next.slice(0, 1);
    this.requestUpdate('values', old);
  }
  get form() { return this.#internals.form; }
  get validity() { return this.#internals.validity; }
  get validationMessage() { return this.#internals.validationMessage; }
  get willValidate() { return this.#internals.willValidate; }
  checkValidity() { this.#sync(); return this.#internals.checkValidity(); }
  reportValidity() { this.#sync(); return this.#internals.reportValidity(); }
  setCustomValidity(message: string) { this.#customError = String(message ?? ''); this.#sync(); this.requestUpdate(); }
  formDisabledCallback(disabled: boolean) { this.#formDisabled = disabled; this.requestUpdate(); }
  formResetCallback() {
    this.#dirty = false;
    this.#values = this.#parse(this.defaultValue);
    this.#showValidity = false;
    this.open = false;
    this.requestUpdate();
    // The typed text returns to the chosen label (or empties), as a native reset clears an input.
    this.updateComplete.then(() => { const root = this.#root; if (root?.api) root.api.setQuery(this.multiple ? '' : this.#labelOf(this.#values[0] ?? ''), { reason: 'reset' }); });
  }
  formStateRestoreCallback(state: string | File | FormData | null) {
    if (typeof state === 'string') this.value = state;
    else if (state instanceof FormData) this.values = [...state.values()].map(String);
  }

  override focus(options?: FocusOptions) { this.input?.focus(options); }
  show() { if (!this.controlDisabled && !this.readOnly) { this.open = true; this.input?.focus(); } }
  hide() { this.open = false; }

  override connectedCallback() {
    super.connectedCallback();
    this.#readModel();
    this.#observer ??= new MutationObserver(() => { this.#readModel(); this.requestUpdate(); });
    this.#observer.observe(this, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['value', 'label', 'description', 'keywords', 'disabled', 'hidden', 'inert', 'slot'] });
    this.#stopAssociations = watchLabelAssociations(this, () => this.#a11y());
    if (inBrowser) customElements.whenDefined('ui-combobox').then(() => this.requestUpdate());
  }
  override disconnectedCallback() {
    this.#observer?.disconnect();
    this.#labelObserver?.disconnect();
    this.#stopAssociations?.();
    this.#stopAssociations = undefined;
    this.open = false;
    super.disconnectedCallback();
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    if ((changed.has('defaultValue') || changed.has('multiple')) && !this.#dirty) this.#values = this.#parse(this.defaultValue);
    else if (changed.has('multiple') && !this.multiple) this.#values = this.#values.slice(0, 1);
    if (changed.has('items')) this.#readModel();
    if (this.controlDisabled || this.readOnly) this.open = false;
  }
  protected override updated(changed: PropertyValues<this>) {
    this.#sync();
    // A new chip row (multiple toggled) needs ui-sdk to render its chips again.
    if (changed.has('multiple')) this.#labelSignature = null;
    const root = this.#root;
    if (!root || !customElements.get('ui-combobox')) return;
    // A new function makes ui-sdk rebuild every chip, which drops focus from a chip: assign one only when the labels changed.
    if (this.#labelSignature !== this.#signature || !root.itemToLabel) {
      this.#labelSignature = this.#signature;
      root.itemToLabel = value => this.#labelOf(String(value ?? ''));
    }
    const want = this.multiple ? [...this.#values] : (this.#values[0] ?? null);
    if (!same(root.value, want)) root.value = want;
    if (root.open !== this.open) root.open = this.open;
  }
  protected override async getUpdateComplete() {
    let done = await super.getUpdateComplete();
    while (this.isUpdatePending) done = await super.getUpdateComplete();
    if (inBrowser) {
      await customElements.whenDefined('ui-combobox');
      done = await super.getUpdateComplete();
    }
    return done;
  }

  // ---- model ----------------------------------------------------------------------------------------

  #parse(text: string) {
    const raw = String(text ?? '');
    const list = this.multiple ? raw.split(',').map(v => v.trim()).filter(Boolean) : raw ? [raw] : [];
    return [...new Set(list)];
  }
  #labelOf(value: string) { return this.#options.find(o => o.value === value)?.label ?? value; }
  #hasSlot(name: string) { return [...this.children].some(el => el.getAttribute('slot') === name); }
  #errorText() { return this.error?.trim() || [...this.children].filter(el => el.getAttribute('slot') === 'error').map(el => el.textContent).join(' ').trim(); }
  #slotText(name: string) { return [...this.children].filter(el => el.getAttribute('slot') === name).map(accessibleLabelText).join(' ').trim(); }

  /** Builds the option list from `items` or the carrier children, and keeps stable data while nothing changed. */
  #readModel() {
    const seen = new Set<string>();
    let configError = '';
    const accept = (option: Option) => {
      if (!option.value || seen.has(option.value)) { configError = CONFIG_MESSAGE; return false; }
      seen.add(option.value);
      return true;
    };
    const entries: Entry[] = [];
    if (this.items?.length) {
      const option = (item: ComboboxItem): Option => ({ value: String(item.value ?? ''), label: item.label?.trim() || String(item.value ?? ''), description: item.description?.trim() || this.#slotText('description-' + item.value), keywords: (item.keywords ?? []).map(String), disabled: !!item.disabled });
      for (const entry of this.items) {
        if ('type' in entry && entry.type === 'separator') entries.push({ type: 'separator' });
        else if ('type' in entry && entry.type === 'group') entries.push({ type: 'group', label: entry.label ?? '', items: (entry.items ?? []).map(option).filter(accept) });
        else { const o = option(entry as ComboboxItem); if (accept(o)) entries.push({ type: 'item', item: o }); }
      }
    } else {
      const optionOf = (el: Element): Option => {
        const start = el.querySelector(':scope > [slot="start"]')?.cloneNode(true) as Element | undefined;
        start?.removeAttribute('slot');
        const description = el.querySelector(':scope > [slot="description"]')?.cloneNode(true) as Element | undefined;
        description?.removeAttribute('slot');
        const value = el.getAttribute('value') ?? '';
        const keywords = (el.getAttribute('keywords') ?? '').split(',').map(k => k.trim()).filter(Boolean);
        return { value, label: carrierText(el) || value, description: el.getAttribute('description')?.trim() || (description ? accessibleLabelText(description) : ''), keywords, disabled: el.hasAttribute('disabled'), start, descriptionNode: description };
      };
      const walk = (parent: Element, into: Entry[]) => {
        for (const el of parent.children) {
          if (el.hasAttribute('hidden') || el.hasAttribute('inert') || el.hasAttribute('slot') || el.localName === 'sp-combobox') continue;
          if (el.localName === 'sp-combobox-item') { const o = optionOf(el); if (accept(o)) into.push({ type: 'item', item: o }); }
          else if (el.localName === 'sp-combobox-separator') into.push({ type: 'separator' });
          else if (el.localName === 'sp-combobox-group') {
            const inner: Entry[] = [];
            walk(el, inner);
            into.push({ type: 'group', label: el.getAttribute('label')?.trim() || '', items: inner.flatMap(e => (e.type === 'item' ? [e.item] : [])) });
          } else walk(el, into);
        }
      };
      walk(this, entries);
    }
    const signature = JSON.stringify(entries, (key, v) => (key === 'start' || key === 'descriptionNode' ? (v as Element | undefined)?.outerHTML : v)) + configError;
    if (signature === this.#signature) return;
    this.#signature = signature;
    this.#entries = entries;
    this.#configError = configError;
    const flat: Option[] = [];
    for (const entry of entries) { if (entry.type === 'item') flat.push(entry.item); else if (entry.type === 'group') flat.push(...entry.items); }
    this.#options = flat;
  }

  // ---- form and a11y ----------------------------------------------------------------------------------

  #sync() {
    const input = this.input;
    if (!input) return;
    const error = this.#errorText() || this.#customError || this.#configError;
    const missing = this.required && this.#values.length === 0;
    const off = this.controlDisabled || this.readOnly;
    const old = this.#internals.validity.valid;
    const oldMessage = this.#internals.validationMessage;
    let data: FormData | null = null;
    if (!this.controlDisabled && this.name && this.#values.length) {
      data = new FormData();
      for (const v of this.#values) data.append(this.name, v);
    }
    this.#internals.setFormValue(data, this.value);
    this.#internals.setValidity(off ? {} : { valueMissing: missing, customError: !!error }, off ? '' : error || (missing ? REQUIRED_MESSAGE : ''), input);
    this.#a11y();
    if (this.#showValidity && (old !== this.#internals.validity.valid || oldMessage !== this.#internals.validationMessage)) this.requestUpdate();
  }
  #ids(ids: string) {
    const root = this.getRootNode();
    return root instanceof Document || root instanceof ShadowRoot ? (ids ?? '').trim().split(/\s+/).map(id => root.getElementById(id)).filter((el): el is HTMLElement => !!el) : [];
  }
  #localLabelText() { return this.label?.trim() || this.#slotText('label'); }
  #a11y() {
    const input = this.input;
    if (!input) return;
    const local = this.renderRoot.querySelector<HTMLElement>('.label');
    const explicit = this.#ids(this.labelledBy);
    const hasLocal = !!this.label?.trim() || this.#hasSlot('label');
    const names: Element[] = explicit.length ? explicit : hasLocal ? (local ? [local] : []) : this.ariaLabel?.trim() ? [] : [...this.#internals.labels].filter((el): el is Element => el instanceof Element);
    input.ariaLabelledByElements = names.length ? names : null;
    // Keep a text name too: some engines expose cross-root element references without the light DOM label.
    const name = names.map(el => (el === local ? this.#localLabelText() : accessibleLabelText(el))).join(' ').trim() || this.ariaLabel?.trim() || '';
    if (name) input.setAttribute('aria-label', name);
    else input.removeAttribute('aria-label');
    const messages = ['description', 'error'].map(id => this.renderRoot.querySelector<HTMLElement>('#' + id)).filter((el): el is HTMLElement => !!el && !el.hidden);
    input.ariaDescribedByElements = [...messages, ...this.#ids(this.describedBy)];
    input.toggleAttribute('aria-required', this.required);
    this.#labelObserver ??= new MutationObserver(() => this.#a11y());
    this.#labelObserver.disconnect();
    if (this.isConnected)
      for (const label of names) {
        if (label === local) continue;
        this.#labelObserver.observe(label, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'aria-hidden', 'aria-label'] });
        if (label.parentNode) this.#labelObserver.observe(label.parentNode, { childList: true });
      }
  }

  // ---- ui-sdk events ----------------------------------------------------------------------------------

  #onValueChange = (event: Event) => {
    const { value, reason } = (event as CustomEvent<UiDetail<unknown>>).detail;
    if (QUIET.has(reason)) return;
    if (this.controlDisabled || this.readOnly) { event.preventDefault(); return; }
    const next = Array.isArray(value) ? value.map(String) : value == null || value === '' ? [] : [String(value)];
    if (same(next, this.#values)) return;
    this.values = next;
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  };
  #onOpenChange = (event: Event) => {
    const { value: next } = (event as CustomEvent<UiDetail<boolean>>).detail;
    if (next && (this.controlDisabled || this.readOnly)) { event.preventDefault(); return; }
    this.open = next;
  };
  #onQueryChange = (event: Event) => {
    const { value, reason } = (event as CustomEvent<UiDetail<string>>).detail;
    if (reason !== 'input-change' && reason !== 'clear-press') return;
    this.dispatchEvent(new CustomEvent('sp-search', { bubbles: true, composed: true, detail: { query: String(value ?? '') } }));
  };
  #onLabelPress = () => { if (!this.controlDisabled) this.input?.focus(); };
  #onSlotChange = () => { this.#readModel(); this.requestUpdate(); };

  // ---- render ------------------------------------------------------------------------------------------

  #renderOption(o: Option): TemplateResult {
    const startSlot = 'start-' + o.value;
    const descriptionSlot = 'description-' + o.value;
    const hasStart = !!o.start || this.#hasSlot(startSlot);
    const description = o.descriptionNode ?? (o.description && !this.#hasSlot(descriptionSlot) ? o.description : this.#hasSlot(descriptionSlot) ? html`<slot name=${descriptionSlot}></slot>` : '');
    return html`<ui-combobox-item class="item" part="item" value=${o.value} label=${o.label} keywords=${o.keywords.join(',') || nothing} aria-label=${o.label} aria-description=${o.description || nothing} ?disabled=${o.disabled}>
      <span class="item-start" part="item-start" aria-hidden="true" ?hidden=${!hasStart}>${o.start ?? (hasStart ? html`<slot name=${startSlot}></slot>` : nothing)}</span>
      <span class="item-content" part="item-content"><ui-combobox-item-text class="item-label" part="item-label" .textContent=${o.label}></ui-combobox-item-text><span class="item-description" part="item-description" ?hidden=${!description}>${description || nothing}</span></span>
      <ui-combobox-item-indicator class="check" part="item-indicator" keep-mounted aria-hidden="true"></ui-combobox-item-indicator>
    </ui-combobox-item>`;
  }
  #renderEntry(entry: Entry): TemplateResult {
    switch (entry.type) {
      case 'item': return this.#renderOption(entry.item);
      case 'separator': return html`<ui-combobox-separator class="separator" part="separator"></ui-combobox-separator>`;
      case 'group': return html`<ui-combobox-group class="group" part="group">${entry.label ? html`<ui-combobox-group-label class="group-label" part="group-label">${entry.label}</ui-combobox-group-label>` : nothing}${repeat(entry.items, o => o.value, o => this.#renderOption(o))}</ui-combobox-group>`;
    }
  }
  #key(entry: Entry, index: number) { return entry.type === 'item' ? 'i:' + entry.item.value : entry.type === 'group' ? 'g:' + index + ':' + entry.label : 's:' + index; }

  override render() {
    const hasLabel = !!this.label?.trim() || this.#hasSlot('label');
    const hasDescription = !!this.description?.trim() || this.#hasSlot('description');
    const message = this.#errorText() || (this.#showValidity ? this.validationMessage : '');
    const hasError = !!message || this.#hasSlot('error');
    const invalid = this.invalid || !!this.#errorText() || (this.#showValidity && !this.validity.valid);
    const off = this.controlDisabled;
    const hasStart = this.#hasSlot('start');
    const input = html`<ui-combobox-input class="input-part"><input class="control" part="input" type="text" autocomplete="off" spellcheck="false" placeholder=${this.multiple && this.#values.length ? '' : (this.placeholder ?? '')} aria-invalid=${invalid ? 'true' : nothing} /></ui-combobox-input>`;
    return html`<ui-combobox class="root" ?multiple=${this.multiple} filter=${this.filter === 'none' ? 'false' : this.filter} status=${this.loading ? 'loading' : 'idle'} auto-highlight=${this.autoHighlight ? 'true' : 'false'} max-selected=${this.multiple && this.maxSelected ? this.maxSelected : nothing} loop="false" modal="false" ?disabled=${off} ?read-only=${this.readOnly}
        @input=${stop} @change=${stop} @valuechange=${this.#onValueChange} @openchange=${this.#onOpenChange} @querychange=${this.#onQueryChange}>
      <div class="label" part="label" ?hidden=${!hasLabel} @click=${this.#onLabelPress}><slot name="label" @slotchange=${this.#onSlotChange}>${this.label}</slot>${this.required ? html`<span aria-hidden="true">*</span>` : nothing}</div>
      <div class="field" part="field" data-size=${this.size} data-appearance=${this.appearance} ?data-multiple=${this.multiple} ?data-disabled=${off} ?data-readonly=${this.readOnly} ?data-invalid=${invalid && !off}>
        <span class="icon start" part="start" aria-hidden="true" ?hidden=${!hasStart}><slot name="start" @slotchange=${this.#onSlotChange}></slot></span>
        ${this.multiple ? html`<ui-combobox-chips class="chips" part="chips">${input}</ui-combobox-chips>` : input}
        ${this.clearable ? html`<ui-combobox-clear class="clear-part"><button class="clear" part="clear" type="button" aria-label="Clear" ?disabled=${off || this.readOnly}><span class="glyph clear-icon" aria-hidden="true"></span></button></ui-combobox-clear>` : nothing}
        <ui-combobox-trigger class="toggle-part"><button class="toggle" part="toggle" type="button" aria-label="Show options" ?disabled=${off}><span class="glyph arrow" aria-hidden="true"></span></button></ui-combobox-trigger>
      </div>
      <div id="description" part="description" class="message" ?hidden=${!hasDescription}><slot name="description" @slotchange=${this.#onSlotChange}>${this.description}</slot></div><div id="error" part="error" class="message error" aria-live="polite" ?hidden=${!hasError}><slot name="error" @slotchange=${this.#onSlotChange}>${message}</slot></div>
      <ui-combobox-content class="popup" part="content" anchor=".field" side=${this.side} align=${this.align} side-offset="4" collision-padding="4">
        ${this.loading ? html`<ui-combobox-status class="status" part="status"><sp-spinner size="sm" label=""></sp-spinner><slot name="loading">Loading</slot></ui-combobox-status>` : nothing}
        <ui-combobox-empty class="empty" part="empty"><slot name="empty">No results</slot></ui-combobox-empty>
        <div class="viewport" part="viewport"><ui-combobox-list class="list" part="list">${repeat(this.#entries, (e, i) => this.#key(e, i), e => this.#renderEntry(e))}</ui-combobox-list></div>
      </ui-combobox-content>
      <template><ui-combobox-chip class="chip" part="chip"><ui-combobox-chip-remove class="chip-remove-part"><button class="chip-remove" part="chip-remove" type="button" tabindex="-1"><span class="glyph remove-icon" aria-hidden="true"></span></button></ui-combobox-chip-remove></ui-combobox-chip></template>
      <slot hidden @slotchange=${this.#onSlotChange}></slot>
    </ui-combobox>`;
  }
}

/** Typing is a query, not a value, and ui-sdk also fires `input` and `change` on its root: those stay inside. `sp-search` reports the text. */
const stop = (event: Event) => event.stopPropagation();

function same(a: unknown, b: unknown) {
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => String(v) === String(b[i]));
  return (a ?? null) === (b ?? null);
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-combobox': SpCombobox;
  }
}
