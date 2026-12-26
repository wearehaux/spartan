import { LitElement, html, nothing, type PropertyValues } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { inBrowser } from '../shared/ui-sdk.js';
import { meterStyles } from './sp-meter.styles.js';

if (inBrowser) void import('@ui-sdk/web/meter');

export type MeterBand = 'optimal' | 'suboptimal' | 'critical';
export type MeterSize = 'sm' | 'md' | 'lg';
export type MeterFormat = Intl.NumberFormatOptions | ((value: number) => string);
export type MeterBandLabels = Partial<Record<MeterBand, string>>;
export interface MeterValueDetails { formatted: string; percent: number | null; min: number; max: number }
export type MeterValueLabel = (value: number, details: MeterValueDetails) => string;

type MeterElement = HTMLElement & { format?: MeterFormat; getValueLabel?: MeterValueLabel };

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/**
 * Meter: a measurement inside a known range, such as storage used, a seat count or a quota. Use
 * Progress for a task that is working toward completion.
 *
 * The whole `ui-meter` tree is rendered in this shadow root, because ui-sdk parts bind to their
 * owner through DOM ancestry, which cannot cross shadow roots. ui-sdk owns the `meter` role,
 * `aria-valuemin`, `aria-valuemax`, `aria-valuenow` and `aria-valuetext`.
 *
 * `low`, `high` and `optimum` split the range into three regions and choose the band the way the
 * native meter element does. The band is `optimal` when the value is in the optimum's region,
 * `suboptimal` when it is one region away, and `critical` when it is in the opposite region.
 * Defaults: `low` is `min`, `high` is `max`, `optimum` is the midpoint. For a quota where less is
 * better, set `optimum` to `min`, for example `low="60" high="85" optimum="0"`.
 * Bands draw as the success, warning and danger roles, and a critical band also draws stripes. Name
 * each band with `bandLabels` so the state is also text, visible and in `aria-valuetext`.
 *
 * An accessible name is required: set `label`, fill the `label` slot, or set `aria-label`.
 *
 * @slot label - Rich label content. The `label` property is the text alternative.
 * @slot description - Helper text under the bar. It describes the meter.
 * @csspart root @csspart header @csspart label @csspart value @csspart band @csspart track @csspart indicator @csspart description
 */
export class SpMeter extends LitElement {
  static override styles = meterStyles;
  static override properties = {
    value: { type: Number, reflect: true },
    min: { type: Number, reflect: true },
    max: { type: Number, reflect: true },
    low: { type: Number, reflect: true },
    high: { type: Number, reflect: true },
    optimum: { type: Number, reflect: true },
    size: { reflect: true },
    band: { reflect: true },
    label: {},
    description: {},
    showValue: { type: Boolean, attribute: 'show-value', reflect: true },
    format: { attribute: false },
    locale: {},
    getValueLabel: { attribute: false },
    bandLabels: { attribute: false },
    ariaLabel: { attribute: 'aria-label' },
  };

  declare value: number;
  declare min: number;
  declare max: number;
  /** Upper edge of the low region. Defaults to `min`. */
  declare low: number | undefined;
  /** Lower edge of the high region. Defaults to `max`. */
  declare high: number | undefined;
  /** The best value. Its region is the optimal one. Defaults to the midpoint of the range. */
  declare optimum: number | undefined;
  declare size: MeterSize;
  /** Derived from the value, `low`, `high` and `optimum`. Read only. */
  declare band: MeterBand;
  declare label: string;
  declare description: string;
  declare showValue: boolean;
  declare format: MeterFormat | undefined;
  declare locale: string;
  /** Text screen readers announce instead of the formatted value. `bandLabels` text is appended to it. */
  declare getValueLabel: MeterValueLabel | undefined;
  /** Text for each band, shown beside the value and appended to `aria-valuetext`. */
  declare bandLabels: MeterBandLabels | undefined;
  declare ariaLabel: string | null;

  #observer?: MutationObserver;
  #valueLabel: MeterValueLabel | undefined;
  #labelText: string | undefined;
  #labelCustom: MeterValueLabel | undefined;
  #valueLabelReady = false;

  constructor() {
    super();
    this.value = 0; this.min = 0; this.max = 100; this.low = undefined; this.high = undefined; this.optimum = undefined;
    this.size = 'md'; this.band = 'optimal'; this.label = ''; this.description = ''; this.showValue = false;
    this.format = undefined; this.locale = ''; this.getValueLabel = undefined; this.bandLabels = undefined; this.ariaLabel = null;
  }

  override connectedCallback() {
    super.connectedCallback();
    this.#observer ??= new MutationObserver(() => this.requestUpdate());
    this.#observer.observe(this, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['slot'] });
    if (inBrowser) void customElements.whenDefined('ui-meter').then(() => this.requestUpdate());
  }
  override disconnectedCallback() { this.#observer?.disconnect(); super.disconnectedCallback(); }
  protected override async getUpdateComplete(): Promise<boolean> {
    let done = await super.getUpdateComplete(); while (this.isUpdatePending) done = await super.getUpdateComplete(); return done;
  }

  /** The band the native meter would report, from the three regions. */
  #bandOf(): MeterBand {
    const min = Number.isFinite(this.min) ? this.min : 0;
    const max = Number.isFinite(this.max) && this.max > min ? this.max : min;
    const low = clamp(Number.isFinite(this.low as number) ? (this.low as number) : min, min, max);
    const high = clamp(Number.isFinite(this.high as number) ? (this.high as number) : max, low, max);
    const optimum = clamp(Number.isFinite(this.optimum as number) ? (this.optimum as number) : (min + max) / 2, min, max);
    const value = clamp(Number.isFinite(this.value) ? this.value : min, min, max);
    const region = (n: number) => (n < low ? 0 : n > high ? 2 : 1);
    const distance = Math.abs(region(value) - region(optimum));
    return distance === 0 ? 'optimal' : distance === 1 ? 'suboptimal' : 'critical';
  }

  protected override willUpdate(_changed: PropertyValues<this>) {
    const band = this.#bandOf();
    this.band = band;
    // A new closure only when its inputs change, so ui-sdk recomputes aria-valuetext exactly then.
    const text = this.bandLabels?.[band]?.trim() || undefined; const custom = this.getValueLabel;
    if (text === this.#labelText && custom === this.#labelCustom && this.#valueLabelReady) return;
    this.#labelText = text; this.#labelCustom = custom; this.#valueLabelReady = true;
    this.#valueLabel = text || custom
      ? (value, details) => { const base = custom ? custom(value, details) : details.formatted; return text ? `${base}, ${text}` : base; }
      : undefined;
  }

  /** Format and the screen reader label are properties on the ui-sdk element, set once it is defined. */
  protected override updated() {
    const root = this.renderRoot?.querySelector<MeterElement>('ui-meter');
    if (!root || !customElements.get('ui-meter')) return;
    if (root.format !== this.format) root.format = this.format;
    if (root.getValueLabel !== this.#valueLabel) root.getValueLabel = this.#valueLabel;
  }

  #hasSlot(name: string) { return [...this.children].some(el => el.getAttribute('slot') === name); }
  #onSlot = () => this.requestUpdate();

  override render() {
    const hasLabel = !!this.label?.trim() || this.#hasSlot('label');
    const hasDescription = !!this.description?.trim() || this.#hasSlot('description');
    const bandText = this.bandLabels?.[this.band]?.trim();
    const label = hasLabel ? html`<ui-meter-label class="label" part="label"><slot name="label" @slotchange=${this.#onSlot}>${this.label}</slot></ui-meter-label>` : nothing;
    const value = this.showValue ? html`<ui-meter-value class="value" part="value"></ui-meter-value>` : nothing;
    const status = bandText ? html`<span class="band" part="band" data-band=${this.band}>${bandText}</span>` : nothing;
    return html`<ui-meter part="root" value=${Number.isFinite(this.value) ? this.value : this.min} min=${this.min} max=${this.max}
      locale=${ifDefined(this.locale || undefined)} aria-label=${ifDefined(this.ariaLabel?.trim() || undefined)}
      aria-describedby=${ifDefined(hasDescription ? 'description' : undefined)}>
      <div class="header" part="header" ?hidden=${!hasLabel && !this.showValue && !bandText}>${label}<span class="end">${value}${status}</span></div>
      <ui-meter-track class="track" part="track"><ui-meter-indicator class="indicator" part="indicator"></ui-meter-indicator></ui-meter-track>
      <div class="description" id="description" part="description" ?hidden=${!hasDescription}><slot name="description" @slotchange=${this.#onSlot}>${this.description}</slot></div>
    </ui-meter>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-meter': SpMeter;
  }
}
