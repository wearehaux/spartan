import { LitElement, html, nothing, svg, type PropertyValues } from 'lit';
import { accessibleLabelText, watchLabelAssociations } from '../shared/accessible-label.js';
import { inBrowser } from '../shared/ui-sdk.js';
import { MonthTurn, calendarGlyph, formatValue, glyph, parseValue, renderCalendarBody, unavailableFromAttribute, type CalendarMode, type CalendarWeekdayFormat, type DateMatchers, type UiDetail } from '../calendar/calendar-parts.js';
import { datePickerStyles } from './sp-date-picker.styles.js';

if (inBrowser) void import('@ui-sdk/web/date-picker');

export type DatePickerSize = 'sm' | 'base';
export type DatePickerAppearance = 'default' | 'outlined' | 'filled';

/** A quick choice in the popup. In range mode `value` holds `start,end`. */
export interface DatePickerPreset {
  label: string;
  value: string;
  disabled?: boolean;
}

/** The ui-sdk Date Picker root, with the parts of its API this component uses. */
type UiDatePicker = HTMLElement & {
  value: unknown;
  open: boolean;
  month: string;
  unavailable: unknown;
  api?: { setOpen(open: boolean, options?: { reason?: string }): boolean; isOpen(): boolean; clear(options?: { reason?: string }): boolean; setValue(value: unknown): boolean };
};

const REQUIRED_MESSAGE = 'Choose a date.';
const BAD_INPUT_MESSAGE = 'Enter a valid date.';
const clearGlyph = svg`<path d="m7 7 10 10M17 7 7 17"/>`;

/**
 * A date field with a typed input and a calendar popup, on ui-sdk Date Picker. The field, the inputs, the
 * trigger, the popup and the calendar all render in this element's shadow root, because ui-sdk parts bind
 * to their root through DOM ancestry. ui-sdk owns parsing typed dates in the locale's order, the APG date
 * picker dialog (focus into the grid on open, back to the trigger on pick or Escape), the date grid keys,
 * positioning and dismissal.
 *
 * Values are ISO dates. In `single` mode `value` is one date; in `range` mode it is `start,end`, and it
 * changes once both ends are valid. Setting `value` from script fires no event. A person's pick, a committed
 * typed date (Enter or leaving the input), a preset or Clear fires one `input` and one `change`.
 *
 * The control is form associated. The ui-sdk root cannot see a form outside this shadow root, so this
 * host owns the form value, validity, reset and state restore. `name` submits the ISO date; in range mode it
 * submits both ends under `name`, or under `start-name` and `end-name`. Text that is not a date, or a date
 * that cannot be picked, is bad input and blocks submit.
 *
 * Presets: pass `presets` as data, or `sp-date-picker-preset` children (hidden carriers whose `value` and
 * text the picker reads). They render beside the calendar and close the popup when chosen.
 *
 * @fires input - The value changed through the person. Bubbles and composes. Read `value`.
 * @fires change - Same moment as `input`. Bubbles and composes.
 * @fires sp-open-change - The popup opened or closed. `detail` is `{ open, reason }`.
 * @slot - `sp-date-picker-preset` children.
 * @slot label - Rich visible label, instead of the `label` property.
 * @slot description - Rich helper text, instead of the `description` property.
 * @slot error - Rich error text, instead of the `error` property.
 * @csspart label - The visible label.
 * @csspart field - The field frame.
 * @csspart input - The date input, or the start input of a range.
 * @csspart input-end - The end input of a range.
 * @csspart trigger - The button that opens the calendar.
 * @csspart clear - The clear button.
 * @csspart description - The helper text.
 * @csspart error - The error text.
 * @csspart content - The popup.
 * @csspart presets - The preset list.
 * @csspart preset - A preset button.
 * @csspart calendar - The calendar in the popup. Its header, grid, weekday and day parts are exposed too.
 */
export class SpDatePicker extends LitElement {
  static formAssociated = true;
  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true };
  static override styles = datePickerStyles;

  static override properties = {
    value: { attribute: false, noAccessor: true },
    defaultValue: { attribute: 'value' },
    mode: { reflect: true },
    name: { reflect: true },
    startName: { attribute: 'start-name' },
    endName: { attribute: 'end-name' },
    label: {},
    description: {},
    error: {},
    placeholder: {},
    startLabel: { attribute: 'start-label' },
    endLabel: { attribute: 'end-label' },
    size: { reflect: true },
    appearance: { reflect: true },
    min: { reflect: true },
    max: { reflect: true },
    unavailable: { converter: unavailableFromAttribute },
    weekStartsOn: { type: Number, attribute: 'week-starts-on' },
    weekdayFormat: { attribute: 'weekday-format' },
    locale: {},
    months: { type: Number, reflect: true },
    today: {},
    month: {},
    fixedWeeks: { type: Boolean, attribute: 'fixed-weeks' },
    presets: { attribute: false },
    presetsLabel: { attribute: 'presets-label' },
    disabled: { type: Boolean, reflect: true },
    readOnly: { type: Boolean, reflect: true, attribute: 'readonly' },
    required: { type: Boolean, reflect: true },
    invalid: { type: Boolean, reflect: true },
    open: { type: Boolean, reflect: true },
    clearable: { type: Boolean },
    closeOnSelect: { type: Boolean, attribute: 'close-on-select', converter: { fromAttribute: (v: string | null) => v !== 'false' } },
    ariaLabel: { attribute: 'aria-label' },
    triggerLabel: { attribute: 'trigger-label' },
    previousLabel: { attribute: 'previous-label' },
    nextLabel: { attribute: 'next-label' },
    side: { reflect: true },
    align: { reflect: true },
  };

  /** The value it starts with, and the one a form reset returns to. The `value` attribute. */
  declare defaultValue: string;
  /** `single` picks one date; `range` picks a start and an end, with an input for each. */
  declare mode: CalendarMode;
  declare name: string;
  /** In range mode, the name the start submits under. */
  declare startName: string;
  /** In range mode, the name the end submits under. */
  declare endName: string;
  declare label: string;
  declare description: string;
  declare error: string;
  /** Placeholder of a single input. Defaults to the locale's format, like MM/DD/YYYY. */
  declare placeholder: string;
  /** Name and placeholder of the start input of a range. */
  declare startLabel: string;
  /** Name and placeholder of the end input of a range. */
  declare endLabel: string;
  declare size: DatePickerSize;
  declare appearance: DatePickerAppearance;
  declare min: string | undefined;
  declare max: string | undefined;
  /** Dates that stay focusable but cannot be picked or typed. The attribute takes comma-separated dates. */
  declare unavailable: DateMatchers | undefined;
  declare weekStartsOn: number | undefined;
  declare weekdayFormat: CalendarWeekdayFormat;
  declare locale: string | undefined;
  /** How many months the popup shows side by side: 1 or 2. */
  declare months: number;
  declare today: string | undefined;
  /** The first month the calendar shows when it opens, like `2026-10`. Defaults to the selected month. */
  declare month: string;
  declare fixedWeeks: boolean;
  /** Quick choices beside the calendar. Wins over `sp-date-picker-preset` children when it has entries. */
  declare presets: DatePickerPreset[] | undefined;
  /** Accessible name of the preset group. */
  declare presetsLabel: string;
  declare disabled: boolean;
  /** The date can be seen and the calendar explored, but nothing changes. */
  declare readOnly: boolean;
  declare required: boolean;
  declare invalid: boolean;
  /** Whether the popup is open. */
  declare open: boolean;
  /** Shows a button that clears the value. */
  declare clearable: boolean;
  /** Whether picking a date, a range end or a preset closes the popup. Defaults to true. */
  declare closeOnSelect: boolean;
  declare ariaLabel: string | null;
  /** Accessible name of the trigger button. */
  declare triggerLabel: string;
  declare previousLabel: string;
  declare nextLabel: string;
  declare side: 'top' | 'bottom';
  declare align: 'start' | 'center' | 'end';

  readonly #internals: ElementInternals;
  #value = '';
  #dirty = false;
  #formDisabled = false;
  #customError = '';
  #showValidity = false;
  #badInput = false;
  #uiValueKey = '';
  #uiValue: string | [string, string] | null = null;
  #turn = new MonthTurn(() => this.#popup);
  #observer: MutationObserver | undefined;
  #rootObserver: MutationObserver | undefined;
  #stopAssociations: (() => void) | undefined;

  constructor() {
    super();
    this.#internals = this.attachInternals();
    this.defaultValue = '';
    this.mode = 'single';
    this.name = '';
    this.startName = '';
    this.endName = '';
    this.label = '';
    this.description = '';
    this.error = '';
    this.placeholder = '';
    this.startLabel = 'Start date';
    this.endLabel = 'End date';
    this.size = 'base';
    this.appearance = 'default';
    this.min = undefined;
    this.max = undefined;
    this.unavailable = undefined;
    this.weekStartsOn = undefined;
    this.weekdayFormat = 'short';
    this.locale = undefined;
    this.months = 1;
    this.today = undefined;
    this.month = '';
    this.fixedWeeks = false;
    this.presets = undefined;
    this.presetsLabel = 'Presets';
    this.disabled = false;
    this.readOnly = false;
    this.required = false;
    this.invalid = false;
    this.open = false;
    this.clearable = false;
    this.closeOnSelect = true;
    this.ariaLabel = null;
    this.triggerLabel = 'Choose date';
    this.previousLabel = 'Previous month';
    this.nextLabel = 'Next month';
    this.side = 'bottom';
    this.align = 'start';
    this.addEventListener('invalid', () => { this.#showValidity = true; this.requestUpdate(); });
    // An external `<label for>` clicks the host: focus the first input.
    this.addEventListener('click', event => {
      if (event.composedPath()[0] === this) setTimeout(() => { if (!event.defaultPrevented && !this.controlDisabled) this.input?.focus(); }, 0);
    });
  }

  /** The date input, or the start input of a range. */
  get input() { return this.renderRoot?.querySelector<HTMLInputElement>('.control') ?? null; }
  get #inputs() { return [...(this.renderRoot?.querySelectorAll<HTMLInputElement>('.control') ?? [])]; }
  get #ui() { return this.renderRoot?.querySelector<UiDatePicker>('ui-date-picker') ?? null; }
  get #popup() { return this.renderRoot?.querySelector<HTMLElement>('.popup') ?? null; }
  get controlDisabled() { return this.disabled || this.#formDisabled; }

  /** The selected value: an ISO date, `start,end` in range mode, or an empty string. */
  get value() { return this.#value; }
  set value(value: string) {
    const old = this.#value;
    this.#dirty = true;
    this.#value = formatValue(parseValue(this.mode, value));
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
    this.#value = formatValue(parseValue(this.mode, this.defaultValue));
    this.#showValidity = false;
    this.open = false;
    this.#resetInputs();
    this.requestUpdate();
    this.#sync();
  }
  formStateRestoreCallback(state: string | File | FormData | null) {
    if (typeof state === 'string') this.value = state;
  }

  show() { if (!this.controlDisabled) this.open = true; }
  hide() { this.open = false; }

  override connectedCallback() {
    super.connectedCallback();
    this.#observer ??= new MutationObserver(() => this.requestUpdate());
    this.#observer.observe(this, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['value', 'disabled', 'hidden', 'inert', 'slot'] });
    this.#stopAssociations = watchLabelAssociations(this, () => this.#a11y());
  }
  override disconnectedCallback() {
    this.#observer?.disconnect();
    this.#rootObserver?.disconnect();
    this.#stopAssociations?.();
    this.#stopAssociations = undefined;
    this.open = false;
    super.disconnectedCallback();
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    if ((changed.has('defaultValue') || changed.has('mode')) && !this.#dirty) this.#value = formatValue(parseValue(this.mode, this.defaultValue));
    else if (changed.has('mode')) this.#value = formatValue(parseValue(this.mode, this.#value));
    if (this.controlDisabled) this.open = false;
  }
  protected override firstUpdated() {
    // Typing fires the inner input's composed `input` events. The host reports a value only when ui-sdk
    // commits one, so those stay inside.
    this.renderRoot.querySelector('.field')?.addEventListener('input', event => event.stopPropagation());
    if (inBrowser) void customElements.whenDefined('ui-date-picker').then(() => requestAnimationFrame(() => this.#sync()));
  }
  protected override updated(changed: PropertyValues<this>) {
    const ui = this.#ui;
    if (ui) {
      if (!this.#rootObserver) {
        this.#rootObserver = new MutationObserver(() => { this.#sync(); this.requestUpdate(); });
        this.#rootObserver.observe(ui, { attributes: true, attributeFilter: ['data-invalid'] });
      }
      if (changed.has('unavailable')) ui.unavailable = this.unavailable ?? [];
      if (changed.has('month') && /^\d{4}-\d{2}$/.test(this.month ?? '') && ui.month !== this.month) ui.month = this.month;
      if (changed.has('open') && ui.open !== this.open) ui.open = this.open;
    }
    this.#sync();
  }
  protected override async getUpdateComplete() {
    let done = await super.getUpdateComplete();
    while (this.isUpdatePending) done = await super.getUpdateComplete();
    if (inBrowser) {
      await customElements.whenDefined('ui-date-picker');
      done = await super.getUpdateComplete();
    }
    return done;
  }

  // ---- model ----------------------------------------------------------------------------------------

  #hasSlot(name: string) { return [...this.children].some(el => el.getAttribute('slot') === name); }
  #slotText(name: string) { return [...this.children].filter(el => el.getAttribute('slot') === name).map(accessibleLabelText).join(' ').trim(); }
  #errorText() { return this.error?.trim() || this.#slotText('error'); }

  get #presetList(): DatePickerPreset[] {
    if (this.presets?.length) return this.presets;
    return [...this.querySelectorAll('sp-date-picker-preset')]
      .filter(el => !el.closest('[hidden], [inert]') && !el.hasAttribute('slot'))
      .map(el => ({ label: (el.textContent ?? '').replace(/\s+/g, ' ').trim() || (el.getAttribute('value') ?? ''), value: el.getAttribute('value') ?? '', disabled: el.hasAttribute('disabled') }));
  }

  get #valueForUi() {
    const key = `${this.mode}|${this.#value}`;
    if (key !== this.#uiValueKey) { this.#uiValueKey = key; this.#uiValue = parseValue(this.mode, this.#value); }
    return this.#uiValue;
  }

  /** Puts typed text that never became a date back to the value's text, as a form reset does to an input. */
  #resetInputs() {
    const ui = this.#ui;
    if (!ui) return;
    const target = parseValue(this.mode, this.#value);
    this.#uiValueKey = '';
    // Only Clear drops the draft text ui-sdk keeps for an input that holds no date.
    if (ui.hasAttribute('data-invalid')) ui.api?.clear();
    ui.value = target;
  }

  // ---- form and a11y ----------------------------------------------------------------------------------

  #sync() {
    const input = this.input;
    if (!input) return;
    const ui = this.#ui;
    this.#badInput = !!ui?.hasAttribute('data-invalid');
    const parsed = parseValue(this.mode, this.#value);
    const error = this.#errorText() || this.#customError;
    const missing = this.required && !parsed && !this.#badInput;
    const off = this.controlDisabled || this.readOnly;
    const old = this.#internals.validity.valid;
    const oldMessage = this.#internals.validationMessage;
    let form: string | FormData | null = null;
    if (!this.controlDisabled && parsed) {
      if (Array.isArray(parsed)) {
        const data = new FormData();
        const startName = this.startName || this.name, endName = this.endName || this.name;
        if (startName) data.append(startName, parsed[0]);
        if (endName) data.append(endName, parsed[1]);
        form = [...data.keys()].length ? data : null;
      } else if (this.name) form = parsed;
    }
    this.#internals.setFormValue(form, this.#value);
    this.#internals.setValidity(
      off ? {} : { valueMissing: missing, badInput: this.#badInput, customError: !!error },
      off ? '' : error || (this.#badInput ? BAD_INPUT_MESSAGE : missing ? REQUIRED_MESSAGE : ''),
      input,
    );
    this.#a11y();
    // Without a placeholder, a single input shows the locale's format, like MM/DD/YYYY.
    const format = this.renderRoot.querySelector('.hint')?.textContent?.trim();
    if (this.mode !== 'range' && !this.placeholder && format && input.placeholder !== format) input.placeholder = format;
    if (this.#showValidity && (old !== this.#internals.validity.valid || oldMessage !== this.#internals.validationMessage)) this.requestUpdate();
  }

  #ids(ids: string) {
    const root = this.getRootNode();
    return root instanceof Document || root instanceof ShadowRoot ? (ids ?? '').trim().split(/\s+/).map(id => root.getElementById(id)).filter((el): el is HTMLElement => !!el) : [];
  }
  /** The field's name: the local label, else `aria-label`, else an associated `<label for>`. */
  #fieldName() {
    const local = this.label?.trim() || this.#slotText('label');
    if (local) return local;
    if (this.ariaLabel?.trim()) return this.ariaLabel.trim();
    return [...this.#internals.labels].filter((el): el is Element => el instanceof Element).map(accessibleLabelText).join(' ').trim();
  }
  #a11y() {
    const inputs = this.#inputs;
    if (!inputs.length) return;
    const name = this.#fieldName();
    const range = this.mode === 'range';
    inputs.forEach((input, index) => {
      const own = range ? (index === 0 ? this.startLabel : this.endLabel) : '';
      const full = [name, own].filter(Boolean).join(', ');
      if (full) input.setAttribute('aria-label', full);
      else input.removeAttribute('aria-label');
    });
  }

  // ---- ui-sdk events ----------------------------------------------------------------------------------

  #onValueChange = (event: Event) => {
    const { value, reason } = (event as CustomEvent<UiDetail>).detail;
    if (reason === 'imperative' || reason === 'reset' || reason === 'restore') return;
    if (this.controlDisabled || this.readOnly) { event.preventDefault(); return; }
    const next = formatValue(value);
    if (next === this.#value) return;
    this.#dirty = true;
    this.#value = next;
    this.#uiValueKey = `${this.mode}|${next}`;
    this.#uiValue = parseValue(this.mode, next);
    this.requestUpdate('value');
    this.#sync();
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  };
  #onOpenChange = (event: Event) => {
    const { value, reason } = (event as CustomEvent<UiDetail<boolean>>).detail;
    if (value && this.controlDisabled) { event.preventDefault(); return; }
    if (this.open === value) return;
    this.open = value;
    this.dispatchEvent(new CustomEvent('sp-open-change', { detail: { open: value, reason }, bubbles: true, composed: true }));
  };
  #onMonthChange = (event: Event) => {
    const detail = (event as CustomEvent<UiDetail<string>>).detail;
    if (detail.reason !== 'imperative') this.#turn.handle(detail);
  };
  #onLabelPress = () => { if (!this.controlDisabled) this.input?.focus(); };
  #onSlotChange = () => this.requestUpdate();

  // ---- render ------------------------------------------------------------------------------------------

  override render() {
    const range = this.mode === 'range';
    const hasLabel = !!this.label?.trim() || this.#hasSlot('label');
    const hasDescription = !!this.description?.trim() || this.#hasSlot('description');
    const message = this.#errorText() || (this.#showValidity ? this.validationMessage : '');
    const hasError = !!message || this.#hasSlot('error');
    const invalid = this.invalid || !!this.#errorText() || (this.#showValidity && !this.validity.valid);
    const off = this.controlDisabled;
    const months = Math.max(1, Math.min(2, Math.floor(this.months) || 1));
    const presets = this.#presetList;
    const parsed = this.#valueForUi;
    const start = Array.isArray(parsed) ? parsed[0] : parsed;
    const describedBy = ['hint', hasDescription ? 'description' : '', hasError ? 'error' : ''].filter(Boolean).join(' ');
    const input = (end: boolean) => html`<ui-date-picker-input class="input" ?end=${end}><input class="control" part=${end ? 'input-end' : 'input'} id=${end ? 'input-end' : 'input'}
        autocomplete="off" size=${range ? 10 : nothing} placeholder=${range ? (end ? this.endLabel : this.startLabel) : this.placeholder || nothing}
        aria-describedby=${describedBy} aria-invalid=${invalid ? 'true' : nothing} ?required=${this.required} /></ui-date-picker-input>`;
    return html`<ui-date-picker class="root" mode=${range ? 'range' : 'single'} .value=${parsed}
        default-month=${/^\d{4}-\d{2}$/.test(this.month ?? '') ? this.month : start ? start.slice(0, 7) : nothing}
        min=${this.min || nothing} max=${this.max || nothing} today=${this.today || nothing} locale=${this.locale || nothing}
        week-starts-on=${this.weekStartsOn ?? nothing} weekday-format=${this.weekdayFormat || 'short'} months=${months}
        ?fixed-weeks=${this.fixedWeeks} ?disabled=${off} ?read-only=${this.readOnly} close-on-select=${this.closeOnSelect ? 'true' : 'false'}
        @valuechange=${this.#onValueChange} @openchange=${this.#onOpenChange} @monthchange=${this.#onMonthChange}>
      <div class="label" part="label" ?hidden=${!hasLabel} @click=${this.#onLabelPress}><slot name="label" @slotchange=${this.#onSlotChange}>${this.label}</slot>${this.required ? html`<span aria-hidden="true">*</span>` : nothing}</div>
      <div class="field" part="field" id="anchor" data-mode=${range ? 'range' : 'single'} data-size=${this.size} data-appearance=${this.appearance} ?data-disabled=${off} ?data-readonly=${this.readOnly} ?data-invalid=${invalid && !off}>
        ${input(false)}
        ${range ? html`<span class="separator" aria-hidden="true">–</span>${input(true)}` : nothing}
        <span class="end">
          ${this.clearable ? html`<ui-date-picker-clear><button class="clear" part="clear" type="button" aria-label="Clear date" ?disabled=${off || this.readOnly}>${glyph(clearGlyph)}</button></ui-date-picker-clear>` : nothing}
          <ui-date-picker-trigger><button class="trigger" part="trigger" type="button" aria-label=${this.triggerLabel} ?disabled=${off}>${glyph(calendarGlyph)}</button></ui-date-picker-trigger>
        </span>
      </div>
      <ui-date-picker-hint class="hint" id="hint"></ui-date-picker-hint>
      <div id="description" part="description" class="message" ?hidden=${!hasDescription}><slot name="description" @slotchange=${this.#onSlotChange}>${this.description}</slot></div>
      <div id="error" part="error" class="message error" aria-live="polite" ?hidden=${!hasError}><slot name="error" @slotchange=${this.#onSlotChange}>${message}</slot></div>
      <ui-date-picker-content class="popup" part="content" anchor="#anchor" side=${this.side} align=${this.align} side-offset="4" collision-padding="8">
        <div class="panel">
          <div class="presets" part="presets" role="group" aria-label=${this.presetsLabel} ?hidden=${!presets.length}>
            ${presets.map(p => html`<ui-date-picker-preset class="preset-part" value=${p.value}><button class="preset" part="preset" type="button" ?disabled=${!!p.disabled}>${p.label}</button></ui-date-picker-preset>`)}
          </div>
          <div class="calendar" part="calendar">${renderCalendarBody(months, { previous: this.previousLabel, next: this.nextLabel })}</div>
        </div>
      </ui-date-picker-content>
      <slot hidden @slotchange=${this.#onSlotChange}></slot>
    </ui-date-picker>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-date-picker': SpDatePicker;
  }
}
