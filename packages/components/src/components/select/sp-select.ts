import { LitElement, html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { accessibleLabelText, watchLabelAssociations } from '../shared/accessible-label.js';
import { inBrowser } from '../shared/ui-sdk.js';
import { carrierText } from './sp-select-item.js';
import { selectStyles } from './sp-select.styles.js';

if (inBrowser) void import('@ui-sdk/web/select');

export type SelectSize = 'sm' | 'base';
export type SelectAppearance = 'default' | 'outlined' | 'filled';

/** One option. Provide a list through `items`, or as `<sp-select-item>` children. */
export interface SelectItem {
  /** What `value` becomes when the option is chosen. Unique and not empty. */
  value: string;
  /** The text shown in the list and in the trigger, and matched by typeahead. Defaults to `value`. */
  label?: string;
  /** Secondary text under the label. Rich markup goes in a `description-<value>` slot. */
  description?: string;
  /** Skips the option: arrow keys pass it and it cannot be chosen. */
  disabled?: boolean;
}
/** A titled run of options. */
export interface SelectGroup {
  type: 'group';
  label: string;
  items: SelectItem[];
}
export interface SelectSeparator {
  type: 'separator';
}
/** Everything the `items` property accepts, in list order. */
export type SelectEntry = SelectItem | SelectGroup | SelectSeparator;

/** The listbox as ui-sdk Select reads it. */
type ListData = ({ value: string; label: string; disabled?: boolean } | { type: 'group'; label: string; items: { value: string; label: string; disabled?: boolean }[] } | { type: 'separator' })[];

interface Option {
  value: string;
  label: string;
  description: string;
  disabled: boolean;
  /** A decorative icon cloned from an `sp-select-item` carrier. */
  start?: Node;
  /** Rich description cloned from an `sp-select-item` carrier. */
  descriptionNode?: Node;
}
type Entry = { type: 'item'; item: Option } | { type: 'group'; label: string; items: Option[] } | { type: 'separator' } | { type: 'label'; label: string };

/** The ui-sdk Select root, with the parts of its API this component uses. */
type UiSelect = HTMLElement & {
  open: boolean;
  value: unknown;
  api?: { setOpen(open: boolean, options?: { reason?: string; event?: Event }): boolean; isOpen(): boolean };
};
type UiDetail<T = unknown> = { value: T; reason: string; event?: Event };

const CONFIG_MESSAGE = 'Select items need unique, non-empty values.';
const REQUIRED_MESSAGE = 'Choose an option.';
/** Options a Page Up or Page Down moves over. */
const PAGE_SIZE = 10;

/**
 * Single-select combobox on ui-sdk Select. The trigger, value, popup, groups, options and scroll
 * controls all render in this element's shadow root, because ui-sdk parts bind to their owner through
 * DOM ancestry, which does not cross shadow roots. ui-sdk owns pointer, focus, the open and close
 * lifecycle, positioning, typeahead and ARIA. DOM focus stays on the trigger while the active option
 * is explored (`aria-activedescendant`).
 *
 * Provide options with the `items` property (data), or with `sp-select-item`, `sp-select-group`,
 * `sp-select-label` and `sp-select-separator` children. Those children are hidden data carriers: they
 * render nothing, and the select reads their attributes and text (and watches them for changes) to
 * build the list. `items` wins when both are present. A carrier or group that is `hidden` or `inert`
 * leaves the list.
 *
 * Rich option content: an icon goes in a `slot="start"` child of an `sp-select-item` (it is cloned
 * into the option), or in a child of the select with `slot="start-<value>"`. Secondary text is the
 * `description` attribute or a `slot="description"` child (cloned), or a `description-<value>` slot on
 * the select. Option content is decorative and noninteractive: the name and description of an option
 * are plain text.
 *
 * The control is form associated. The ui-sdk Select cannot see a form outside this shadow root, so this
 * host owns the form value, validity, reset and state restore, and keeps the ui-sdk select controlled.
 * Setting `value` from script fires no event. A user choice fires one `input` and one `change`.
 *
 * Name it with `label`, a `label` slot, `aria-label`, `labelled-by` or a `<label for>`.
 *
 * @fires input - The value changed through the user. Bubbles and composes. Read `value`.
 * @fires change - Same moment as `input`. Bubbles and composes.
 * @slot - `sp-select-item`, `sp-select-group`, `sp-select-label` and `sp-select-separator` children.
 * @slot label - Rich visible label, instead of the `label` property.
 * @slot description - Rich helper text, instead of the `description` property.
 * @slot error - Rich error text, instead of the `error` property.
 * @slot start - A decorative icon at the start of the trigger.
 * @slot icon - Replaces the chevron.
 * @slot empty - Shown in the list when there are no options.
 * @slot start-<value> - A decorative icon for the option with this value (for `items`).
 * @slot description-<value> - Rich description for the option with this value (for `items`).
 * @csspart label - The visible label.
 * @csspart field - The field frame.
 * @csspart trigger - The combobox button.
 * @csspart start - The leading icon of the trigger.
 * @csspart value - The selected label or placeholder.
 * @csspart icon - The chevron.
 * @csspart clear - The clear button.
 * @csspart description - The helper text.
 * @csspart error - The error text.
 * @csspart content - The popup.
 * @csspart viewport - The scrolling area.
 * @csspart list - The listbox.
 * @csspart scroll-up - The scroll-up control.
 * @csspart scroll-down - The scroll-down control.
 * @csspart empty - The empty message.
 * @csspart group - A group.
 * @csspart group-label - A group heading.
 * @csspart separator - A separator.
 * @csspart item - An option.
 * @csspart item-start - The icon of an option.
 * @csspart item-content - The text column of an option.
 * @csspart item-label - The label of an option.
 * @csspart item-description - The description of an option.
 * @csspart item-indicator - The check of the selected option.
 */
export class SpSelect extends LitElement {
  static formAssociated = true;
  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true };
  static override styles = selectStyles;

  static override properties = {
    value: { attribute: false, noAccessor: true },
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
    clearable: { type: Boolean },
    ariaLabel: { attribute: 'aria-label' },
    labelledBy: { attribute: 'labelled-by' },
    describedBy: { attribute: 'described-by' },
    align: { reflect: true },
    side: { reflect: true },
  };

  /** The value the select starts with, and the one a form reset returns to. The `value` attribute. */
  declare defaultValue: string;
  /** The options as data. When it has entries it replaces the `sp-select-item` children. */
  declare items: SelectEntry[] | undefined;
  declare name: string;
  declare size: SelectSize;
  declare appearance: SelectAppearance;
  declare label: string;
  declare description: string;
  declare error: string;
  declare placeholder: string;
  declare disabled: boolean;
  declare readOnly: boolean;
  declare required: boolean;
  declare invalid: boolean;
  declare open: boolean;
  declare clearable: boolean;
  declare ariaLabel: string | null;
  declare labelledBy: string;
  declare describedBy: string;
  declare align: 'start' | 'end';
  declare side: 'top' | 'bottom';

  readonly #internals: ElementInternals;
  #value = '';
  #dirty = false;
  #formDisabled = false;
  #customError = '';
  #showValidity = false;
  #configError = '';
  #entries: Entry[] = [];
  #options: Option[] = [];
  #listData: ListData = [];
  #signature = '';
  #highlighted: string | null = null;
  #pendingKey: string | null = null;
  #pendingTimer = 0;
  #applying = false;
  #observer: MutationObserver | undefined;
  #labelObserver: MutationObserver | undefined;
  #stopAssociations: (() => void) | undefined;
  #resize: ResizeObserver | undefined;
  #frame = 0;
  #scrollUp = false;
  #scrollDown = false;
  #controls = false;
  #autoSignature = '';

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
    this.placeholder = 'Choose an option';
    this.disabled = false;
    this.readOnly = false;
    this.required = false;
    this.invalid = false;
    this.open = false;
    this.clearable = false;
    this.ariaLabel = null;
    this.labelledBy = '';
    this.describedBy = '';
    this.align = 'start';
    this.side = 'bottom';
    this.addEventListener('invalid', () => { this.#showValidity = true; this.requestUpdate(); });
    // An external `<label for>` clicks the host: move focus to the trigger without opening the list.
    this.addEventListener('click', event => {
      if (event.composedPath()[0] === this) setTimeout(() => { if (!event.defaultPrevented && !this.controlDisabled) this.trigger?.focus(); }, 0);
    });
  }

  /** The combobox button, for integration that needs the native element. */
  get trigger() { return this.renderRoot?.querySelector<HTMLButtonElement>('.control') ?? null; }
  get #select() { return this.renderRoot?.querySelector<UiSelect>('.root') ?? null; }
  get #popup() { return this.renderRoot?.querySelector<HTMLElement>('.popup') ?? null; }
  get #viewport() { return this.renderRoot?.querySelector<HTMLElement>('.viewport') ?? null; }
  get controlDisabled() { return this.disabled || this.#formDisabled; }

  /** The selected value, or an empty string. */
  get value() { return this.#value; }
  set value(value: string) {
    const old = this.#value;
    this.#dirty = true;
    this.#value = String(value ?? '');
    this.requestUpdate('value', old);
    if (this.hasUpdated) this.#sync();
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
    this.#value = String(this.defaultValue ?? '');
    this.#showValidity = false;
    this.open = false;
    this.requestUpdate();
    this.#sync();
  }
  formStateRestoreCallback(state: string | File | FormData | null) { if (typeof state === 'string') this.value = state; }

  override click() { if (!this.controlDisabled && !this.readOnly) this.trigger?.click(); }
  show() { if (!this.controlDisabled && !this.readOnly) { this.open = true; this.trigger?.focus(); } }
  hide() { this.open = false; }

  override connectedCallback() {
    super.connectedCallback();
    this.#readModel();
    this.#observer ??= new MutationObserver(() => { this.#readModel(); this.requestUpdate(); });
    this.#observer.observe(this, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['value', 'label', 'description', 'disabled', 'hidden', 'inert', 'slot'] });
    this.#stopAssociations = watchLabelAssociations(this, () => this.#a11y());
    window.addEventListener('resize', this.#measure);
    if (this.hasUpdated) this.#observeSizes();
  }
  override disconnectedCallback() {
    this.#observer?.disconnect();
    this.#labelObserver?.disconnect();
    this.#resize?.disconnect();
    this.#resize = undefined;
    this.#stopAssociations?.();
    this.#stopAssociations = undefined;
    window.removeEventListener('resize', this.#measure);
    cancelAnimationFrame(this.#frame);
    this.open = false;
    const select = this.#select;
    if (select?.api?.isOpen()) this.#apply(() => select.api!.setOpen(false, { reason: 'imperative' }));
    super.disconnectedCallback();
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('defaultValue') && !this.#dirty) this.#value = String(this.defaultValue ?? '');
    if (changed.has('items')) this.#readModel();
    if (this.controlDisabled || this.readOnly) this.open = false;
  }
  protected override firstUpdated() {
    // Typeahead on a closed trigger opens the list, like the APG select-only combobox. ui-sdk would pick
    // the match without opening, so open first and replay the key into the open list.
    this.renderRoot.querySelector('.field')?.addEventListener('keydown', this.#onKeyCapture as EventListener, true);
    // A mouse press opens the list on the click that follows it, as a touch does, so a canceled click is honored.
    this.renderRoot.querySelector('.field')?.addEventListener('pointerdown', this.#onPointerCapture as EventListener, true);
    this.#observeSizes();
  }
  /** Re-measures the scroll controls when the list or the popup changes size. */
  #observeSizes() {
    this.#resize ??= new ResizeObserver(this.#measure);
    this.#resize.disconnect();
    const list = this.renderRoot?.querySelector('.list');
    if (list) this.#resize.observe(list);
    const popup = this.#popup;
    if (popup) this.#resize.observe(popup);
  }
  protected override updated(changed: PropertyValues<this>) {
    this.#sync();
    const select = this.#select;
    if (select && changed.has('open') && select.open !== this.open) this.#apply(() => { select.open = this.open; });
    if (changed.has('open') || changed.has('items')) this.#measure();
    if (!this.open) this.#autoSignature = '';
    // Options that arrive while the list is open, with nothing highlighted yet, start at the first one.
    else if (this.#highlighted === null && this.#pendingKey === null && this.#autoSignature !== this.#signature && this.#options.some(o => !o.disabled)) {
      this.#autoSignature = this.#signature;
      requestAnimationFrame(() => { if (this.open && this.#highlighted === null && this.#pendingKey === null) this.#replay('ArrowDown'); });
    }
  }
  protected override async getUpdateComplete() {
    let done = await super.getUpdateComplete();
    while (this.isUpdatePending) done = await super.getUpdateComplete();
    if (inBrowser) {
      await customElements.whenDefined('ui-select');
      done = await super.getUpdateComplete();
    }
    return done;
  }

  // ---- model ----------------------------------------------------------------------------------------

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
      const option = (item: SelectItem): Option => ({ value: String(item.value ?? ''), label: item.label?.trim() || String(item.value ?? ''), description: item.description?.trim() || this.#slotText('description-' + item.value), disabled: !!item.disabled });
      for (const entry of this.items) {
        if ('type' in entry && entry.type === 'separator') entries.push({ type: 'separator' });
        else if ('type' in entry && entry.type === 'group') entries.push({ type: 'group', label: entry.label ?? '', items: (entry.items ?? []).map(option).filter(accept) });
        else { const o = option(entry as SelectItem); if (accept(o)) entries.push({ type: 'item', item: o }); }
      }
    } else {
      const optionOf = (el: Element): Option => {
        const start = el.querySelector(':scope > [slot="start"]')?.cloneNode(true) as Element | undefined;
        start?.removeAttribute('slot');
        const description = el.querySelector(':scope > [slot="description"]')?.cloneNode(true) as Element | undefined;
        description?.removeAttribute('slot');
        const value = el.getAttribute('value') ?? '';
        return { value, label: carrierText(el) || value, description: el.getAttribute('description')?.trim() || (description ? accessibleLabelText(description) : ''), disabled: el.hasAttribute('disabled'), start, descriptionNode: description };
      };
      const walk = (parent: Element, into: Entry[]) => {
        for (const el of parent.children) {
          if (el.hasAttribute('hidden') || el.hasAttribute('inert') || el.hasAttribute('slot') || el.localName === 'sp-select') continue;
          if (el.localName === 'sp-select-item') { const o = optionOf(el); if (accept(o)) into.push({ type: 'item', item: o }); }
          else if (el.localName === 'sp-select-separator') into.push({ type: 'separator' });
          else if (el.localName === 'sp-select-label') into.push({ type: 'label', label: carrierText(el, false) });
          else if (el.localName === 'sp-select-group') {
            const inner: Entry[] = [];
            walk(el, inner);
            const named = inner.find(e => e.type === 'label') as { label: string } | undefined;
            into.push({ type: 'group', label: named?.label || el.getAttribute('label')?.trim() || '', items: inner.flatMap(e => (e.type === 'item' ? [e.item] : [])) });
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
    const data = (o: Option) => ({ value: o.value, label: o.label, ...(o.disabled ? { disabled: true } : {}) });
    this.#listData = entries.flatMap<ListData[number]>(entry => entry.type === 'item' ? [data(entry.item)] : entry.type === 'group' ? [{ type: 'group', label: entry.label, items: entry.items.map(data) }] : entry.type === 'separator' ? [{ type: 'separator' }] : []);
  }

  get #selected() { return this.#options.find(o => o.value === this.#value && !o.disabled); }

  // ---- form and a11y ----------------------------------------------------------------------------------

  #sync() {
    const trigger = this.trigger;
    if (!trigger) return;
    const selected = this.#selected;
    const error = this.#errorText() || this.#customError || this.#configError;
    const missing = this.required && !selected;
    const off = this.controlDisabled || this.readOnly;
    const old = this.#internals.validity.valid;
    const oldMessage = this.#internals.validationMessage;
    this.#internals.setFormValue(!this.controlDisabled && selected && this.name ? this.#value : null, this.#value);
    this.#internals.setValidity(off ? {} : { valueMissing: missing, customError: !!error }, off ? '' : error || (missing ? REQUIRED_MESSAGE : ''), trigger);
    this.#a11y();
    if (this.#showValidity && (old !== this.#internals.validity.valid || oldMessage !== this.#internals.validationMessage)) this.requestUpdate();
  }
  #ids(ids: string) {
    const root = this.getRootNode();
    return root instanceof Document || root instanceof ShadowRoot ? (ids ?? '').trim().split(/\s+/).map(id => root.getElementById(id)).filter((el): el is HTMLElement => !!el) : [];
  }
  #localLabelText() {
    return this.label?.trim() || this.#slotText('label');
  }
  #a11y() {
    const trigger = this.trigger;
    if (!trigger) return;
    const local = this.renderRoot.querySelector<HTMLElement>('.label');
    const explicit = this.#ids(this.labelledBy);
    const hasLocal = !!this.label?.trim() || this.#hasSlot('label');
    const names: Element[] = explicit.length ? explicit : hasLocal ? (local ? [local] : []) : this.ariaLabel?.trim() ? [] : [...this.#internals.labels].filter((el): el is Element => el instanceof Element);
    trigger.ariaLabelledByElements = names.length ? names : null;
    // Keep a text name too: ui-sdk manages `aria-labelledby` on the trigger, and some engines
    // expose cross-root element references without the associated light DOM label.
    const name = names.map(el => (el === local ? this.#localLabelText() : accessibleLabelText(el))).join(' ').trim() || this.ariaLabel?.trim() || '';
    if (name) trigger.setAttribute('aria-label', name);
    else trigger.removeAttribute('aria-label');
    const messages = ['description', 'error'].map(id => this.renderRoot.querySelector<HTMLElement>('#' + id)).filter((el): el is HTMLElement => !!el && !el.hidden);
    trigger.ariaDescribedByElements = [...messages, ...this.#ids(this.describedBy)];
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

  /** Runs a change on the ui-sdk select that this component itself asked for, so its events pass through. */
  #apply(change: () => void) {
    const was = this.#applying;
    this.#applying = true;
    try { change(); } finally { this.#applying = was; }
  }
  /** A press that comes from a pointer click can still be canceled by `preventDefault()` on that click. */
  #deferred(event: Event | undefined, run: () => void) {
    if (event?.type === 'click' && (event as MouseEvent).detail > 0) setTimeout(() => { if (!event.defaultPrevented) run(); }, 0);
    else run();
  }

  #onValueChange = (event: Event) => {
    const { value, reason, event: source } = (event as CustomEvent<UiDetail<string | null>>).detail;
    event.preventDefault();
    if (this.controlDisabled || this.readOnly || reason === 'reset' || reason === 'restore' || reason === 'imperative') return;
    const next = value == null ? '' : String(value);
    this.#deferred(source, () => { this.#commit(next); this.#setOpen(false); });
  };
  #onOpenChange = (event: Event) => {
    const { value: next, reason, event: source } = (event as CustomEvent<UiDetail<boolean>>).detail;
    if (this.#applying) { this.open = next; return; }
    if (next && (this.controlDisabled || this.readOnly)) { event.preventDefault(); return; }
    // A click that opens or closes the list is re-applied after the click finished, without the click as
    // the source: ui-sdk would move real focus into the list for a keyboard or assistive technology click,
    // and a canceled click must not open or close anything.
    if ((reason === 'trigger-press' || reason === 'item-press') && source?.type === 'click') {
      event.preventDefault();
      this.#deferred(source, () => this.#setOpen(next));
      return;
    }
    // Leaving the list without Escape keeps the explored option, as the trigger always has.
    if (!next && (reason === 'outside-press' || reason === 'focus-out') && this.#highlighted !== null && !this.#fromClear(source)) {
      const item = this.#options.find(o => o.value === this.#highlighted && !o.disabled);
      if (item) this.#commit(item.value);
    }
    if (next !== this.open) this.#highlighted = null;
    this.open = next;
  };
  #onHighlight = (event: Event) => {
    this.#highlighted = (event as CustomEvent<UiDetail<string | null>>).detail.value ?? null;
    // The first highlight of a list opened by typing: replay the typed key so it moves the highlight.
    if (this.#pendingKey !== null) { const key = this.#pendingKey; this.#pendingKey = null; queueMicrotask(() => this.#replay(key)); }
  };
  /** Sends a key to the ui-sdk trigger as if it had been pressed there. */
  #replay(key: string) {
    this.trigger?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, composed: true, cancelable: true }));
  }
  #fromClear(event?: Event) { return !!event && event.composedPath().includes(this.renderRoot.querySelector('.clear') as EventTarget); }
  #setOpen(next: boolean) {
    this.open = next;
    const select = this.#select;
    if (select) this.#apply(() => select.api?.setOpen(next, { reason: 'trigger-press' }));
  }

  /** A keyboard or pointer change. Programmatic changes are silent. */
  #commit(next: string) {
    if (this.controlDisabled || this.readOnly || next === this.#value) return;
    this.value = next;
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  }

  #onKeyCapture = (event: KeyboardEvent) => {
    const trigger = this.trigger;
    if (event.target !== trigger || this.controlDisabled || this.readOnly || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
    const select = this.#select;
    if (!select?.api) return;
    const page = event.key === 'PageUp' || event.key === 'PageDown';
    if (this.open) {
      // ui-sdk moves to the first or last option on Page Up and Down. A page here is ten options.
      if (!page || event.defaultPrevented) return;
      event.preventDefault();
      event.stopPropagation();
      for (let i = 0; i < PAGE_SIZE; i++) this.#replay(event.key === 'PageUp' ? 'ArrowUp' : 'ArrowDown');
      return;
    }
    // On a closed trigger these keys open the list, like the APG select-only combobox. Typeahead then
    // finds its match in the open list: ui-sdk alone would choose the match without opening.
    const typed = event.key.length === 1 && event.key !== ' ';
    if (!typed && !page) return;
    event.preventDefault();
    event.stopPropagation();
    this.#highlighted = null;
    if (typed) {
      this.#pendingKey = event.key;
      clearTimeout(this.#pendingTimer);
      this.#pendingTimer = window.setTimeout(() => { this.#pendingKey = null; }, 250);
    }
    this.#setOpen(true);
  };
  #onPointerCapture = (event: PointerEvent) => {
    if (event.button === 0 && event.pointerType !== 'touch' && this.trigger && event.composedPath().includes(this.trigger)) event.stopPropagation();
  };
  #onClear = (event: Event) => {
    setTimeout(() => {
      if (event.defaultPrevented || this.controlDisabled || this.readOnly) return;
      this.#setOpen(false);
      this.#commit('');
      this.trigger?.focus();
    }, 0);
  };
  #onLabelPress = () => { if (!this.controlDisabled) this.trigger?.focus(); };

  // ---- scroll controls ---------------------------------------------------------------------------------

  /** Whether the list needs scroll controls, from its natural height against the room the popup has. */
  #measure = () => {
    cancelAnimationFrame(this.#frame);
    this.#frame = requestAnimationFrame(() => {
      const popup = this.#popup, viewport = this.#viewport;
      if (!popup || !viewport || !this.open) return;
      const css = getComputedStyle(popup);
      const room = parseFloat(css.getPropertyValue('--_available'));
      const max = parseFloat(css.getPropertyValue('--sp-select-viewport-max-height'));
      const row = parseFloat(css.getPropertyValue('--sp-select-item-min-height'));
      const chrome = parseFloat(css.paddingTop) + parseFloat(css.paddingBottom) + parseFloat(css.borderTopWidth) + parseFloat(css.borderBottomWidth);
      const limit = Math.min(Number.isFinite(max) ? max : Infinity, Number.isFinite(room) ? room - chrome : Infinity);
      const natural = viewport.scrollHeight;
      const controls = natural > limit + 1 && (!Number.isFinite(room) || !Number.isFinite(row) || room >= chrome + row * 3);
      const up = viewport.scrollTop > 1, down = viewport.scrollTop + viewport.clientHeight < viewport.scrollHeight - 1;
      if (controls !== this.#controls || up !== this.#scrollUp || down !== this.#scrollDown) {
        this.#controls = controls; this.#scrollUp = up; this.#scrollDown = down;
        this.requestUpdate();
      }
    });
  };
  #scrollBy(direction: 1 | -1) { const viewport = this.#viewport; viewport?.scrollBy({ top: (direction * viewport.clientHeight) / 2 }); }

  // ---- render ------------------------------------------------------------------------------------------

  #renderOption(o: Option): TemplateResult {
    const startSlot = 'start-' + o.value;
    const descriptionSlot = 'description-' + o.value;
    const hasStart = !!o.start || this.#hasSlot(startSlot);
    const description = o.descriptionNode ?? (o.description && !this.#hasSlot(descriptionSlot) ? o.description : this.#hasSlot(descriptionSlot) ? html`<slot name=${descriptionSlot}></slot>` : '');
    return html`<ui-select-item class="item" part="item" value=${o.value} label=${o.label} aria-label=${o.label} aria-description=${o.description || nothing} ?disabled=${o.disabled}>
      <span class="item-start" part="item-start" aria-hidden="true" ?hidden=${!hasStart}>${o.start ?? (hasStart ? html`<slot name=${startSlot}></slot>` : nothing)}</span>
      <span class="item-content" part="item-content"><span class="item-label" part="item-label">${o.label}</span><span class="item-description" part="item-description" ?hidden=${!description}>${description || nothing}</span></span>
      <ui-select-item-indicator class="check" part="item-indicator" keep-mounted aria-hidden="true"></ui-select-item-indicator>
    </ui-select-item>`;
  }
  #renderEntry(entry: Entry): TemplateResult | typeof nothing {
    switch (entry.type) {
      case 'item': return this.#renderOption(entry.item);
      // Not ui-select-separator: ui-sdk makes that `role="none"` and `aria-hidden`, which drops the separator from the tree.
      case 'separator': return html`<div class="separator" part="separator" role="separator"></div>`;
      case 'label': return html`<div class="group-label" part="group-label" role="presentation">${entry.label}</div>`;
      case 'group': return html`<ui-select-group class="group" part="group">${entry.label ? html`<ui-select-group-label class="group-label" part="group-label">${entry.label}</ui-select-group-label>` : nothing}${entry.items.map(o => this.#renderOption(o))}</ui-select-group>`;
    }
  }

  override render() {
    const selected = this.#selected;
    const hasLabel = !!this.label?.trim() || this.#hasSlot('label');
    const hasDescription = !!this.description?.trim() || this.#hasSlot('description');
    const message = this.#errorText() || (this.#showValidity ? this.validationMessage : '');
    const hasError = !!message || this.#hasSlot('error');
    const invalid = this.invalid || !!this.#errorText() || (this.#showValidity && !this.validity.valid);
    const off = this.controlDisabled;
    const hasStart = this.#hasSlot('start');
    return html`<ui-select class="root" .items=${this.#listData} .value=${selected ? selected.value : null} placeholder=${this.placeholder ?? ''} loop="false" modal="false" virtual-focus ?disabled=${off} ?read-only=${this.readOnly} ?required=${this.required}
        @valuechange=${this.#onValueChange} @openchange=${this.#onOpenChange} @highlight=${this.#onHighlight}>
      <div class="label" part="label" ?hidden=${!hasLabel} @click=${this.#onLabelPress}><slot name="label" @slotchange=${this.#onSlotChange}>${this.label}</slot>${this.required ? html`<span aria-hidden="true">*</span>` : nothing}</div>
      <div class="field" part="field" data-size=${this.size} data-appearance=${this.appearance} ?data-disabled=${off} ?data-readonly=${this.readOnly} ?data-invalid=${invalid && !off}>
        <ui-select-trigger class="trigger"><button class="control" part="trigger" type="button" aria-invalid=${invalid ? 'true' : nothing}>
          <span class="icon" part="start" aria-hidden="true" ?hidden=${!hasStart}><slot name="start" @slotchange=${this.#onSlotChange}></slot></span><ui-select-value class="value" part="value"></ui-select-value><span class="icon" part="icon" aria-hidden="true"><slot name="icon"><span class="arrow"></span></slot></span>
        </button></ui-select-trigger>${this.clearable ? html`<button class="clear" part="clear" type="button" aria-label="Clear selection" ?hidden=${!selected} ?disabled=${off || this.readOnly} @click=${this.#onClear}><span class="clear-icon" aria-hidden="true"></span></button>` : nothing}
      </div>
      <div id="description" part="description" class="message" ?hidden=${!hasDescription}><slot name="description" @slotchange=${this.#onSlotChange}>${this.description}</slot></div><div id="error" part="error" class="message error" aria-live="polite" ?hidden=${!hasError}><slot name="error" @slotchange=${this.#onSlotChange}>${message}</slot></div>
      <ui-select-content class="popup" part="content" side=${this.side} align=${this.align} side-offset="4" collision-padding="4" ?data-overflow=${this.#controls}>
        <button class="scroll up" part="scroll-up" type="button" tabindex="-1" aria-label="Scroll options up" ?hidden=${!this.#controls} ?disabled=${!this.#scrollUp} @pointerdown=${(e: Event) => e.preventDefault()} @click=${() => this.#scrollBy(-1)}><span class="arrow"></span></button>
        <div class="viewport" part="viewport" @scroll=${this.#measure}><ui-select-list class="list" part="list">${this.#entries.map(entry => this.#renderEntry(entry))}</ui-select-list></div>
        <div class="empty" part="empty" ?hidden=${this.#options.some(o => !o.disabled)}><slot name="empty">No options available</slot></div>
        <button class="scroll" part="scroll-down" type="button" tabindex="-1" aria-label="Scroll options down" ?hidden=${!this.#controls} ?disabled=${!this.#scrollDown} @pointerdown=${(e: Event) => e.preventDefault()} @click=${() => this.#scrollBy(1)}><span class="arrow"></span></button>
      </ui-select-content>
      <slot hidden @slotchange=${this.#onSlotChange}></slot>
    </ui-select>`;
  }
  #onSlotChange = () => { this.#readModel(); this.requestUpdate(); };
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-select': SpSelect;
  }
}
