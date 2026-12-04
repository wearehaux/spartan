import { LitElement, html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { accessibleLabelText, watchLabelAssociations } from './accessible-label.js';
import { inBrowser } from './ui-sdk.js';

if (inBrowser) void import('@ui-sdk/web/checkbox');

type CheckedState = boolean | 'indeterminate';
/** The ui-sdk checkbox or switch element that owns press, keyboard and ARIA state. */
export type BinaryControlElement = HTMLElement & {
  checked: CheckedState;
  api: { toggle(details?: { event?: Event }): boolean };
};
type CheckedChange = CustomEvent<{ value: CheckedState; reason: string; event?: Event }>;
const REQUIRED_MESSAGE = 'Please check this box if you want to proceed.';

/**
 * Checked state, form participation and labelling shared by Checkbox and Switch.
 * The ui-sdk control in the shadow root owns pointer, keyboard and role semantics;
 * the host owns the form value, because the control cannot see a form outside the shadow root.
 */
export abstract class BinarySelectionControl extends LitElement {
  static formAssociated = true;
  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true };
  static override properties = {
    checked: { attribute: false, noAccessor: true }, defaultChecked: { type: Boolean, attribute: 'checked', reflect: true },
    disabled: { type: Boolean, reflect: true }, required: { type: Boolean, reflect: true },
    name: { reflect: true }, value: { reflect: true }, label: {}, description: {}, error: {}, invalid: { type: Boolean, reflect: true },
    ariaLabel: { attribute: 'aria-label' }, labelledBy: { attribute: 'labelled-by' }, describedBy: { attribute: 'described-by' },
  };
  declare defaultChecked: boolean;
  declare disabled: boolean;
  declare required: boolean;
  declare name: string;
  declare value: string;
  declare label: string;
  declare description: string;
  declare error: string;
  declare invalid: boolean;
  declare ariaLabel: string | null;
  declare labelledBy: string;
  declare describedBy: string;
  readonly #internals: ElementInternals;
  #checked = false;
  #dirty = false;
  #formDisabled = false;
  #customError = '';
  #showValidity = false;
  #observer: MutationObserver | undefined;
  #labelsObserver: MutationObserver | undefined;
  #stopAssociations: (() => void) | undefined;

  constructor() {
    super(); this.#internals = this.attachInternals();
    this.defaultChecked = false; this.disabled = false; this.required = false;
    this.name = ''; this.value = 'on'; this.label = ''; this.description = ''; this.error = ''; this.invalid = false;
    this.ariaLabel = null; this.labelledBy = ''; this.describedBy = '';
    this.addEventListener('invalid', () => { this.#showValidity = true; this.requestUpdate(); });
    // A light-DOM <label for> activates the form-associated host. Let its click
    // finish (including cancellation), then toggle through the control.
    this.addEventListener('click', event => {
      if (event.composedPath()[0] !== this) return;
      this.activateAfterClick(event);
    });
  }

  protected activateAfterClick(event: Event) {
    setTimeout(() => {
      if (event.defaultPrevented || this.#disabled || !this.isConnected) return;
      this.#commit(!this.#checked || this.mixedState);
    }, 0);
  }
  protected get mixedState() { return false; }
  protected set mixedState(_value: boolean) { /* Binary switches have no mixed state. */ }
  /** Renders the ui-sdk control. Subclasses choose ui-checkbox or ui-switch. */
  protected abstract renderControl(state: { checked: CheckedState; disabled: boolean; required: boolean; invalid: boolean; described: string; onChange: (event: Event) => void }): TemplateResult;
  protected abstract renderIndicator(): unknown;

  get #control() { return this.renderRoot?.querySelector<BinaryControlElement>('.control') ?? null; }
  get #disabled() { return this.disabled || this.#formDisabled; }
  get #state(): CheckedState { return this.mixedState ? 'indeterminate' : this.#checked; }
  get checked() { return this.#checked; }
  set checked(value: boolean) {
    const old = this.#checked; this.#dirty = true; this.#checked = Boolean(value);
    this.#sync(); this.requestUpdate('checked', old);
  }
  get form() { return this.#internals.form; }
  get validity() { return this.#internals.validity; }
  get validationMessage() { return this.#internals.validationMessage; }
  get willValidate() { return this.#internals.willValidate; }
  checkValidity() { this.#sync(); return this.#internals.checkValidity(); }
  reportValidity() { this.#sync(); return this.#internals.reportValidity(); }
  setCustomValidity(message: string) { this.#customError = String(message ?? ''); this.#sync(); this.requestUpdate(); }
  override click() { if (!this.#disabled) this.#control?.click(); }
  formDisabledCallback(disabled: boolean) { this.#formDisabled = disabled; queueMicrotask(() => this.requestUpdate()); }
  formResetCallback() {
    this.#dirty = false; this.#checked = this.defaultChecked; this.mixedState = false; this.#showValidity = false;
    this.#sync(); this.requestUpdate();
  }
  formStateRestoreCallback(state: string | File | FormData | null) {
    if (typeof state !== 'string') return;
    try { const data: unknown = JSON.parse(state); if (Array.isArray(data) && data.length === 2 && data.every(v => typeof v === 'boolean')) { this.checked = data[0]; this.mixedState = data[1]; } } catch { /* Ignore states from incompatible component revisions. */ }
  }
  override connectedCallback() {
    super.connectedCallback();
    this.#observer ??= new MutationObserver(() => this.requestUpdate());
    this.#observer.observe(this, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['slot'] });
    this.#stopAssociations = watchLabelAssociations(this, this.#syncA11y);
  }
  override disconnectedCallback() { this.#observer?.disconnect(); this.#labelsObserver?.disconnect(); this.#stopAssociations?.(); this.#stopAssociations = undefined; super.disconnectedCallback(); }
  protected override async getUpdateComplete(): Promise<boolean> {
    let done = await super.getUpdateComplete(); while (this.isUpdatePending) done = await super.getUpdateComplete(); return done;
  }
  protected override willUpdate(changed: PropertyValues<this>) { if (changed.has('defaultChecked') && !this.#dirty) this.#checked = this.defaultChecked; }
  protected override updated() { this.#sync(); }

  /** A user activation: update state, then announce it with one input/change pair. */
  #commit(next: boolean, cause?: Event) {
    if (this.#disabled) return;
    const old = this.#checked, oldMixed = this.mixedState, oldDirty = this.#dirty;
    this.#dirty = true; this.#checked = next; this.mixedState = false;
    this.#sync(); this.requestUpdate('checked', old);
    const announce = () => {
      this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    };
    if (!cause) { announce(); return; }
    // Like a native checkbox, a click changes state at once, but a listener further up the
    // tree can still cancel it. ui-sdk has already canceled the click itself, so only a
    // later preventDefault() call counts. Roll back silently then; otherwise announce.
    let canceled = false, settled = false;
    const preventDefault = cause.preventDefault;
    cause.preventDefault = () => { canceled = true; preventDefault.call(cause); };
    // Settle when the click reaches the window, so events fire before click() returns, as
    // they do natively. The timer covers a click whose propagation was stopped.
    const settle = () => {
      if (settled) return; settled = true;
      window.removeEventListener('click', settle);
      if (!canceled) { announce(); return; }
      this.#dirty = oldDirty; this.#checked = old; this.mixedState = oldMixed;
      this.#sync(); this.requestUpdate('checked', next);
    };
    window.addEventListener('click', settle);
    setTimeout(settle, 0);
  }
  // The control stays controlled by the host, which owns the form value.
  #onCheckedChange = (event: Event) => {
    const { value, event: cause } = (event as CheckedChange).detail;
    event.preventDefault();
    if (this.#disabled) return;
    this.#commit(value === true, cause?.type === 'click' ? cause : undefined);
  };
  #hasSlot(name: string) { return [...this.children].some(el => el.getAttribute('slot') === name); }
  #errorText() { return this.error?.trim() || [...this.children].filter(el => el.getAttribute('slot') === 'error').map(el => el.textContent).join(' ').trim(); }
  #ids(ids: string) {
    const root = this.getRootNode(); if (!(root instanceof Document || root instanceof ShadowRoot)) return [];
    return (ids ?? '').trim().split(/\s+/).map(id => root.getElementById(id)).filter((el): el is HTMLElement => !!el);
  }
  #localLabelText() {
    if (this.label?.trim()) return this.label.trim();
    return [...this.children].filter(el => el.getAttribute('slot') === 'label').map(accessibleLabelText).join(' ').trim();
  }
  #syncA11y = () => {
    const control = this.#control; if (!control) return;
    const local = this.renderRoot.querySelector<HTMLElement>('.label');
    const explicit = this.#ids(this.labelledBy);
    const hasLocal = !!this.label?.trim() || this.#hasSlot('label');
    const labels: Element[] = explicit.length ? explicit : hasLocal ? (local ? [local] : []) : !this.ariaLabel?.trim() ? [...this.#internals.labels].filter((el): el is Element => el instanceof Element) : [];
    control.ariaLabelledByElements = labels.length ? labels : null;
    // Some engines expose cross-root element references but not the light-DOM label text. Keep a text fallback.
    const name = labels.length ? labels.map(label => label === local ? this.#localLabelText() : accessibleLabelText(label)).join(' ').trim() : this.ariaLabel?.trim();
    if (name) control.setAttribute('aria-label', name); else control.removeAttribute('aria-label');
    this.#labelsObserver ??= new MutationObserver(this.#syncA11y); this.#labelsObserver.disconnect();
    if (this.isConnected) for (const label of labels) {
      if (label === local) continue;
      this.#labelsObserver.observe(label, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-label', 'aria-hidden', 'hidden'] });
      if (label.parentNode) this.#labelsObserver.observe(label.parentNode, { childList: true });
    }
    const messages = ['description', 'error'].map(id => this.renderRoot.querySelector<HTMLElement>(`#${id}`)).filter((el): el is HTMLElement => !!el && !el.hidden);
    control.ariaDescribedByElements = [...messages, ...this.#ids(this.describedBy)];
  };
  #sync() {
    const control = this.#control;
    if (control && control.checked !== this.#state) control.checked = this.#state;
    const disabled = this.#disabled;
    const custom = this.#errorText() || this.#customError;
    const missing = !disabled && this.required && !this.#checked;
    const old = this.#internals.validity.valid, oldMessage = this.#internals.validationMessage;
    this.#internals.setFormValue(!disabled && this.#checked ? String(this.value ?? 'on') : null, JSON.stringify([this.#checked, this.mixedState]));
    if (disabled || (!custom && !missing)) this.#internals.setValidity({});
    else this.#internals.setValidity({ valueMissing: missing, customError: !!custom }, custom || REQUIRED_MESSAGE, control ?? undefined);
    this.#syncA11y();
    if (this.#showValidity && (old !== this.#internals.validity.valid || oldMessage !== this.#internals.validationMessage)) this.requestUpdate();
  }
  #onRowClick(event: MouseEvent) {
    // The control handles its own presses. A click on the label text toggles it, as a native label would.
    if (event.composedPath().includes(this.#control!) || this.#disabled || event.defaultPrevented) return;
    if ((event.target as Element).closest?.('a, button, input, select, textarea, [contenteditable]')) return;
    this.#control?.focus();
    this.#commit(!this.#checked || this.mixedState, event);
  }
  #onSlotChange() { this.requestUpdate(); }
  override render() {
    const message = this.#errorText() || (this.#showValidity ? this.validationMessage : '');
    const hasDescription = !!this.description?.trim() || this.#hasSlot('description');
    const hasError = !!message || this.#hasSlot('error');
    const invalid = this.invalid || !!this.#errorText() || (this.#showValidity && !this.validity.valid);
    const described = [hasDescription ? 'description' : '', hasError ? 'error' : ''].filter(Boolean).join(' ');
    return html`<div class="selection" ?data-disabled=${this.#disabled} ?data-invalid=${invalid && !this.#disabled} ?data-selected=${this.checked || this.mixedState}>
      <div class="row" part="row" @click=${this.#onRowClick}>
        <span class="target" part="target">
          ${this.renderControl({ checked: this.#state, disabled: this.#disabled, required: this.required, invalid, described, onChange: this.#onCheckedChange })}
          <span class="box" part="control" aria-hidden="true">${this.renderIndicator()}</span>
        </span>
        <span class="label" id="label" part="label" ?hidden=${!this.label?.trim() && !this.#hasSlot('label')}><slot name="label" @slotchange=${this.#onSlotChange}>${this.label}</slot>${this.required ? html`<span aria-hidden="true"> *</span>` : nothing}</span>
      </div>
      <div class="message" id="description" part="description" ?hidden=${!hasDescription}><slot name="description" @slotchange=${this.#onSlotChange}>${this.description}</slot></div>
      <div class="message error" id="error" part="error" aria-live="polite" ?hidden=${!hasError}><slot name="error" @slotchange=${this.#onSlotChange}>${message}</slot></div>
    </div>`;
  }
}
