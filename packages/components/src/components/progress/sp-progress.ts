import { LitElement, html, nothing, type PropertyValues } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { inBrowser } from '../shared/ui-sdk.js';
import { progressStyles } from './sp-progress.styles.js';

if (inBrowser) void import('@ui-sdk/web/progress');

export type ProgressShape = 'linear' | 'circular';
export type ProgressSize = 'sm' | 'md' | 'lg';
export type ProgressTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'current';
export type ProgressStatus = 'indeterminate' | 'progressing' | 'complete';
export type ProgressFormat = Intl.NumberFormatOptions | ((value: number) => string);
export interface ProgressValueDetails { formatted: string; percent: number | null; min: number; max: number }
export type ProgressValueLabel = (value: number | null, details: ProgressValueDetails) => string;

type ProgressElement = HTMLElement & { format?: ProgressFormat; getValueLabel?: ProgressValueLabel };

/**
 * Progress: how far a task has come, or that it is under way when how far is unknown.
 *
 * The whole `ui-progress` tree is rendered in this shadow root, because ui-sdk parts bind to their
 * owner through DOM ancestry, which cannot cross shadow roots. ui-sdk owns the `progressbar` role,
 * `aria-valuemin`, `aria-valuemax`, `aria-valuenow` and `aria-valuetext`. The host owns the layout,
 * the circular shape and the slots. Progress shows a reading and fires no events.
 *
 * Determinate shows `value` between `min` and `max`. Leave `value` out, or set `indeterminate`, when
 * the amount of work is unknown: there is no `aria-valuenow`, and the bar sweeps (a ring turns).
 * Under `prefers-reduced-motion` nothing moves and unknown progress is a still stripe pattern.
 *
 * An accessible name is required: set `label`, fill the `label` slot, or set `aria-label` when no
 * visible label is wanted (a ring inside a button, for example). The visible value reads
 * `Intl.NumberFormat` output from `format` (a percent of the range by default, or a unit, or a
 * function) and `locale`. Use `getValueLabel` when screen readers need more than the visible text,
 * such as "3 of 12 files, 25%".
 *
 * `tone="current"` draws in the surrounding text color, which is the setting for a ring in a button.
 * Do not rely on color: the label or description must say what a warning or danger tone means.
 *
 * @slot label - Rich label content. The `label` property is the text alternative.
 * @slot value - Replaces the visible value text, for example "3 of 12 files". Pair it with `getValueLabel`.
 * @slot description - Helper text under the bar or beside the ring. It describes the progressbar.
 * @csspart root - The `ui-progress` element, which has the progressbar role.
 * @csspart header - Linear only: the row of label and value.
 * @csspart label @csspart value @csspart track @csspart indicator @csspart description
 * @csspart ring - Circular only: the box that holds the track and the centered value.
 * @cssprop --progress-size - Circular diameter, overriding the size role.
 */
export class SpProgress extends LitElement {
  static override styles = progressStyles;
  static override properties = {
    value: { type: Number, reflect: true },
    min: { type: Number, reflect: true },
    max: { type: Number, reflect: true },
    indeterminate: { type: Boolean, reflect: true },
    shape: { reflect: true },
    size: { reflect: true },
    tone: { reflect: true },
    striped: { type: Boolean, reflect: true },
    animated: { type: Boolean, reflect: true },
    status: { reflect: true, attribute: 'status' },
    label: {},
    description: {},
    showValue: { type: Boolean, attribute: 'show-value', reflect: true },
    format: { attribute: false },
    locale: {},
    getValueLabel: { attribute: false },
    ariaLabel: { attribute: 'aria-label' },
  };

  /** How far the task has come, between `min` and `max`. Absent, null or not a number means unknown. */
  declare value: number | null | undefined;
  declare min: number;
  declare max: number;
  /** Forces the unknown state whatever `value` holds. */
  declare indeterminate: boolean;
  declare shape: ProgressShape;
  declare size: ProgressSize;
  declare tone: ProgressTone;
  /** Draws diagonal stripes on the fill, a non-color cue. */
  declare striped: boolean;
  /** Moves the stripes while the task is under way. Stops under reduced motion. Implies `striped`. */
  declare animated: boolean;
  /** Derived: `indeterminate`, `progressing`, or `complete` once `value` reaches `max`. Read only. */
  declare status: ProgressStatus;
  declare label: string;
  declare description: string;
  declare showValue: boolean;
  /** `Intl.NumberFormat` options or a function. A percent style reads the position within the range. */
  declare format: ProgressFormat | undefined;
  declare locale: string;
  declare getValueLabel: ProgressValueLabel | undefined;
  declare ariaLabel: string | null;

  #observer?: MutationObserver;

  constructor() {
    super();
    this.value = undefined; this.min = 0; this.max = 100; this.indeterminate = false;
    this.shape = 'linear'; this.size = 'md'; this.tone = 'primary'; this.striped = false; this.animated = false;
    this.status = 'indeterminate'; this.label = ''; this.description = ''; this.showValue = false;
    this.format = undefined; this.locale = ''; this.getValueLabel = undefined; this.ariaLabel = null;
  }

  /** The reading ui-sdk sees: null while unknown. */
  get #reading(): number | null {
    if (this.indeterminate || this.value === null || this.value === undefined) return null;
    const n = Number(this.value);
    return Number.isFinite(n) ? n : null;
  }

  override connectedCallback() {
    super.connectedCallback();
    this.#observer ??= new MutationObserver(() => this.requestUpdate());
    this.#observer.observe(this, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['slot'] });
    if (inBrowser) void customElements.whenDefined('ui-progress').then(() => this.requestUpdate());
  }
  override disconnectedCallback() { this.#observer?.disconnect(); super.disconnectedCallback(); }
  protected override async getUpdateComplete(): Promise<boolean> {
    let done = await super.getUpdateComplete(); while (this.isUpdatePending) done = await super.getUpdateComplete(); return done;
  }

  protected override willUpdate(_changed: PropertyValues<this>) {
    const reading = this.#reading;
    const top = Number.isFinite(this.max) ? this.max : 100;
    this.status = reading === null ? 'indeterminate' : reading >= top ? 'complete' : 'progressing';
  }

  /** Format and the screen reader label are properties on the ui-sdk element, set once it is defined. */
  protected override updated() {
    const root = this.renderRoot?.querySelector<ProgressElement>('ui-progress');
    if (!root || !customElements.get('ui-progress')) return;
    if (root.format !== this.format) root.format = this.format;
    if (root.getValueLabel !== this.getValueLabel) root.getValueLabel = this.getValueLabel;
  }

  #hasSlot(name: string) { return [...this.children].some(el => el.getAttribute('slot') === name); }
  #onSlot = () => this.requestUpdate();

  override render() {
    const circular = this.shape === 'circular';
    const reading = this.#reading;
    const hasLabel = !!this.label?.trim() || this.#hasSlot('label');
    const hasDescription = !!this.description?.trim() || this.#hasSlot('description');
    const customValue = this.#hasSlot('value');
    const label = hasLabel ? html`<ui-progress-label class="label" part="label"><slot name="label" @slotchange=${this.#onSlot}>${this.label}</slot></ui-progress-label>` : nothing;
    const value = this.showValue
      ? (customValue
        ? html`<ui-progress-value class="value" part="value"><slot name="value" @slotchange=${this.#onSlot}></slot></ui-progress-value>`
        : html`<ui-progress-value class="value" part="value"></ui-progress-value>`)
      : nothing;
    const description = html`<div class="description" id="description" part="description" ?hidden=${!hasDescription}><slot name="description" @slotchange=${this.#onSlot}>${this.description}</slot></div>`;
    const track = html`<ui-progress-track class="track" part="track"><ui-progress-indicator class="indicator" part="indicator"></ui-progress-indicator></ui-progress-track>`;
    return html`<ui-progress part="root" min=${this.min} max=${this.max} value=${ifDefined(reading ?? undefined)}
      locale=${ifDefined(this.locale || undefined)} aria-label=${ifDefined(this.ariaLabel?.trim() || undefined)}
      aria-describedby=${ifDefined(hasDescription ? 'description' : undefined)}>${circular
        ? html`<div class="ring" part="ring">${track}${value}</div>
          ${hasLabel || hasDescription ? html`<div class="text">${label}${description}</div>` : nothing}`
        : html`<div class="header" part="header" ?hidden=${!hasLabel && !this.showValue}>${label}${value}</div>${track}${description}`
      }</ui-progress>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-progress': SpProgress;
  }
}
