import { LitElement, html, nothing, type PropertyValues } from 'lit';
import { accessibleLabelText, watchLabelAssociations } from '../shared/accessible-label.js';
import { inBrowser } from '../shared/ui-sdk.js';
import { segmentedControlStyles } from './sp-segmented-control.styles.js';

if (inBrowser) void import('@ui-sdk/web/segmented-control');

export type SegmentedControlSize = 'sm' | 'md' | 'lg';

/** One option, from the `items` property or from an `sp-segmented-control-option` child. */
export interface SegmentedControlItem {
  /** What `value` becomes when the option is checked. Unique and not empty. */
  value: string;
  /** The option's text, and its accessible name when `iconOnly`. */
  label: string;
  /** Skips the option: arrow keys pass it and it cannot be checked. */
  disabled?: boolean;
  /** Name of the control slot that holds the option's icon. Defaults to `icon-<value>`. */
  icon?: string;
  /** Hides the text and keeps it as the accessible name. Needs an icon. */
  iconOnly?: boolean;
}

/** The ui-sdk radio group that owns pointer, arrow-key, roving focus and ARIA state. */
type SegmentedControlElement = HTMLElement & {
  value: string | null;
  api?: { focus(): void };
};
type ValueChange = CustomEvent<{ value: string | null; reason: string; event?: Event }>;

const REQUIRED_MESSAGE = 'Choose an option.';

/**
 * A compact single-choice group with a sliding indicator behind the checked option. It has the
 * radio group pattern: one Tab stop on the checked option, arrow keys on both axes move and check
 * (skipping disabled options, wrapping at the ends), Space checks the focused option. The indicator slide is
 * skipped when the user prefers reduced motion.
 *
 * The whole ui-sdk tree (`ui-segmented-control`, its indicator and items) renders in this shadow
 * root, because ui-sdk parts bind to their owner through DOM ancestry, which does not cross shadow
 * roots. Give the options with the `items` property or with `sp-segmented-control-option` children
 * (plain data, nothing rendered), and put icons in `slot="icon-<value>"` children.
 *
 * The control is form associated. The ui-sdk control cannot see a form outside the shadow root, so
 * this host owns the form value, validity, reset and state restore, and keeps the ui-sdk control
 * controlled. Setting `value` from script fires no event, as for a native input.
 *
 * Name it with `label` (visible), a `label` slot, `aria-label`, `labelled-by` or a `<label for>`.
 *
 * @fires input - The checked option changed through the user. Bubbles and composes. Read `value`.
 * @fires change - Same moment as `input`. Bubbles and composes.
 * @slot - `sp-segmented-control-option` children. They render nothing.
 * @slot label - Rich visible label, instead of the `label` property.
 * @slot description - Rich helper text, instead of the `description` property.
 * @slot error - Rich error text, instead of the `error` property.
 * @slot icon-<value> - The icon of the option with that value (or the option's `icon` slot name).
 * @csspart label - The visible label.
 * @csspart base - The track.
 * @csspart indicator - The sliding indicator.
 * @csspart item - An option.
 * @csspart icon - The icon wrapper of an option.
 * @csspart text - The text of an option.
 * @csspart description - The helper text.
 * @csspart error - The error text.
 */
export class SpSegmentedControl extends LitElement {
  static formAssociated = true;
  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true };
  static override styles = segmentedControlStyles;

  static override properties = {
    value: { attribute: false, noAccessor: true },
    defaultValue: { attribute: 'value' },
    items: { attribute: false },
    name: { reflect: true },
    size: { reflect: true },
    disabled: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    fullWidth: { type: Boolean, reflect: true, attribute: 'full-width' },
    invalid: { type: Boolean, reflect: true },
    label: {},
    description: {},
    error: {},
    ariaLabel: { attribute: 'aria-label' },
    labelledBy: { attribute: 'labelled-by' },
    describedBy: { attribute: 'described-by' },
  };

  /** The value the control starts with, and the one a form reset returns to. The `value` attribute. */
  declare defaultValue: string;
  /** The options as data. When it has entries it replaces `sp-segmented-control-option` children. */
  declare items: SegmentedControlItem[];
  /** The name the checked value submits under. Nothing is submitted without a name. */
  declare name: string;
  /** Control height, type and icon size. Density modes scale each. */
  declare size: SegmentedControlSize;
  /** Disables every option and submits nothing. */
  declare disabled: boolean;
  /** Blocks form submission until an option is checked. */
  declare required: boolean;
  /** Fills the available width and gives every option an equal share. */
  declare fullWidth: boolean;
  /** Shows the error treatment without an error message. */
  declare invalid: boolean;
  /** Visible label above the control. */
  declare label: string;
  /** Helper text below the control. */
  declare description: string;
  /** Error text below the control. It also marks the control invalid. */
  declare error: string;
  declare ariaLabel: string | null;
  /** Space-separated ids of elements that name the control. */
  declare labelledBy: string;
  /** Space-separated ids of elements that describe the control. */
  declare describedBy: string;

  readonly #internals: ElementInternals;
  #value = '';
  #dirty = false;
  #formDisabled = false;
  #customError = '';
  #showValidity = false;
  #observer: MutationObserver | undefined;
  #labelsObserver: MutationObserver | undefined;
  #stopAssociations: (() => void) | undefined;

  constructor() {
    super();
    this.#internals = this.attachInternals();
    this.defaultValue = '';
    this.items = [];
    this.name = '';
    this.size = 'md';
    this.disabled = false;
    this.required = false;
    this.fullWidth = false;
    this.invalid = false;
    this.label = '';
    this.description = '';
    this.error = '';
    this.ariaLabel = null;
    this.labelledBy = '';
    this.describedBy = '';
    this.addEventListener('invalid', () => {
      this.#showValidity = true;
      this.requestUpdate();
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
  /** Moves focus to the checked option, or to the first enabled one. */
  override focus(options?: FocusOptions) {
    if (this.#disabled) return;
    const control = this.#control;
    if (control?.api) control.api.focus();
    else super.focus(options);
  }

  formDisabledCallback(disabled: boolean) {
    this.#formDisabled = disabled;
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
    this.#observer.observe(this, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['value', 'label', 'disabled', 'icon', 'icon-only', 'slot'] });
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
    return this.renderRoot?.querySelector<SegmentedControlElement>('.control') ?? null;
  }
  get #disabled() {
    return this.disabled || this.#formDisabled;
  }
  #options(): SegmentedControlItem[] {
    if (this.items?.length) return this.items;
    return [...this.children]
      .filter(child => child.localName === 'sp-segmented-control-option')
      .map(child => ({
        value: child.getAttribute('value') ?? '',
        label: child.getAttribute('label') || child.textContent?.trim() || '',
        disabled: child.hasAttribute('disabled'),
        icon: child.getAttribute('icon') || undefined,
        iconOnly: child.hasAttribute('icon-only'),
      }));
  }
  /** Options with a unique, nonempty value. Others are configuration errors and are skipped. */
  #valid() {
    const seen = new Set<string>();
    return this.#options().filter(item => {
      if (!item.value || seen.has(item.value)) return false;
      seen.add(item.value);
      return true;
    });
  }
  #slotName(item: SegmentedControlItem) {
    return item.icon || `icon-${item.value}`;
  }
  #hasSlot(name: string) {
    return [...this.children].some(child => child.getAttribute('slot') === name);
  }
  #errorText() {
    return this.error?.trim() || [...this.children].filter(child => child.getAttribute('slot') === 'error').map(child => child.textContent).join(' ').trim();
  }
  #ids(ids: string) {
    const root = this.getRootNode();
    if (!(root instanceof Document || root instanceof ShadowRoot)) return [];
    return (ids ?? '').trim().split(/\s+/).map(id => root.getElementById(id)).filter((el): el is HTMLElement => !!el);
  }
  #localLabelText() {
    if (this.label?.trim()) return this.label.trim();
    return [...this.children].filter(child => child.getAttribute('slot') === 'label').map(accessibleLabelText).join(' ').trim();
  }

  /** A user change. The ui-sdk control stays controlled: cancel its change, then own the value. */
  #onValueChange = (event: Event) => {
    const { value } = (event as ValueChange).detail;
    event.preventDefault();
    if (this.#disabled) return;
    const next = value ?? '';
    if (next === this.#value) return;
    const old = this.#value;
    this.#value = next;
    this.#dirty = true;
    this.#sync();
    this.requestUpdate('value', old);
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  };
  // The first focusable area of a shadow root with delegatesFocus is the first item. A press on
  // the track padding or the gap between items must not move focus there.
  #onPointerDown = (event: PointerEvent) => {
    if (!(event.target as Element).closest('.item')) event.preventDefault();
  };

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
    this.#labelsObserver ??= new MutationObserver(this.#syncA11y);
    this.#labelsObserver.disconnect();
    if (this.isConnected)
      for (const label of labels) {
        if (label === local) continue;
        this.#labelsObserver.observe(label, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-label', 'aria-hidden', 'hidden'] });
        if (label.parentNode) this.#labelsObserver.observe(label.parentNode, { childList: true });
      }
    const messages = ['description', 'error'].map(id => this.renderRoot.querySelector<HTMLElement>(`#${id}`)).filter((el): el is HTMLElement => !!el && !el.hidden);
    control.ariaDescribedByElements = [...messages, ...this.#ids(this.describedBy)];
  };

  #sync() {
    const valid = this.#valid();
    const selected = valid.find(item => item.value === this.#value);
    const eligible = !!selected && !selected.disabled;
    const disabled = this.#disabled;
    const custom = this.#errorText() || this.#customError;
    const missing = !disabled && this.required && !eligible;
    const old = this.#internals.validity.valid;
    const oldMessage = this.#internals.validationMessage;
    this.#internals.setFormValue(!disabled && eligible && this.name ? this.#value : null, this.#value);
    if (disabled || (!custom && !missing)) this.#internals.setValidity({});
    else this.#internals.setValidity({ valueMissing: missing, customError: !!custom }, custom || REQUIRED_MESSAGE, this.#control ?? undefined);
    this.#syncA11y();
    if (this.#showValidity && (old !== this.#internals.validity.valid || oldMessage !== this.#internals.validationMessage)) this.requestUpdate();
  }

  #renderItem(item: SegmentedControlItem) {
    const slot = this.#slotName(item);
    const hasIcon = this.#hasSlot(slot);
    const iconOnly = !!item.iconOnly && hasIcon;
    return html`<ui-segmented-control-item class="item" part="item" value=${item.value} ?disabled=${!!item.disabled} aria-label=${iconOnly ? item.label : nothing}>
      <span class="icon" part="icon" ?hidden=${!hasIcon}><slot name=${slot}></slot></span>
      <span class="text" part="text" ?hidden=${iconOnly}>${item.label}</span>
    </ui-segmented-control-item>`;
  }

  override render() {
    const message = this.#errorText() || (this.#showValidity ? this.validationMessage : '');
    const hasLabel = !!this.label?.trim() || this.#hasSlot('label');
    const hasDescription = !!this.description?.trim() || this.#hasSlot('description');
    const hasError = !!message || this.#hasSlot('error');
    const invalid = this.invalid || !!this.#errorText() || (this.#showValidity && !this.validity.valid);
    return html`
      <div class="label" id="label" part="label" ?hidden=${!hasLabel}><slot name="label" @slotchange=${this.#onSlotChange}>${this.label}</slot>${this.required ? html`<span aria-hidden="true"> *</span>` : nothing}</div>
      <ui-segmented-control class="control" part="base" .value=${this.#value || null} ?disabled=${this.#disabled} ?required=${this.required} ?data-invalid=${invalid && !this.#disabled} aria-invalid=${invalid && !this.#disabled ? 'true' : nothing} @valuechange=${this.#onValueChange} @pointerdown=${this.#onPointerDown}>
        <ui-segmented-control-indicator class="indicator" part="indicator"></ui-segmented-control-indicator>
        ${this.#valid().map(item => this.#renderItem(item))}
      </ui-segmented-control>
      <div class="message" id="description" part="description" ?hidden=${!hasDescription}><slot name="description" @slotchange=${this.#onSlotChange}>${this.description}</slot></div>
      <div class="message error" id="error" part="error" aria-live="polite" ?hidden=${!hasError}><slot name="error" @slotchange=${this.#onSlotChange}>${message}</slot></div>
      <slot hidden @slotchange=${this.#onSlotChange}></slot>
    `;
  }
  #onSlotChange = () => this.requestUpdate();
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-segmented-control': SpSegmentedControl;
  }
}
