import { LitElement, css, html, nothing, svg, type PropertyValues, type TemplateResult } from 'lit';
import { stepperStyles } from './sp-stepper.styles.js';

export type StepperOrientation = 'horizontal' | 'vertical';
export type StepperLabelPlacement = 'below' | 'inline';
export type StepperSize = 'sm' | 'md';
/** The status a step shows. `complete`, `current` and `upcoming` are derived from `current`; `error` is explicit. */
export type StepStatus = 'complete' | 'current' | 'upcoming' | 'error';
/** The statuses a step can set itself, overriding the derived one. */
export type StepOverride = 'complete' | 'upcoming' | 'error';

/** One step. Provide a list through `steps`, or as `<sp-step>` children. */
export interface StepItem {
  /** Unique id of the step. It is what `current` and `sp-step-change` use. */
  value: string;
  /** The step name. */
  label: string;
  /** A line of supporting text under the label. */
  description?: string;
  /** Overrides the status derived from `current`. Use `error` for a step that failed validation. */
  status?: StepOverride;
  /** Marks the step as skippable. It shows "Optional" and does not block a `linear` stepper. */
  optional?: boolean;
  /** The step cannot be chosen. It is dimmed and keeps its place in the list. */
  disabled?: boolean;
}

/** The words the stepper reads and shows. Replace them to translate it. */
export interface StepperLabels {
  /** Read after a completed step. */
  complete: string;
  /** Read after a step with an error. */
  error: string;
  /** Read after a step that has not started. */
  upcoming: string;
  /** Shown under the label of an optional step. */
  optional: string;
  /** The compact summary. `{current}` and `{total}` are replaced by the step number and the step count. */
  step: string;
}

export interface StepperChangeDetail {
  /** The current step's value, or `undefined` when every step is complete. */
  from: string | undefined;
  /** The step that was pressed. */
  to: string;
  fromIndex: number;
  toIndex: number;
  /** What asked for the change. Always `item-press`, the same reason ui-sdk uses for a pressed item. */
  reason: 'item-press';
}

const defaultLabels: StepperLabels = { complete: 'completed', error: 'has an error', upcoming: 'not started', optional: 'Optional', step: 'Step {current} of {total}' };

const check = svg`<path d="m5 12.5 4.5 4.5L19 7.5"/>`;
const alertGlyph = svg`<path d="M12 6.5v7"/><path d="M12 17.5h.01"/>`;

let uid = 0;

/**
 * Describes one step. It renders nothing by itself: `sp-stepper` reads its attributes and draws the
 * step in its own shadow root. Its content is not shown.
 *
 * @attr value - Unique id of the step. Defaults to its position.
 * @attr label - The step name.
 * @attr description - Supporting text under the label.
 * @attr status - `complete`, `upcoming` or `error`. Overrides the status derived from `current`.
 * @attr optional - The step may be skipped.
 * @attr disabled - The step cannot be chosen.
 */
export class SpStep extends LitElement {
  static override styles = css`:host { display: none; }`;

  protected override render() { return nothing; }

  get value() { return this.getAttribute('value') ?? ''; }
  set value(next: string) { this.setAttribute('value', next); }
  get label() { return this.getAttribute('label') ?? ''; }
  set label(next: string) { this.setAttribute('label', next); }
  get description() { return this.getAttribute('description') ?? ''; }
  set description(next: string) { this.setAttribute('description', next); }
  get status() { return this.getAttribute('status') ?? ''; }
  set status(next: string) { this.setAttribute('status', next); }
  get optional() { return this.hasAttribute('optional'); }
  set optional(next: boolean) { this.toggleAttribute('optional', Boolean(next)); }
  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(next: boolean) { this.toggleAttribute('disabled', Boolean(next)); }
}

/**
 * A progress indicator and navigator for a flow with an ordered set of steps: onboarding, checkout,
 * a multi-step form, a setup wizard. It shows where the person is and which steps are done, and when
 * `clickable` it lets them go back to a step, or to any reachable step. It does not hold the content of
 * a step: your page shows that, and the stepper only reports where the person wants to go.
 *
 * ui-sdk has no stepper, and its guidance for building one asks for a list of buttons with one tab stop,
 * which needs a custom element, a roving focus controller and its own keys. This is plain Lit instead,
 * with the same contract in a simpler form: a `nav` that holds an ordered list, one `li` per step, and
 * `aria-current="step"` on the current one. Each pressable step is a native `button`, so every one is a
 * tab stop and Enter and Space press it. There is no arrow key model: this is a short list of
 * navigation controls, not a composite widget.
 *
 * Provide steps as `steps` (data) or as `<sp-step value label>` children. `steps` wins when both exist.
 *
 * `current` is a step's `value`, or a zero-based index when no value matches, so `current="1"` is the
 * second step. An index past the last step marks every step complete. Statuses derive from it: earlier
 * steps are complete, the step itself is current, later steps are upcoming. A step's `status` overrides
 * that: set `error` on a step that failed, or `complete` on a step the person finished out of order.
 *
 * Selection is uncontrolled by default. A pressed step fires the cancelable, bubbling `sp-step-change`
 * and then sets `current`. Call `preventDefault()` to keep the current step, which is how to validate
 * before moving: cancel, check the form, then set `current` yourself. Setting `current` never fires.
 *
 * When `linear` is set, a step is reachable only up to the first step that is not complete. A step
 * marked `optional` does not block, unless it has an error. An unreachable step is `aria-disabled`: it
 * stays in the tab order so it can be found, and pressing it does nothing. Because statuses derive from
 * `current`, going back with a press marks the later steps upcoming. To keep them reachable, give the
 * steps already finished `status: 'complete'`.
 *
 * `compact` is for a narrow space: it draws only the indicators and connectors and names the step in a
 * line below ("Step 2 of 4  Payment"). Every label stays readable to assistive technology. Compact
 * applies to the horizontal layout only.
 *
 * Pair it with a form by keeping one form per step, a Back and a Next button, and the step in your own
 * state: Next validates, then sets `current`; a failed validation sets `status: 'error'` on the step.
 * Give the form region focus or a heading after a change, so screen reader users land in the new step.
 *
 * @fires sp-step-change - A person pressed a step. `detail` is `{ from, to, fromIndex, toIndex, reason }`. Cancelable.
 * @slot - `<sp-step>` children (carriers that are read, never drawn).
 * @csspart base - The `nav` element.
 * @csspart list - The ordered list.
 * @csspart item - A step's list item.
 * @csspart step - The pressable button, or the plain block of a step that cannot be pressed.
 * @csspart indicator - The number, check or error glyph.
 * @csspart label - The step name.
 * @csspart description - Supporting text under the name.
 * @csspart connector - The line to the next step.
 * @csspart summary - The compact "Step 2 of 4" line.
 */
export class SpStepper extends LitElement {
  static override styles = stepperStyles;

  static override properties = {
    current: { reflect: true },
    orientation: { reflect: true },
    labelPlacement: { attribute: 'label-placement', reflect: true },
    size: { reflect: true },
    linear: { type: Boolean, reflect: true },
    clickable: { type: Boolean, reflect: true },
    compact: { type: Boolean, reflect: true },
    label: {},
    steps: { attribute: false },
    labels: { attribute: false },
    _childSteps: { state: true },
  };

  /** The current step: a step `value`, or a zero-based index. Empty is the first step. */
  declare current: string | number;
  /** `horizontal` lays steps in a row; `vertical` stacks them and always puts the label beside the indicator. */
  declare orientation: StepperOrientation;
  /** Horizontal only. `inline` puts the label beside the indicator; `below` centers it under. */
  declare labelPlacement: StepperLabelPlacement;
  /** Indicator size and type scale. */
  declare size: StepperSize;
  /** Stops a person from jumping past the first step that is not complete. Only matters with `clickable`. */
  declare linear: boolean;
  /** Makes reachable steps buttons that fire `sp-step-change`. Without it the stepper only shows progress. */
  declare clickable: boolean;
  /** Draws indicators only, with a "Step 2 of 4" summary, for a narrow space. Horizontal only. */
  declare compact: boolean;
  /** Accessible name of the `nav`. Required when more than one stepper is on the page. */
  declare label: string;
  /** The steps as data. Takes precedence over `<sp-step>` children. */
  declare steps: StepItem[] | undefined;
  /** Replaces the status words and summary text. Missing keys keep their English default. */
  declare labels: Partial<StepperLabels> | undefined;
  declare _childSteps: StepItem[];

  #observer: MutationObserver | undefined;
  #id = `sp-stepper-${++uid}`;
  #items: StepItem[] = [];
  #statuses: StepStatus[] = [];
  #index = 0;
  #block = Number.POSITIVE_INFINITY;

  constructor() {
    super();
    this.current = '';
    this.orientation = 'horizontal';
    this.labelPlacement = 'inline';
    this.size = 'md';
    this.linear = false;
    this.clickable = false;
    this.compact = false;
    this.label = 'Progress';
    this.steps = undefined;
    this.labels = undefined;
    this._childSteps = [];
  }

  /** Zero-based index of the current step. It is the step count when every step is complete. */
  get currentIndex() { return this.#index; }
  /** The `value` of the current step, or an empty string when every step is complete. */
  get currentValue() { return this.#items[this.#index]?.value ?? ''; }
  /** The status each step shows, in order. */
  get statuses(): readonly StepStatus[] { return this.#statuses; }

  /** Moves focus to the first pressable step. A stepper that is not `clickable` has none. */
  override focus(options?: FocusOptions) {
    this.renderRoot?.querySelector<HTMLElement>('button.step')?.focus(options);
  }

  override connectedCallback() {
    super.connectedCallback();
    this.#readChildren();
    this.#observer ??= new MutationObserver(() => this.#readChildren());
    this.#observer.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ['value', 'label', 'description', 'status', 'optional', 'disabled'] });
  }

  override disconnectedCallback() {
    this.#observer?.disconnect();
    super.disconnectedCallback();
  }

  #readChildren() {
    const next: StepItem[] = [];
    [...this.children].forEach((child, index) => {
      if (child.localName !== 'sp-step') return;
      const status = child.getAttribute('status');
      next.push({
        value: child.getAttribute('value') ?? String(index),
        label: child.getAttribute('label') ?? child.getAttribute('value') ?? String(index + 1),
        description: child.getAttribute('description') ?? undefined,
        status: status === 'complete' || status === 'upcoming' || status === 'error' ? status : undefined,
        optional: child.hasAttribute('optional'),
        disabled: child.hasAttribute('disabled'),
      });
    });
    if (JSON.stringify(next) !== JSON.stringify(this._childSteps)) this._childSteps = next;
  }

  /** Resolves `current` to an index: a matching value first, then a whole number. Anything else is the first step. */
  #resolveIndex(items: StepItem[]) {
    const raw = this.current;
    if (raw === '' || raw == null) return 0;
    const key = String(raw);
    const byValue = items.findIndex(item => item.value === key);
    if (byValue >= 0) return byValue;
    return /^\d+$/.test(key) ? Number(key) : 0;
  }

  protected override willUpdate(_changed: PropertyValues<this>) {
    const items = this.steps?.length ? this.steps : this._childSteps;
    const index = this.#resolveIndex(items);
    const statuses = items.map<StepStatus>((item, i) => item.status ?? (i < index ? 'complete' : i === index ? 'current' : 'upcoming'));
    // Steps up to the first one that is not complete can be reached. An optional step does not block, an error does.
    const block = statuses.findIndex((status, i) => (status !== 'complete' && !items[i].optional) || status === 'error');
    this.#items = items;
    this.#statuses = statuses;
    this.#index = index;
    this.#block = block < 0 ? Number.POSITIVE_INFINITY : block;
  }

  #locked(index: number) {
    return Boolean(this.#items[index]?.disabled) || (this.linear && index > this.#block);
  }

  #press(index: number) {
    if (this.#locked(index) || index === this.#index) return;
    const to = this.#items[index];
    const from = this.#items[this.#index];
    const announced = new CustomEvent<StepperChangeDetail>('sp-step-change', {
      detail: { from: from?.value, to: to.value, fromIndex: from ? this.#index : -1, toIndex: index, reason: 'item-press' },
      bubbles: true, composed: true, cancelable: true,
    });
    // The pressed button is replaced by the non-interactive current step, so keep a keyboard user's place:
    // move focus onto the new current step (programmatic only, it is not a tab stop).
    const hadFocus = Boolean(this.renderRoot?.querySelector('button.step:focus'));
    if (this.dispatchEvent(announced)) {
      this.current = to.value;
      if (hadFocus) void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLElement>('li[aria-current="step"] .step')?.focus());
    }
  }

  #statusWord(status: StepStatus, words: StepperLabels) {
    // The current step is announced by aria-current, so it gets no extra word.
    return status === 'complete' ? words.complete : status === 'error' ? words.error : status === 'upcoming' ? words.upcoming : '';
  }

  #glyph(status: StepStatus, index: number): TemplateResult | number {
    if (status === 'complete') return html`<svg viewBox="0 0 24 24" stroke-width="2" aria-hidden="true">${check}</svg>`;
    if (status === 'error') return html`<svg viewBox="0 0 24 24" stroke-width="2" aria-hidden="true">${alertGlyph}</svg>`;
    return index + 1;
  }

  #renderItem(item: StepItem, index: number, words: StepperLabels) {
    const status = this.#statuses[index];
    const isCurrent = index === this.#index;
    const locked = this.#locked(index);
    const pressable = this.clickable && !isCurrent;
    const word = this.#statusWord(status, words);
    const id = `${this.#id}-${index}`;
    const hasDescription = Boolean(item.description);
    const content = html`
      <span class="indicator" part="indicator" aria-hidden="true">${this.#glyph(status, index)}</span>
      <span class="text">
        <span class="label" part="label" id=${`${id}-label`}>${item.label}</span>
        ${word ? html`<span class="vh" id=${`${id}-status`}>, ${word}</span>` : nothing}
        ${item.optional ? html`<span class="meta" id=${`${id}-optional`}>${words.optional}</span>` : nothing}
        ${hasDescription ? html`<span class="description" part="description" id=${`${id}-description`}>${item.description}</span>` : nothing}
      </span>`;
    const name = [`${id}-label`, word ? `${id}-status` : '', item.optional ? `${id}-optional` : ''].filter(Boolean).join(' ');
    return html`
      <li part="item" data-status=${status} data-value=${item.value} ?data-locked=${item.disabled || (pressable && locked)} ?data-optional=${item.optional} aria-current=${isCurrent ? 'step' : nothing}>
        ${pressable
          ? html`<button type="button" class="step" part="step" aria-labelledby=${name} aria-describedby=${hasDescription ? `${id}-description` : nothing} aria-disabled=${locked ? 'true' : nothing} @click=${() => this.#press(index)}>${content}</button>`
          : html`<div class="step" part="step" tabindex=${isCurrent && this.clickable ? '-1' : nothing}>${content}</div>`}
        ${index < this.#items.length - 1 ? html`<span class="connector" part="connector" aria-hidden="true"></span>` : nothing}
      </li>`;
  }

  override render() {
    const words: StepperLabels = { ...defaultLabels, ...this.labels };
    const items = this.#items;
    const compact = this.compact && this.orientation !== 'vertical';
    const current = items[this.#index];
    const summary = compact && current
      ? words.step.replace('{current}', String(this.#index + 1)).replace('{total}', String(items.length))
      : '';
    return html`
      <nav part="base" aria-label=${this.label || nothing}>
        <ol part="list">${items.map((item, index) => this.#renderItem(item, index, words))}</ol>
        ${summary ? html`<p class="summary" part="summary" aria-hidden="true"><span class="count">${summary}</span><span class="name">${current.label}</span></p>` : nothing}
      </nav>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-stepper': SpStepper;
    'sp-step': SpStep;
  }
}
