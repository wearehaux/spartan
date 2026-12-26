import { LitElement, html, nothing, type PropertyValues } from 'lit';
import { accessibleLabelText, watchLabelAssociations } from '../shared/accessible-label.js';
import { inBrowser } from '../shared/ui-sdk.js';
import { radioGroupStyles } from './sp-radio-group.styles.js';
import type { RadioItemAppearance, RadioItemPlacement, SpRadioGroupItem } from './sp-radio-group-item.js';

if (inBrowser) void import('@ui-sdk/web/radio');

export type RadioGroupOrientation = 'vertical' | 'horizontal';

/** One option, from the `items` property or from an `sp-radio-group-item` child. */
export interface RadioGroupItem {
  /** What `value` becomes when the option is checked. Unique and not empty. */
  value: string;
  /** The option's name. Rich markup goes in a `label-<value>` slot of the group. */
  label?: string;
  /** Supporting text. Rich markup goes in a `description-<value>` slot of the group. */
  description?: string;
  /** Skips the option: arrow keys pass it and it cannot be checked. */
  disabled?: boolean;
  /** Local invalid appearance. Group validation stays group-owned. */
  invalid?: boolean;
  /** `plain` or `boxed`. */
  appearance?: RadioItemAppearance;
  /** Side of the radio, in the inherited writing direction. */
  placement?: RadioItemPlacement;
  /** Explicit accessible name. */
  ariaLabel?: string;
  /** Space-separated ids of elements that name the option. */
  labelledBy?: string;
  /** Space-separated ids of elements that describe the option. */
  describedBy?: string;
}

/** The ui-sdk radio group that owns pointer, arrow-key, roving focus and ARIA state. */
type RadioGroupElement = HTMLElement & {
  value: string | null;
  api?: { focus(): void };
};
type ValueChange = CustomEvent<{ value: string | null; reason: string; event?: Event }>;

/** One resolved option: its data, plus whether the group can use it. */
interface Option {
  value: string;
  label: string;
  description: string;
  disabled: boolean;
  invalid: boolean;
  appearance: RadioItemAppearance;
  placement: RadioItemPlacement;
  ariaLabel: string;
  labelledBy: string;
  describedBy: string;
  /** In an inert subtree: drawn, but not focusable or selectable. */
  inert: boolean;
  /** Has a unique, nonempty value. Others are configuration errors and are drawn disabled. */
  valid: boolean;
  /** The value the ui-sdk radio gets: the option's own value, or a placeholder for an invalid one. */
  key: string;
  /** Position among the displayed options. */
  index: number;
  /** The carrier element, when the option came from an `sp-radio-group-item`. */
  source?: SpRadioGroupItem;
}

const REQUIRED_MESSAGE = 'Choose an option.';
const CONFIG_MESSAGE = 'Each radio item needs a unique nonempty value.';
const normalize = (text: string | null | undefined) => (text ?? '').replace(/\s+/g, ' ').trim();

/**
 * Single selection with the radio group pattern: one Tab stop on the checked option (or the first enabled
 * one), arrow keys on both axes move and check (skipping disabled options, wrapping at the ends), Home and
 * End check the first and last option, and Space checks the focused option.
 *
 * The whole ui-sdk tree (`ui-radio-group` and one `ui-radio` per option, with labels and descriptions)
 * renders in this shadow root, because ui-sdk parts bind to their owner through DOM ancestry, which does not
 * cross shadow roots. Give the options with the `items` property or with `sp-radio-group-item` children
 * (plain data, nothing rendered; wrapper elements between them are fine). Rich markup for an option goes in
 * direct children of the group with `slot="label-<value>"` and `slot="description-<value>"`. Text inside an
 * `sp-radio-group-item` is read as plain text.
 *
 * The group is form associated. The ui-sdk group cannot see a form outside the shadow root, so this host owns
 * the form value, validity, reset and state restore, and keeps the ui-sdk group controlled. Setting `value`
 * from script fires no event, as for a native input.
 *
 * Name it with `label` (visible), a `label` slot, `aria-label`, `labelled-by` or a `<label for>`.
 *
 * @fires input - The checked option changed through the user. Bubbles and composes. Read `value`.
 * @fires change - Same moment as `input`. Bubbles and composes.
 * @slot - `sp-radio-group-item` children, or wrappers around them. They render nothing.
 * @slot label - Rich visible label, instead of the `label` property.
 * @slot description - Rich helper text, instead of the `description` property.
 * @slot error - Rich error text, instead of the `error` property.
 * @slot label-<value> - Rich name of the option with that value.
 * @slot description-<value> - Rich detail of the option with that value.
 * @csspart label - The visible group label.
 * @csspart items - The radio group.
 * @csspart description - The group helper text.
 * @csspart error - The group error text.
 * @csspart row - One option's row.
 * @csspart target - The 44px interaction target of an option.
 * @csspart input - The ui-radio of an option.
 * @csspart control - The drawn circle of an option.
 * @csspart indicator - The dot of a checked option.
 * @csspart content - The text block of an option.
 * @csspart item-label - The name of an option.
 * @csspart item-description - The detail of an option.
 */
export class SpRadioGroup extends LitElement {
  static formAssociated = true;
  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true };
  static override styles = radioGroupStyles;

  static override properties = {
    value: { attribute: false, noAccessor: true },
    defaultValue: { attribute: 'value' },
    items: { attribute: false },
    name: { reflect: true },
    disabled: { type: Boolean, reflect: true },
    readonly: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    invalid: { type: Boolean, reflect: true },
    label: {},
    description: {},
    error: {},
    orientation: { reflect: true },
    ariaLabel: { attribute: 'aria-label' },
    labelledBy: { attribute: 'labelled-by' },
    describedBy: { attribute: 'described-by' },
  };

  /** The value the group starts with, and the one a form reset returns to. The `value` attribute. */
  declare defaultValue: string;
  /** The options as data. When it has entries it replaces `sp-radio-group-item` children. */
  declare items: RadioGroupItem[];
  /** The name the checked value submits under. Nothing is submitted without a name. */
  declare name: string;
  /** Disables every option and submits nothing. */
  declare disabled: boolean;
  /** Keeps the options focusable and the value submitted, but stops changes. */
  declare readonly: boolean;
  /** Blocks form submission until an option is checked. */
  declare required: boolean;
  /** Shows the error treatment without an error message. */
  declare invalid: boolean;
  /** Visible group label. */
  declare label: string;
  /** Helper text below the group. */
  declare description: string;
  /** Error text below the group. It also marks the group invalid and blocks submission. */
  declare error: string;
  declare orientation: RadioGroupOrientation;
  declare ariaLabel: string | null;
  /** Space-separated ids of elements that name the group. */
  declare labelledBy: string;
  /** Space-separated ids of elements that describe the group. */
  declare describedBy: string;

  readonly #internals: ElementInternals;
  #value = '';
  #dirty = false;
  #fieldset = false;
  #customError = '';
  #showValidity = false;
  #rendered: Option[] = [];
  #observer: MutationObserver | undefined;
  #labelsObserver: MutationObserver | undefined;
  #stopAssociations: (() => void) | undefined;

  constructor() {
    super();
    this.#internals = this.attachInternals();
    this.defaultValue = '';
    this.items = [];
    this.name = '';
    this.disabled = false;
    this.readonly = false;
    this.required = false;
    this.invalid = false;
    this.label = '';
    this.description = '';
    this.error = '';
    this.orientation = 'vertical';
    this.ariaLabel = null;
    this.labelledBy = '';
    this.describedBy = '';
    this.addEventListener('invalid', () => {
      this.#showValidity = true;
      this.requestUpdate();
    });
    // A light-DOM <label for> activates the form-associated host: send focus to the checked option.
    this.addEventListener('click', event => {
      if (event.composedPath()[0] === this)
        setTimeout(() => {
          if (!event.defaultPrevented && this.isConnected) this.focus();
        }, 0);
    });
  }

  /** The checked option's value, or an empty string when nothing is checked. */
  get value() {
    return this.#value;
  }
  set value(value: string) {
    const old = this.#value;
    this.#value = String(value ?? '');
    this.#dirty = true;
    this.#sync();
    this.requestUpdate('value', old);
  }
  get form() {
    return this.#internals.form;
  }
  get validity() {
    return this.#internals.validity;
  }
  get validationMessage() {
    return this.#internals.validationMessage;
  }
  get willValidate() {
    return this.#internals.willValidate;
  }
  checkValidity() {
    this.#sync();
    return this.#internals.checkValidity();
  }
  reportValidity() {
    this.#sync();
    return this.#internals.reportValidity();
  }
  setCustomValidity(message: string) {
    this.#customError = String(message ?? '');
    this.#sync();
    this.requestUpdate();
  }

  /** The `sp-radio-group-item` carriers this group owns. Nested groups own their own. */
  get itemElements(): SpRadioGroupItem[] {
    return [...this.querySelectorAll<SpRadioGroupItem>('sp-radio-group-item')].filter(item => item.closest('sp-radio-group') === this);
  }

  /** Moves focus to the checked option, or to the first enabled one. */
  override focus(options?: FocusOptions) {
    if (this.#disabled) return;
    const control = this.#control;
    if (control?.api) control.api.focus();
    else super.focus(options);
  }

  /** Whether the option that came from this carrier is the checked one. */
  isChecked(item: SpRadioGroupItem) {
    return this.#resolve().valid.some(o => o.source === item && o.value === this.#value);
  }
  /** The ui-sdk radio drawn for this carrier, or null before the group has rendered it. */
  controlFor(item: SpRadioGroupItem): HTMLElement | null {
    const index = this.#rendered.findIndex(o => o.source === item);
    return index < 0 ? null : (this.renderRoot?.querySelectorAll<HTMLElement>('ui-radio')[index] ?? null);
  }
  /** Checks the option as a press would. Disabled, read-only, unavailable or not yet drawn options ignore it. */
  activate(item: SpRadioGroupItem) {
    if (this.#disabled || this.readonly) return;
    const option = this.#resolve().visible.find(o => o.source === item);
    if (!option || !option.valid || option.disabled || option.inert) return;
    this.controlFor(item)?.click();
  }

  formDisabledCallback(disabled: boolean) {
    this.#fieldset = disabled;
    queueMicrotask(() => this.requestUpdate());
  }
  formResetCallback() {
    this.#dirty = false;
    this.#value = String(this.defaultValue ?? '');
    this.#showValidity = false;
    this.#sync();
    this.requestUpdate();
  }
  formStateRestoreCallback(state: string | File | FormData | null) {
    if (typeof state === 'string') this.value = state;
  }

  override connectedCallback() {
    super.connectedCallback();
    this.#observer ??= new MutationObserver(() => this.requestUpdate());
    this.#observer.observe(this, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['value', 'label', 'description', 'disabled', 'invalid', 'appearance', 'placement', 'hidden', 'inert', 'style', 'class', 'slot', 'aria-label', 'labelled-by', 'described-by'],
    });
    this.#stopAssociations = watchLabelAssociations(this, this.#syncA11y);
  }
  override disconnectedCallback() {
    this.#observer?.disconnect();
    this.#labelsObserver?.disconnect();
    this.#stopAssociations?.();
    this.#stopAssociations = undefined;
    super.disconnectedCallback();
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('defaultValue') && !this.#dirty) this.#value = String(this.defaultValue ?? '');
  }
  protected override updated() {
    this.#sync();
  }
  protected override async getUpdateComplete(): Promise<boolean> {
    let done = await super.getUpdateComplete();
    while (this.isUpdatePending) done = await super.getUpdateComplete();
    return done;
  }

  get #control() {
    return this.renderRoot?.querySelector<RadioGroupElement>('.items') ?? null;
  }
  get #disabled() {
    return this.disabled || this.#fieldset;
  }
  #hasSlot(name: string) {
    return [...this.children].some(child => child.getAttribute('slot') === name);
  }
  #errorText() {
    return this.error?.trim() || [...this.children].filter(child => child.getAttribute('slot') === 'error').map(child => child.textContent).join(' ').trim();
  }
  #ids(ids: string, root: Node = this.getRootNode()): HTMLElement[] {
    if (!(root instanceof Document || root instanceof ShadowRoot)) return [];
    return (ids ?? '').trim().split(/\s+/).map(id => root.getElementById(id)).filter((el): el is HTMLElement => !!el);
  }
  #localLabelText() {
    const slotted = [...this.children].filter(child => child.getAttribute('slot') === 'label').map(accessibleLabelText).join(' ').trim();
    return slotted || this.label?.trim() || '';
  }

  /** `hidden` when the option is not displayed, `inert` when it is drawn but cannot take focus. */
  #availability(item: Element): 'hidden' | 'inert' | 'ok' {
    const own = item as HTMLElement;
    if (own.hasAttribute('hidden') || own.style?.display === 'none' || own.style?.visibility === 'hidden') return 'hidden';
    let inert = own.hasAttribute('inert');
    for (let node = item.parentElement; node && node !== this; node = node.parentElement) {
      if (node.hasAttribute('hidden') || getComputedStyle(node).display === 'none') return 'hidden';
      if (node.hasAttribute('inert')) inert = true;
    }
    return inert ? 'inert' : 'ok';
  }
  #carrierText(item: Element, slot: 'label' | 'description') {
    const text = (nodes: Node[]) => normalize(nodes.map(node => (node instanceof Element ? accessibleLabelText(node) : node.textContent)).join(' '));
    const children = [...item.childNodes];
    const slotted = text(children.filter(node => node instanceof Element && node.getAttribute('slot') === slot));
    if (slotted || slot === 'description') return slotted;
    return text(children.filter(node => !(node instanceof Element && node.hasAttribute('slot'))));
  }
  /** Every displayed option, and the subset with a unique nonempty value. */
  #resolve() {
    const raw: Option[] = [];
    const base = { disabled: false, invalid: false, appearance: 'plain' as RadioItemAppearance, placement: 'start' as RadioItemPlacement, ariaLabel: '', labelledBy: '', describedBy: '', inert: false, valid: false, key: '', index: 0 };
    if (this.items?.length) {
      for (const item of this.items)
        raw.push({ ...base, value: item.value ?? '', label: item.label ?? '', description: item.description ?? '', disabled: !!item.disabled, invalid: !!item.invalid, appearance: item.appearance === 'boxed' ? 'boxed' : 'plain', placement: item.placement === 'end' ? 'end' : 'start', ariaLabel: item.ariaLabel?.trim() ?? '', labelledBy: item.labelledBy ?? '', describedBy: item.describedBy ?? '' });
    } else {
      for (const carrier of this.itemElements) {
        const availability = this.#availability(carrier);
        if (availability === 'hidden') continue;
        raw.push({
          ...base,
          value: carrier.getAttribute('value') ?? '',
          label: this.#carrierText(carrier, 'label') || (carrier.getAttribute('label') ?? '').trim(),
          description: this.#carrierText(carrier, 'description') || (carrier.getAttribute('description') ?? '').trim(),
          disabled: carrier.hasAttribute('disabled'),
          invalid: carrier.hasAttribute('invalid'),
          appearance: carrier.getAttribute('appearance') === 'boxed' ? 'boxed' : 'plain',
          placement: carrier.getAttribute('placement') === 'end' ? 'end' : 'start',
          ariaLabel: carrier.getAttribute('aria-label')?.trim() ?? '',
          labelledBy: carrier.getAttribute('labelled-by') ?? '',
          describedBy: carrier.getAttribute('described-by') ?? '',
          inert: availability === 'inert',
          source: carrier,
        });
      }
    }
    const seen = new Set<string>();
    raw.forEach((option, index) => {
      option.valid = !!option.value && !seen.has(option.value);
      if (option.valid) seen.add(option.value);
      option.index = index;
      option.key = option.valid ? option.value : `__invalid-${index}`;
    });
    return { visible: raw, valid: raw.filter(option => option.valid) };
  }

  /**
   * A user change. The ui-sdk group stays controlled: cancel its change, then own the value. A click settles
   * like a native radio's: the value changes at once, but a listener further up the tree (or on the option's
   * `sp-radio-group-item`) can still cancel it, which rolls back silently.
   */
  #onValueChange = (event: Event) => {
    const { value, reason, event: cause } = (event as ValueChange).detail;
    event.preventDefault();
    if (reason === 'imperative' || reason === 'reset' || reason === 'restore') return;
    this.#choose(value ?? '', cause);
  };
  #choose(next: string, cause?: Event) {
    if (this.#disabled || this.readonly || next === this.#value) return;
    const old = this.#value;
    const oldDirty = this.#dirty;
    const source = this.#resolve().valid.find(option => option.value === next)?.source;
    this.#value = next;
    this.#dirty = true;
    this.#sync();
    this.requestUpdate('value', old);
    const announce = () => {
      this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    };
    if (!cause || cause.type !== 'click') {
      announce();
      return;
    }
    // ui-sdk has already handled the click itself, so only a later preventDefault() counts. Settle when the
    // click reaches the window so events fire before click() returns, as natively. The timer covers a click
    // whose propagation was stopped.
    let canceled = false;
    let settled = false;
    const preventDefault = cause.preventDefault;
    cause.preventDefault = () => {
      canceled = true;
      preventDefault.call(cause);
    };
    const settle = () => {
      if (settled) return;
      settled = true;
      window.removeEventListener('click', settle);
      if (!canceled && source) {
        // The option's own element sees the click too, without bubbling to ancestors a second time.
        const mirrored = new MouseEvent('click', { cancelable: true });
        source.dispatchEvent(mirrored);
        canceled = mirrored.defaultPrevented;
      }
      if (!canceled) {
        announce();
        return;
      }
      this.#dirty = oldDirty;
      this.#value = old;
      this.#sync();
      this.requestUpdate('value', next);
    };
    window.addEventListener('click', settle);
    setTimeout(settle, 0);
  }
  // The first focusable area of a shadow root with delegatesFocus is the first radio. A press on the gap
  // between options must not move focus there.
  #onPointerDown = (event: PointerEvent) => {
    if (!(event.target as Element).closest('.row')) event.preventDefault();
  };
  // ui-sdk moves and checks with the arrow keys only. The APG radio pattern also allows Home and End.
  #onKeyDown = (event: KeyboardEvent) => {
    if ((event.key !== 'Home' && event.key !== 'End') || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || this.#disabled) return;
    if (!(event.target as Element).closest('ui-radio')) return;
    const radios = this.renderRoot.querySelectorAll<HTMLElement>('ui-radio');
    const usable = this.#rendered.filter(option => option.valid && !option.disabled && !option.inert);
    const target = event.key === 'Home' ? usable[0] : usable[usable.length - 1];
    if (!target) return;
    event.preventDefault();
    this.#choose(target.value, event);
    radios[target.index]?.focus();
  };
  #onLabelClick = () => this.focus();
  #onSlotChange = () => this.requestUpdate();

  #syncA11y = () => {
    const control = this.#control;
    if (!control) return;
    const local = this.renderRoot.querySelector<HTMLElement>('.label');
    const explicit = this.#ids(this.labelledBy);
    const hasLocal = !!this.label?.trim() || this.#hasSlot('label');
    const labels: Element[] = explicit.length ? explicit : hasLocal ? (local ? [local] : []) : !this.ariaLabel?.trim() ? [...this.#internals.labels].filter((el): el is Element => el instanceof Element) : [];
    control.ariaLabelledByElements = labels.length ? labels : null;
    // Some engines expose cross-root element references but not the light-DOM label text. Keep a text fallback.
    const name = labels.length ? labels.map(label => (label === local ? this.#localLabelText() : accessibleLabelText(label))).join(' ').trim() : this.ariaLabel?.trim();
    if (name) control.setAttribute('aria-label', name);
    else control.removeAttribute('aria-label');
    const watched = new Set<Element>(labels.filter(label => label !== local));
    const messages = ['description', 'error'].map(id => this.renderRoot.querySelector<HTMLElement>(`#${id}`)).filter((el): el is HTMLElement => !!el && !el.hidden);
    const groupMessages = [...messages, ...this.#ids(this.describedBy)];
    control.ariaDescribedByElements = groupMessages;
    // Each radio: its own name and detail, then the group's messages.
    const radios = this.renderRoot.querySelectorAll<HTMLElement>('ui-radio');
    this.#rendered.forEach((option, index) => {
      const radio = radios[index];
      const row = radio?.closest('.row');
      if (!radio || !row) return;
      const own = row.querySelector<HTMLElement>('.item-label')!;
      const detail = row.querySelector<HTMLElement>('.item-description')!;
      const root = option.source?.getRootNode() ?? this.getRootNode();
      const named = this.#ids(option.labelledBy, root);
      if (named.length) {
        radio.removeAttribute('aria-labelledby');
        radio.ariaLabelledByElements = named;
        radio.setAttribute('aria-label', named.map(accessibleLabelText).join(' ').trim());
        for (const el of named) watched.add(el);
      } else if (option.ariaLabel) {
        radio.removeAttribute('aria-labelledby');
        radio.ariaLabelledByElements = null;
        radio.setAttribute('aria-label', option.ariaLabel);
      } else {
        // Same shadow root, so a plain id reference works in every engine and assistive tool.
        radio.removeAttribute('aria-label');
        radio.setAttribute('aria-labelledby', own.id);
      }
      const external = this.#ids(option.describedBy, root);
      for (const el of external) watched.add(el);
      radio.ariaDescribedByElements = [...(detail.hidden ? [] : [detail]), ...external, ...groupMessages];
    });
    this.#labelsObserver ??= new MutationObserver(this.#syncA11y);
    this.#labelsObserver.disconnect();
    if (this.isConnected)
      for (const label of watched) {
        this.#labelsObserver.observe(label, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-label', 'aria-hidden', 'hidden'] });
        if (label.parentNode) this.#labelsObserver.observe(label.parentNode, { childList: true });
      }
  };

  get #invalid() {
    return this.invalid || !!this.#errorText() || (this.#showValidity && !this.validity.valid);
  }

  #sync() {
    const { visible, valid } = this.#resolve();
    const selected = valid.find(option => option.value === this.#value);
    const eligible = !!selected && !selected.disabled && !selected.inert;
    const disabled = this.#disabled;
    const custom = this.#errorText() || this.#customError || (valid.length !== visible.length ? CONFIG_MESSAGE : '');
    const missing = !disabled && this.required && !eligible;
    const old = this.#internals.validity.valid;
    const oldMessage = this.#internals.validationMessage;
    const anchor = this.renderRoot?.querySelector<HTMLElement>('ui-radio:not([disabled])') ?? undefined;
    this.#internals.setFormValue(!disabled && eligible && this.name ? this.#value : null, this.#value);
    if (disabled || (!custom && !missing)) this.#internals.setValidity({});
    else this.#internals.setValidity({ valueMissing: missing, customError: !!custom }, custom || REQUIRED_MESSAGE, anchor);
    this.#syncA11y();
    if (this.#showValidity && (old !== this.#internals.validity.valid || oldMessage !== this.#internals.validationMessage)) this.requestUpdate();
  }

  #renderOption(option: Option) {
    const selected = option.valid && option.value === this.#value;
    const groupDisabled = this.#disabled;
    const unavailable = groupDisabled || option.disabled || !option.valid;
    const invalid = (option.invalid || this.#invalid) && !unavailable;
    const hasDescription = !!option.description || this.#hasSlot(`description-${option.value}`);
    return html`<label class="row" part="row" ?inert=${option.inert} data-value=${option.value} data-appearance=${option.appearance} data-placement=${option.placement} ?data-disabled=${unavailable} ?data-invalid=${invalid} ?data-selected=${selected}>
      <span class="target" part="target"><ui-radio class="control" part="input" value=${option.key} ?disabled=${unavailable || option.inert} aria-invalid=${invalid ? 'true' : nothing}></ui-radio><span class="box" part="control" aria-hidden="true"><span class="dot" part="indicator" ?hidden=${!selected}></span></span></span>
      <span class="copy" part="content"><span class="item-label" id=${`label-${option.index}`} part="item-label"><slot name=${`label-${option.value}`} @slotchange=${this.#onSlotChange}>${option.label}</slot></span><span class="item-description" part="item-description" ?hidden=${!hasDescription}><slot name=${`description-${option.value}`} @slotchange=${this.#onSlotChange}>${option.description}</slot></span></span>
    </label>`;
  }

  override render() {
    this.#rendered = this.#resolve().visible;
    const message = this.#errorText() || (this.#showValidity ? this.validationMessage : '');
    const hasLabel = !!this.label?.trim() || this.#hasSlot('label');
    const hasDescription = !!this.description?.trim() || this.#hasSlot('description');
    const hasError = !!message || this.#hasSlot('error');
    const invalid = this.#invalid && !this.#disabled;
    return html`
      <div class="label" id="label" part="label" ?hidden=${!hasLabel} @click=${this.#onLabelClick}><slot name="label" @slotchange=${this.#onSlotChange}>${this.label}</slot>${this.required ? html`<span aria-hidden="true"> *</span>` : nothing}</div>
      <ui-radio-group class="items" part="items" data-orientation=${this.orientation} .value=${this.#value || null} ?disabled=${this.#disabled} .readOnly=${this.readonly} ?required=${this.required} aria-orientation=${this.orientation === 'horizontal' ? 'horizontal' : 'vertical'} aria-invalid=${invalid ? 'true' : 'false'} @valuechange=${this.#onValueChange} @keydown=${this.#onKeyDown} @pointerdown=${this.#onPointerDown}>
        ${this.#rendered.map(option => this.#renderOption(option))}
      </ui-radio-group>
      <div class="description" id="description" part="description" ?hidden=${!hasDescription}><slot name="description" @slotchange=${this.#onSlotChange}>${this.description}</slot></div>
      <div class="error" id="error" part="error" aria-live="polite" ?hidden=${!hasError}><slot name="error" @slotchange=${this.#onSlotChange}>${message}</slot></div>
      <slot hidden @slotchange=${this.#onSlotChange}></slot>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-radio-group': SpRadioGroup;
  }
}
