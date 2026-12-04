import { LitElement, html, nothing, type PropertyValues } from 'lit';
import { fieldStyles } from './sp-field.styles.js';

export type FieldOrientation = 'vertical' | 'horizontal';
export type FieldCounterLevel = 'default' | 'warning' | 'danger';
type CarrierName = 'label' | 'optional' | 'description' | 'error';
type Managed = 'disabled' | 'required' | 'invalid';

/** Elements sp-field wires when they are the first default-slotted child, or inside it. */
export const FIELD_CONTROLS = 'sp-input, sp-textarea, sp-select, sp-checkbox, sp-switch, sp-radio-group, sp-slider, sp-segmented-control, input, select, textarea';
const INTERACTIVE = 'a[href], button, input, select, textarea, [contenteditable], [tabindex]';
let uid = 0;

/** A control that exposes the shared Spartan field API (`labelledBy`, `describedBy`, `invalid`). */
type SpControl = HTMLElement & { labelledBy: string; describedBy: string; invalid?: boolean; disabled?: boolean; required?: boolean; value?: unknown; maxLength?: number; validity?: ValidityState };
type State = { hasLabel: boolean; hasDescription: boolean; hasError: boolean; invalid: boolean; disabled: boolean; required: boolean; count: number; limit: number; level: FieldCounterLevel };

/**
 * Form field wrapper. Renders a label, an optional or required marker, a description, an error message and a
 * character count around one slotted control, and connects them to the control so assistive technology
 * announces them.
 *
 * Every sp-* control renders its focusable element in its own shadow root, so an ID inside this field's shadow
 * root cannot name it. The field therefore keeps the label, marker, description and error as light-DOM
 * elements next to the control (the ones you slot, or ones it generates from the `label`, `description` and
 * `error` properties) and hands their IDs to the control's public `labelledBy` and `describedBy` properties.
 * The control resolves those IDs in its own root and sets element references on its native element. A native
 * `input`, `select` or `textarea` receives `aria-labelledby` and `aria-describedby` directly.
 *
 * @slot - The control: sp-input, sp-textarea, sp-select, sp-checkbox, sp-switch, sp-radio-group or a native control.
 * @slot label - Rich label content, instead of the `label` property.
 * @slot optional - Rich optional marker, instead of the `optional-text` property. Shown when `optional` is set.
 * @slot description - Rich helper text, instead of the `description` property.
 * @slot error - Rich error text, instead of the `error` property. An empty element counts as no error.
 * @csspart root - The grid that lays out the field.
 * @csspart label-row - The label and its markers.
 * @csspart label - The label wrapper. A press focuses (or, for a checkbox or switch, toggles) the control.
 * @csspart required - The decorative required marker.
 * @csspart optional - The optional marker.
 * @csspart control - The wrapper around the slotted control.
 * @csspart description - The helper text.
 * @csspart error - The error text.
 * @csspart counter - The visible character count.
 */
export class SpField extends LitElement {
  static override styles = fieldStyles;
  static override properties = {
    label: {}, description: {}, error: {},
    required: { type: Boolean, reflect: true }, optional: { type: Boolean, reflect: true }, optionalText: { attribute: 'optional-text' },
    disabled: { type: Boolean, reflect: true }, invalid: { type: Boolean, reflect: true },
    counter: { type: Boolean, reflect: true }, maxLength: { type: Number, attribute: 'maxlength' },
    orientation: { reflect: true },
    _state: { state: true }, _announcement: { state: true }, _ready: { state: true },
  };

  /** Visible label text. Generates a light-DOM label unless a `slot="label"` child exists. */
  declare label: string;
  /** Helper text under the control. */
  declare description: string;
  /** Error text. Marks the field and the control invalid while it is not empty. */
  declare error: string;
  /** Shows the required marker and sets `required` on the control. */
  declare required: boolean;
  /** Shows the optional marker, which becomes part of the accessible name. */
  declare optional: boolean;
  /** Text of the optional marker. */
  declare optionalText: string;
  /** Disables the control and dims the label. */
  declare disabled: boolean;
  /** Marks the field and the control invalid without an error message. */
  declare invalid: boolean;
  /** Shows a character count for a text control. */
  declare counter: boolean;
  /** A soft limit for the counter. Over it the count turns Danger and the field is invalid. A control `maxlength` is used when this is unset. */
  declare maxLength: number | undefined;
  /** `vertical` stacks label, control and messages. `horizontal` puts the label beside the control when the field is wide enough. */
  declare orientation: FieldOrientation;
  declare protected _state: State;
  declare protected _announcement: string;
  declare protected _ready: boolean;

  readonly #id = `sp-field-${++uid}`;
  readonly #internals: ElementInternals;
  #control: HTMLElement | null = null;
  #original = { labelledBy: '', describedBy: '' };
  #written: { labelledBy: string; describedBy: string } | null = null;
  #managed = new Map<Managed, unknown>();
  #nativeInvalid = false;
  #observer: MutationObserver | undefined;
  #queued = false;
  #announceTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    super();
    this.#internals = this.attachInternals();
    this.label = ''; this.description = ''; this.error = ''; this.required = false; this.optional = false; this.optionalText = 'Optional';
    this.disabled = false; this.invalid = false; this.counter = false; this.orientation = 'vertical';
    this._state = { hasLabel: false, hasDescription: false, hasError: false, invalid: false, disabled: false, required: false, count: 0, limit: 0, level: 'default' };
    this._announcement = ''; this._ready = false;
  }

  /** The control this field labels and describes, or null. */
  get control(): HTMLElement | null { return this.#control; }

  override connectedCallback() {
    super.connectedCallback();
    this.#observer ??= new MutationObserver(() => this.#queueSync());
    this.#observer.observe(this, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['slot', 'disabled', 'invalid', 'required', 'maxlength', 'aria-invalid', 'hidden', 'aria-labelledby', 'aria-describedby', 'labelled-by', 'described-by'] });
    this.#queueSync();
  }
  override disconnectedCallback() {
    this.#observer?.disconnect(); this.#queued = false; clearTimeout(this.#announceTimer);
    this.#release();
    super.disconnectedCallback();
  }

  protected override firstUpdated() {
    // Two frames: the first paint shows the resting state; transitions only run for later changes.
    requestAnimationFrame(() => requestAnimationFrame(() => { this._ready = true; }));
  }
  protected override updated(changed: PropertyValues) {
    if (changed.has('_state') && changed.size === 1) return;
    this.#sync();
  }

  #queueSync() {
    if (this.#queued) return; this.#queued = true;
    queueMicrotask(() => { this.#queued = false; if (this.isConnected) this.#sync(); });
  }

  #carrier(name: CarrierName, text: string): HTMLElement | null {
    const own = [...this.children].filter((el): el is HTMLElement => el instanceof HTMLElement && el.getAttribute('slot') === name);
    const authored = own.find(el => !el.hasAttribute('data-sp-field-generated'));
    const generated = own.find(el => el.hasAttribute('data-sp-field-generated'));
    if (authored) {
      generated?.remove();
      if (!authored.id) authored.id = `${this.#id}-${name}`;
      return authored;
    }
    const value = String(text ?? '').trim();
    if (!value) { generated?.remove(); return null; }
    let el = generated;
    if (!el) { el = document.createElement('span'); el.slot = name; el.setAttribute('data-sp-field-generated', ''); el.id = `${this.#id}-${name}`; this.append(el); }
    if (el.textContent !== value) el.textContent = value;
    return el;
  }

  #findControl(): HTMLElement | null {
    // Only known controls are wired. Other content, such as a button in a settings row, only gets the layout.
    for (const el of this.children) {
      if (!(el instanceof HTMLElement) || el.hasAttribute('slot')) continue;
      if (el.matches(FIELD_CONTROLS)) return el;
      const inner = el.querySelector<HTMLElement>(FIELD_CONTROLS); if (inner) return inner;
    }
    return null;
  }

  static #isSp(el: HTMLElement): el is SpControl { return 'labelledBy' in el && 'describedBy' in el; }

  #attach(control: HTMLElement) {
    this.#control = control;
    this.#original = SpField.#isSp(control)
      ? { labelledBy: control.labelledBy ?? '', describedBy: control.describedBy ?? '' }
      : { labelledBy: control.getAttribute('aria-labelledby') ?? '', describedBy: control.getAttribute('aria-describedby') ?? '' };
    control.addEventListener('input', this.#onEdit);
    control.addEventListener('change', this.#onEdit);
    control.addEventListener('invalid', this.#onInvalid);
  }
  #release() {
    const control = this.#control; if (!control) return;
    control.removeEventListener('input', this.#onEdit);
    control.removeEventListener('change', this.#onEdit);
    control.removeEventListener('invalid', this.#onInvalid);
    if (SpField.#isSp(control)) { control.labelledBy = this.#original.labelledBy; control.describedBy = this.#original.describedBy; }
    else { this.#setAttr(control, 'aria-labelledby', this.#original.labelledBy); this.#setAttr(control, 'aria-describedby', this.#original.describedBy); }
    for (const key of [...this.#managed.keys()]) this.#manage(control, key, false);
    this.#control = null; this.#written = null; this.#nativeInvalid = false;
  }
  #setAttr(el: Element, name: string, value: string) { if (value) { if (el.getAttribute(name) !== value) el.setAttribute(name, value); } else el.removeAttribute(name); }

  /** Overrides a control property while `on` and restores the author's value afterwards. */
  #manage(control: HTMLElement, key: Managed, on: boolean) {
    const native = !SpField.#isSp(control);
    const read = () => (key === 'invalid' && native ? control.getAttribute('aria-invalid') : (control as unknown as Record<string, unknown>)[key]);
    const write = (value: unknown) => {
      if (key === 'invalid' && native) this.#setAttr(control, 'aria-invalid', value ? String(value) : '');
      else if (key in control && (control as unknown as Record<string, unknown>)[key] !== value) (control as unknown as Record<string, unknown>)[key] = value;
    };
    if (on) {
      if (!this.#managed.has(key)) this.#managed.set(key, read());
      write(key === 'invalid' && native ? 'true' : true);
    } else if (this.#managed.has(key)) {
      const original = this.#managed.get(key); this.#managed.delete(key); write(original);
    }
  }

  #value(control: HTMLElement | null): string {
    const value = control && 'value' in control ? (control as SpControl).value : '';
    return typeof value === 'string' ? value : '';
  }
  #limit(control: HTMLElement | null): number {
    if (Number.isFinite(this.maxLength) && (this.maxLength ?? 0) > 0) return Math.floor(this.maxLength!);
    const own = control && 'maxLength' in control ? Number((control as SpControl).maxLength) : NaN;
    return Number.isFinite(own) && own > 0 ? own : 0;
  }
  static #warnAt(limit: number) { return Math.max(1, Math.ceil(limit * 0.1)); }

  #sync() {
    const label = this.#carrier('label', this.label);
    const optional = this.#carrier('optional', this.optional ? this.optionalText : '');
    const description = this.#carrier('description', this.description);
    const error = this.#carrier('error', this.error);
    const hasError = !!error?.textContent?.trim();

    const next = this.#findControl();
    if (next !== this.#control) { this.#release(); if (next) this.#attach(next); }
    const control = this.#control;

    // A value the author set on the control after the field attached becomes the new original.
    if (control && SpField.#isSp(control) && this.#written) {
      if (control.labelledBy !== this.#written.labelledBy) this.#original.labelledBy = control.labelledBy ?? '';
      if (control.describedBy !== this.#written.describedBy) this.#original.describedBy = control.describedBy ?? '';
    }
    const count = this.#value(control).length, limit = this.#limit(control);
    const over = this.counter && limit > 0 && count > limit;
    if (control) {
      const names = [label, this.optional ? optional : null].filter((el): el is HTMLElement => !!el).map(el => el.id).join(' ');
      const descriptions = [hasError ? error!.id : '', description ? description.id : '', this.#original.describedBy].filter(Boolean).join(' ');
      const labelledBy = names || this.#original.labelledBy;
      if (SpField.#isSp(control)) {
        if (control.labelledBy !== labelledBy) control.labelledBy = labelledBy;
        if (control.describedBy !== descriptions) control.describedBy = descriptions;
        this.#written = { labelledBy, describedBy: descriptions };
      } else {
        this.#setAttr(control, 'aria-labelledby', labelledBy);
        this.#setAttr(control, 'aria-describedby', descriptions);
      }
      this.#manage(control, 'disabled', this.disabled);
      this.#manage(control, 'required', this.required);
      this.#manage(control, 'invalid', this.invalid || hasError || over);
    }
    const sp = control as SpControl | null;
    const controlInvalid = !!control && (control.hasAttribute('invalid') || control.getAttribute('aria-invalid') === 'true' || sp?.invalid === true);
    const state: State = {
      hasLabel: !!label, hasDescription: !!description, hasError,
      invalid: this.invalid || hasError || over || controlInvalid || this.#nativeInvalid,
      disabled: this.disabled || !!control && (sp?.disabled === true || control.matches(':disabled')),
      required: this.required || sp?.required === true,
      count, limit,
      level: !this.counter || !limit ? 'default' : count > limit ? 'danger' : limit - count <= SpField.#warnAt(limit) ? 'warning' : 'default',
    };
    for (const [name, on] of [['invalid', state.invalid], ['disabled', state.disabled], ['required', state.required]] as const) {
      try { if (on) this.#internals.states.add(name); else this.#internals.states.delete(name); } catch { /* CustomStateSet is unavailable */ }
    }
    const old = this._state;
    if ((Object.keys(state) as (keyof State)[]).some(key => state[key] !== old[key])) this._state = state;
  }

  #onEdit = () => {
    const control = this.#control;
    if (this.#nativeInvalid && (control as SpControl | null)?.validity?.valid !== false) this.#nativeInvalid = false;
    this.#sync();
    this.#announce();
  };
  #onInvalid = () => { this.#nativeInvalid = true; this.#queueSync(); };

  /** A polite, debounced summary of the remaining characters, only near or over the limit. */
  #announce() {
    clearTimeout(this.#announceTimer);
    const { count, limit, level } = this._state;
    if (!this.counter || !limit || level === 'default') { this._announcement = ''; return; }
    this.#announceTimer = setTimeout(() => {
      const left = limit - count;
      this._announcement = left >= 0 ? `${left} ${left === 1 ? 'character' : 'characters'} left` : `${-left} ${left === -1 ? 'character' : 'characters'} over the limit`;
    }, 500);
  }

  #onLabelClick = (event: MouseEvent) => {
    const control = this.#control; if (!control || this._state.disabled) return;
    if (event.composedPath().some(node => node instanceof Element && node !== control && node.matches(INTERACTIVE))) return;
    // A checkbox or switch toggles, as a native label would; every other control takes focus.
    if (control.matches('sp-checkbox, sp-switch, input[type=checkbox], input[type=radio]')) control.click();
    else control.focus();
  };

  override render() {
    const s = this._state;
    const vertical = this.orientation !== 'horizontal';
    return html`<div class="root" part="root" data-orientation=${vertical ? 'vertical' : 'horizontal'} ?data-ready=${this._ready} ?data-invalid=${s.invalid && !s.disabled} ?data-disabled=${s.disabled} ?data-error=${s.hasError}>
      <div class="label-row" part="label-row" ?hidden=${!s.hasLabel}>
        <span class="label" part="label" @click=${this.#onLabelClick}><slot name="label" @slotchange=${this.#queueSync}></slot></span>
        <span class="required" part="required" aria-hidden="true" ?hidden=${!s.required}>*</span>
        <span class="optional" part="optional" @click=${this.#onLabelClick} ?hidden=${!this.optional}><slot name="optional" @slotchange=${this.#queueSync}></slot></span>
      </div>
      <div class="control" part="control"><slot @slotchange=${this.#queueSync}></slot></div>
      <div class="message description" ?data-open=${s.hasDescription}><div class="clip"><div class="text" part="description"><slot name="description" @slotchange=${this.#queueSync}></slot></div></div></div>
      <div class="message error" ?data-open=${s.hasError}><div class="clip"><div class="text" part="error" aria-live="polite"><slot name="error" @slotchange=${this.#queueSync}></slot></div></div></div>
      <div class="counter" part="counter" aria-hidden="true" data-level=${s.level} ?hidden=${!this.counter}>${s.limit ? `${s.count}/${s.limit}` : s.count}</div>
      <span class="visually-hidden" aria-live="polite">${this._announcement || nothing}</span>
    </div>`;
  }
}

declare global { interface HTMLElementTagNameMap { 'sp-field': SpField; } }
