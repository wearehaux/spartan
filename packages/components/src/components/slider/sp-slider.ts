import { LitElement, html, nothing, type PropertyValues } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { accessibleLabelText, watchLabelAssociations } from '../shared/accessible-label.js';
import { inBrowser } from '../shared/ui-sdk.js';
import { sliderStyles } from './sp-slider.styles.js';

if (inBrowser) void import('@ui-sdk/web/slider');

export type SliderSize = 'sm' | 'base' | 'lg';
export type SliderOrientation = 'horizontal' | 'vertical';
/** A mark on the scale. A bare number draws a tick; an object may add a text label. */
export type SliderMark = number | { value: number; label?: string };
export type SliderFormat = Intl.NumberFormatOptions | ((value: number) => string);
/** `number` for one thumb, `[start, end]` in range mode. */
export type SliderValue = number | number[];

type SliderElement = HTMLElement & {
  api?: { getValue(): SliderValue; setValue(value: SliderValue): boolean; focus(thumb?: number): void };
  format?: SliderFormat;
};
type SliderChange = CustomEvent<{ value: SliderValue; reason: string; thumb?: number }>;

const REQUEST_ONLY = new Set(['imperative', 'reset', 'restore']);
/** Above this count a boolean `marks` would only draw a smear, so it draws nothing. */
const MAX_STEP_MARKS = 100;

const decimals = (n: number) => { const [, fraction = ''] = String(n).split('.'); return fraction.length; };
const parseValue = (text: string): number[] => text.trim().split(/[/,]/).map(Number).filter(n => Number.isFinite(n));
const sameValues = (a: number[], b: number[]) => a.length === b.length && a.every((n, i) => n === b[i]);

const valueConverter = {
  fromAttribute: (text: string | null) => { const list = text === null ? [] : parseValue(text); return list.length ? list : undefined; },
  toAttribute: (value: number[] | undefined) => (value?.length ? value.join('/') : null),
};
const marksConverter = {
  fromAttribute: (text: string | null): boolean | SliderMark[] => {
    if (text === null) return false;
    if (text === '' || text === 'true' || text === 'step') return true;
    try { const parsed: unknown = JSON.parse(text); return Array.isArray(parsed) ? (parsed as SliderMark[]) : false; } catch { return false; }
  },
};

/**
 * Slider: one thumb, or two in range mode, on a numeric scale.
 *
 * The whole `ui-slider` tree is rendered in this shadow root, because ui-sdk parts bind to their
 * owner through DOM ancestry, which cannot cross shadow roots. ui-sdk owns pointer, keyboard,
 * orientation, right to left and ARIA. The host owns form participation, the label and the events.
 *
 * Events, like a native range input: `input` fires on every step of a drag or key press, and
 * `change` once when the interaction ends. Both bubble and are composed. Setting `value` in script
 * fires neither. Read the value from `event.target.value`.
 *
 * @slot label - Rich label content. The `label` property is the text alternative.
 * @slot description - Helper text under the control.
 * @slot error - Error text. A non-empty error makes the slider invalid.
 * @slot start - Decorative content before the control (for example a low volume icon).
 * @slot end - Decorative content after the control.
 * @csspart root @csspart header @csspart label @csspart value @csspart body @csspart control @csspart track
 * @csspart range @csspart thumb @csspart mark @csspart mark-label @csspart description @csspart error
 */
export class SpSlider extends LitElement {
  static formAssociated = true;
  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true };
  static override styles = sliderStyles;
  static override properties = {
    value: { attribute: false, noAccessor: true },
    defaultValue: { attribute: 'value', converter: valueConverter, reflect: true },
    min: { type: Number, reflect: true }, max: { type: Number, reflect: true }, step: { type: Number, reflect: true },
    largeStep: { type: Number, attribute: 'large-step' },
    name: { reflect: true },
    disabled: { type: Boolean, reflect: true }, readonly: { type: Boolean, reflect: true },
    range: { type: Boolean, reflect: true },
    orientation: { reflect: true }, size: { reflect: true },
    marks: { converter: marksConverter },
    showValue: { type: Boolean, attribute: 'show-value', reflect: true },
    format: { attribute: false }, locale: {},
    label: {}, description: {}, error: {}, invalid: { type: Boolean, reflect: true },
    startLabel: { attribute: 'start-label' }, endLabel: { attribute: 'end-label' },
    ariaLabel: { attribute: 'aria-label' },
  };
  /** The initial value (attribute `value`: `"40"` or `"20/80"`). Form reset returns to it. */
  declare defaultValue: number[] | undefined;
  declare min: number;
  declare max: number;
  /** Distance between values, counted from `min`. Decimal steps are snapped without drift. */
  declare step: number;
  /** Distance moved by Page Up, Page Down and Shift with an arrow. Ten steps when unset. */
  declare largeStep: number | undefined;
  declare name: string;
  declare disabled: boolean;
  /** Focusable and submitted, but pointer and keyboard leave the value alone. */
  declare readonly: boolean;
  /** Two thumbs. `value` is `[start, end]` and the form submits `"start/end"`. */
  declare range: boolean;
  declare orientation: SliderOrientation;
  declare size: SliderSize;
  /** `true` marks every step; an array marks chosen values, with optional labels. */
  declare marks: boolean | SliderMark[];
  /** Shows the formatted value beside the label. */
  declare showValue: boolean;
  /** `Intl.NumberFormat` options or a function, for the readout and the announced value text. */
  declare format: SliderFormat | undefined;
  declare locale: string | undefined;
  declare label: string;
  declare description: string;
  declare error: string;
  declare invalid: boolean;
  /** Names the start thumb in range mode. Defaults to the label plus "minimum". */
  declare startLabel: string;
  /** Names the end thumb in range mode. Defaults to the label plus "maximum". */
  declare endLabel: string;
  declare ariaLabel: string | null;

  readonly #internals: ElementInternals;
  #values: number[] | undefined;
  #dirty = false;
  #formDisabled = false;
  #customError = '';
  #observer: MutationObserver | undefined;
  #labelsObserver: MutationObserver | undefined;
  #stopAssociations: (() => void) | undefined;

  constructor() {
    super(); this.#internals = this.attachInternals();
    this.defaultValue = undefined; this.min = 0; this.max = 100; this.step = 1; this.largeStep = undefined;
    this.name = ''; this.disabled = false; this.readonly = false; this.range = false;
    this.orientation = 'horizontal'; this.size = 'base'; this.marks = false; this.showValue = false;
    this.format = undefined; this.locale = undefined;
    this.label = ''; this.description = ''; this.error = ''; this.invalid = false; this.startLabel = ''; this.endLabel = ''; this.ariaLabel = null;
    // A light-DOM <label for> activates the form-associated host. Like a native range, it focuses the first thumb.
    this.addEventListener('click', event => { if (event.composedPath()[0] === this && !this.#isDisabled) this.focus(); });
  }

  /** `number` for one thumb, `[start, end]` in range mode. Clamped, snapped to `step` and sorted. */
  get value(): SliderValue { const values = this.#current; return this.range ? values : values[0]; }
  set value(next: SliderValue | string) {
    const old = this.value; this.#dirty = true;
    this.#values = this.#normalize(typeof next === 'string' ? parseValue(next) : Array.isArray(next) ? next : [next]);
    this.#sync(); this.requestUpdate('value', old);
  }
  /** The submitted value as ElementInternals sees it: `"40"`, or `"20/80"` in range mode. */
  get valueAsString() { return this.#current.join('/'); }
  get form() { return this.#internals.form; }
  get validity() { return this.#internals.validity; }
  get validationMessage() { return this.#internals.validationMessage; }
  get willValidate() { return this.#internals.willValidate; }
  checkValidity() { this.#sync(); return this.#internals.checkValidity(); }
  reportValidity() { this.#sync(); return this.#internals.reportValidity(); }
  setCustomValidity(message: string) { this.#customError = String(message ?? ''); this.#sync(); this.requestUpdate(); }
  /** Moves focus to a thumb, the first by default. */
  override focus(options?: FocusOptions & { thumb?: number }) {
    const inputs = this.renderRoot?.querySelectorAll<HTMLElement>('ui-slider-thumb input');
    const target = inputs?.[options?.thumb ?? 0] ?? inputs?.[0];
    if (target) target.focus(options); else super.focus(options);
  }
  formDisabledCallback(disabled: boolean) { this.#formDisabled = disabled; this.#sync(); this.requestUpdate(); }
  formResetCallback() { this.#dirty = false; this.#values = undefined; this.#sync(); this.requestUpdate(); }
  formStateRestoreCallback(state: string | File | FormData | null) {
    if (typeof state !== 'string') return;
    try { const data: unknown = JSON.parse(state); if (Array.isArray(data) && data.length && data.every(n => typeof n === 'number')) this.value = data; } catch { /* Ignore states from incompatible component revisions. */ }
  }

  get #isDisabled() { return this.disabled || this.#formDisabled; }
  get #thumbs() { return this.range ? 2 : 1; }
  get #current(): number[] { return this.#normalize(this.#dirty && this.#values ? this.#values : this.defaultValue ?? []); }

  /** Clamp, snap to the step grid, sort, and make the length match the number of thumbs. */
  #normalize(input: number[]): number[] {
    const min = Number.isFinite(this.min) ? this.min : 0;
    const max = Number.isFinite(this.max) && this.max > min ? this.max : min;
    const step = this.step > 0 ? this.step : 1;
    const places = Math.max(decimals(step), decimals(min));
    const top = min + Math.floor((max - min) / step + 1e-9) * step;
    const snap = (n: number) => { const v = Math.min(max, Math.max(min, n)); return Math.min(top, Number((min + Math.round((v - min) / step) * step).toFixed(places))); };
    const list = input.filter(n => Number.isFinite(n)).map(snap);
    if (this.#thumbs === 1) return [list[0] ?? min];
    if (list.length === 1) list.push(top);
    return [list[0] ?? min, list[1] ?? top].sort((a, b) => a - b);
  }

  override connectedCallback() {
    super.connectedCallback();
    this.#observer ??= new MutationObserver(() => this.requestUpdate());
    this.#observer.observe(this, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['slot'] });
    this.#stopAssociations = watchLabelAssociations(this, () => this.requestUpdate());
    if (inBrowser) void customElements.whenDefined('ui-slider').then(() => this.requestUpdate());
  }
  override disconnectedCallback() { this.#observer?.disconnect(); this.#labelsObserver?.disconnect(); this.#stopAssociations?.(); this.#stopAssociations = undefined; super.disconnectedCallback(); }
  protected override async getUpdateComplete(): Promise<boolean> {
    let done = await super.getUpdateComplete(); while (this.isUpdatePending) done = await super.getUpdateComplete(); return done;
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (['min', 'max', 'step', 'range', 'defaultValue'].some(key => changed.has(key as keyof SpSlider))) {
      // A bound or thumb count change re-normalizes a value the user already set.
      if (this.#dirty && this.#values) this.#values = this.#normalize(this.#values);
    }
  }
  protected override updated() { this.#sync(); this.#pushToControl(); }

  get #slider() { return this.renderRoot?.querySelector<SliderElement>('ui-slider') ?? null; }
  /** Keeps ui-sdk's value, format and locale in step with the host once its elements are defined. */
  #pushToControl() {
    const slider = this.#slider; if (!slider?.api || !customElements.get('ui-slider')) return;
    if (slider.format !== this.format && this.format !== undefined) slider.format = this.format;
    if (this.format === undefined && slider.format !== undefined) slider.format = undefined;
    const current = this.#current;
    const shown = ([] as number[]).concat(slider.api.getValue());
    if (!sameValues(shown, current)) slider.api.setValue(this.#thumbs === 1 ? current[0] : current);
  }

  #errorText() { return this.error?.trim() || [...this.children].filter(el => el.getAttribute('slot') === 'error').map(el => el.textContent).join(' ').trim(); }
  #hasSlot(name: string) { return [...this.children].some(el => el.getAttribute('slot') === name); }
  #sync() {
    const disabled = this.#isDisabled;
    const custom = this.#errorText() || this.#customError;
    this.#internals.setFormValue(!disabled && this.name ? this.#current.join('/') : null, JSON.stringify(this.#current));
    if (disabled || !custom) this.#internals.setValidity({}); else this.#internals.setValidity({ customError: true }, custom, this.renderRoot?.querySelector<HTMLElement>('ui-slider-thumb input') ?? undefined);
  }

  #announce(type: 'input' | 'change') { this.dispatchEvent(new Event(type, { bubbles: true, composed: true })); }
  #onValueChange = (event: Event) => {
    const { value, reason } = (event as SliderChange).detail;
    if (REQUEST_ONLY.has(reason)) return;
    if (this.#isDisabled || this.readonly) { event.preventDefault(); return; }
    const next = this.#normalize(Array.isArray(value) ? value : [value]);
    if (sameValues(next, this.#current)) return;
    this.#dirty = true; this.#values = next; this.#sync(); this.requestUpdate('value');
    this.#announce('input');
  };
  #onValueCommit = (event: Event) => { if (!REQUEST_ONLY.has((event as SliderChange).detail.reason)) this.#announce('change'); };
  // The hidden range inputs inside the thumbs dispatch composed native input events. The host owns
  // announcements, so they stop here and the outside sees exactly one input and one change.
  #stopNative = (event: Event) => { if (event.target !== this) event.stopPropagation(); };

  /** Text name for the thumbs. Cross-root label references are not reliable, so this stays text. */
  #labelText(): string {
    const local = this.label?.trim() || [...this.children].filter(el => el.getAttribute('slot') === 'label').map(accessibleLabelText).join(' ').trim();
    if (local) return local;
    if (this.ariaLabel?.trim()) return this.ariaLabel.trim();
    const external = [...(this.#internals.labels ?? [])].filter((el): el is Element => el instanceof Element);
    this.#labelsObserver ??= new MutationObserver(() => this.requestUpdate()); this.#labelsObserver.disconnect();
    if (this.isConnected) for (const label of external) this.#labelsObserver.observe(label, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-label', 'aria-hidden', 'hidden'] });
    return external.map(accessibleLabelText).join(' ').trim();
  }

  #markList(): { value: number; label: string; percent: number }[] {
    const span = this.max - this.min; if (!(span > 0)) return [];
    const toMark = (value: number, label = '') => ({ value, label, percent: ((value - this.min) / span) * 100 });
    let list: { value: number; label: string; percent: number }[] = [];
    if (this.marks === true) {
      const step = this.step > 0 ? this.step : 1, count = Math.floor(span / step + 1e-9);
      if (count > 0 && count <= MAX_STEP_MARKS) list = Array.from({ length: count + 1 }, (_, i) => toMark(Number((this.min + i * step).toFixed(Math.max(decimals(step), decimals(this.min))))));
    } else if (Array.isArray(this.marks)) {
      list = this.marks.map(mark => typeof mark === 'number' ? toMark(mark) : toMark(mark.value, mark.label));
    }
    return list.filter(mark => Number.isFinite(mark.value) && mark.value >= this.min && mark.value <= this.max);
  }

  override render() {
    const values = this.#current, thumbs = this.#thumbs;
    const text = this.#labelText();
    const message = this.#errorText();
    const hasDescription = !!this.description?.trim() || this.#hasSlot('description');
    const hasError = !!message || this.#hasSlot('error');
    const invalid = this.invalid || !!message;
    const hasLabel = !!this.label?.trim() || this.#hasSlot('label');
    const marks = this.#markList();
    const showLabels = marks.some(mark => mark.label);
    const lo = thumbs === 2 ? values[0] : this.min, hi = values[thumbs - 1];
    const describedBy = [hasDescription ? 'description' : '', hasError ? 'error' : ''].filter(Boolean).join(' ') || undefined;
    const thumbName = (index: number) => thumbs === 1 ? text : (index === 0 ? this.startLabel?.trim() || `${text} minimum` : this.endLabel?.trim() || `${text} maximum`).trim();
    return html`<div class="shell" @input=${this.#stopNative} @change=${this.#stopNative}>
      <ui-slider class="slider" part="root" orientation=${this.orientation} min=${this.min} max=${this.max} step=${this.step}
        large-step=${ifDefined(this.largeStep)} locale=${ifDefined(this.locale || undefined)} default-value=${this.#normalize(this.defaultValue ?? []).join('/')}
        ?disabled=${this.#isDisabled} ?read-only=${this.readonly} aria-label=${ifDefined(thumbs === 2 && text ? text : undefined)}
        data-size=${this.size} ?data-invalid=${invalid && !this.#isDisabled} ?data-range=${thumbs === 2} ?data-labelled-marks=${showLabels}
        @valuechange=${this.#onValueChange} @valuecommit=${this.#onValueCommit}>
        <div class="header" part="header" ?hidden=${!hasLabel && !this.showValue}>
          <span class="label" id="label" part="label" ?hidden=${!hasLabel}><slot name="label" @slotchange=${() => this.requestUpdate()}>${this.label}</slot></span>
          ${this.showValue ? html`<ui-slider-value class="value" part="value"></ui-slider-value>` : nothing}
        </div>
        <div class="body" part="body">
          <span class="edge" ?hidden=${!this.#hasSlot('start')}><slot name="start" @slotchange=${() => this.requestUpdate()}></slot></span>
          <div class="rail" part="rail">
            <ui-slider-control class="control" part="control">
              <ui-slider-track class="track" part="track">
                <ui-slider-indicator class="range" part="range"></ui-slider-indicator>
                ${marks.map(mark => html`<span class="tick" part="mark" aria-hidden="true" ?data-active=${mark.value >= lo && mark.value <= hi} style="--_p:${mark.percent}%"></span>`)}
                ${Array.from({ length: thumbs }, (_, index) => html`<ui-slider-thumb class="thumb" part="thumb" aria-label=${ifDefined(thumbName(index) || undefined)} aria-describedby=${ifDefined(describedBy)}></ui-slider-thumb>`)}
              </ui-slider-track>
            </ui-slider-control>
            ${showLabels ? html`<div class="mark-labels" part="mark-labels" aria-hidden="true">${marks.filter(mark => mark.label).map(mark => html`<span class="mark-label" part="mark-label" style="--_p:${mark.percent}%"><span>${mark.label}</span></span>`)}</div>` : nothing}
          </div>
          <span class="edge" ?hidden=${!this.#hasSlot('end')}><slot name="end" @slotchange=${() => this.requestUpdate()}></slot></span>
        </div>
        <div class="message" id="description" part="description" ?hidden=${!hasDescription}><slot name="description" @slotchange=${() => this.requestUpdate()}>${this.description}</slot></div>
        <div class="message error" id="error" part="error" aria-live="polite" ?hidden=${!hasError}><slot name="error" @slotchange=${() => this.requestUpdate()}>${message}</slot></div>
      </ui-slider>
    </div>`;
  }
}
declare global { interface HTMLElementTagNameMap { 'sp-slider': SpSlider; } }
