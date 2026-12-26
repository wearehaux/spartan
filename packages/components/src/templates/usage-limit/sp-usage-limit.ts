import { LitElement, html, nothing, type PropertyValues } from 'lit';
import '../../components/alert/define.js';
import '../../components/badge/define.js';
import '../../components/button/define.js';
import '../../components/card/define.js';
import '../../components/meter/define.js';
import '../../components/slider/define.js';
import type { BadgeTone } from '../../components/badge/sp-badge.js';
import { durationMs, easing, prefersReducedMotion, tween } from '../stat-cards/analytics-motion.js';
import { usageLimitStyles } from './sp-usage-limit.styles.js';

export type UsageLimitStatus = 'within' | 'forecast-over' | 'over';
export interface UsageLimitChangeDetail { cap: number }
export interface UsageLimitSaveDetail { cap: number; previous: number }

/** A scale ceiling with room above the largest figure, rounded to 1, 2 or 5 times a power of ten. */
export function scaleCeiling(...values: number[]): number {
  const top = Math.max(1, ...values.filter(Number.isFinite)) * 1.25;
  const mag = 10 ** Math.floor(Math.log10(top));
  return [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= top)!;
}

/**
 * Usage limit: spend so far this month against a budget cap. A meter shows the spend, a dashed marker the
 * month-end forecast and a solid marker the cap. Dragging the cap (Slider) updates the forecast message and
 * the warning at once; Save emits the new cap. The element never fetches or persists anything itself.
 *
 * The status is derived: `within` when the forecast stays under the cap, `forecast-over` when the forecast
 * passes it (a warning expands), `over` when the spend already passed it (a danger alert expands). It is
 * reflected as the `status` attribute and always said in words, never by color alone.
 *
 * Motion: the warning expands with grid rows (0fr to 1fr) and fades. The cap marker follows a drag or a key
 * press directly; Reset glides it back. With `animate`, or `play()`, the spend rolls up from zero and the
 * markers fade in one after another. Reduced motion keeps only fades.
 *
 * @fires sp-usage-limit-input - The draft cap changed while dragging or with keys. `detail: { cap }`.
 * @fires sp-usage-limit-save - Save was activated. `detail: { cap, previous }`. Cancelable: call `preventDefault()` to keep `cap` unchanged (for example while a request runs, then set `cap` yourself).
 * @slot heading - Rich title, instead of `heading`.
 * @slot description - Rich supporting text, instead of `description`.
 * @slot footer - Replaces the default Reset and Save actions.
 * @csspart card @csspart figures @csspart spend @csspart scale @csspart meter @csspart forecast-marker @csspart cap-marker
 * @csspart legend @csspart slider @csspart notice @csspart actions @csspart status
 */
export class SpUsageLimit extends LitElement {
  static override styles = usageLimitStyles;

  static override properties = {
    spend: { type: Number, reflect: true },
    forecast: { type: Number, reflect: true },
    cap: { type: Number, reflect: true },
    max: { type: Number, reflect: true },
    step: { type: Number, reflect: true },
    currency: { reflect: true },
    locale: {},
    readonly: { type: Boolean, reflect: true },
    heading: {},
    description: {},
    status: { reflect: true },
    animated: { type: Boolean, reflect: true, attribute: 'animate' },
    _draft: { state: true },
    _spendShown: { state: true },
    _saved: { state: true },
  };

  /** Spend so far this period. */
  declare spend: number;
  /** Projected spend at the end of the period. */
  declare forecast: number;
  /** The saved cap. The slider edits a draft until Save. */
  declare cap: number;
  /** The top of the scale and the slider. `0` picks a round number above the largest figure. */
  declare max: number;
  /** Slider step. */
  declare step: number;
  /** ISO 4217 currency code for every amount. */
  declare currency: string;
  declare locale: string;
  /** Shows the cap without letting it change: the slider is read only and there is no Save. */
  declare readonly: boolean;
  declare heading: string;
  declare description: string;
  /** Derived, read only: `within`, `forecast-over` or `over`. */
  declare status: UsageLimitStatus;
  /** The `animate` attribute: plays the entrance once on first render. */
  declare animated: boolean;
  declare _draft: number;
  declare _spendShown: number | null;
  declare _saved: string;

  #cancel: (() => void) | undefined;
  #enterTimer = 0;
  #last: { title: string; text: string; tone: 'danger' | 'warning' } | undefined;

  constructor() {
    super();
    this.spend = 0; this.forecast = 0; this.cap = 0; this.max = 0; this.step = 50;
    this.currency = 'USD'; this.locale = ''; this.readonly = false;
    this.heading = 'Monthly usage'; this.description = '';
    this.status = 'within'; this.animated = false;
    this._draft = NaN; this._spendShown = null; this._saved = '';
  }

  override disconnectedCallback() { this.#cancel?.(); clearTimeout(this.#enterTimer); super.disconnectedCallback(); }

  /** The cap being edited. Equal to `cap` until the slider moves. */
  get draft() { return Number.isFinite(this._draft) ? this._draft : this.cap; }
  get dirty() { return this.draft !== this.cap; }
  get scaleMax() { return this.max > 0 ? this.max : scaleCeiling(this.spend, this.forecast, this.cap); }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('cap')) this._draft = NaN;
    const cap = this.draft;
    this.status = this.spend >= cap && cap > 0 ? 'over' : this.forecast > cap ? 'forecast-over' : 'within';
    // The meter's own band, from the same thresholds, so the legend key matches the fill.
    this.dataset.band = this.spend > cap ? 'critical' : this.spend >= cap * 0.8 ? 'suboptimal' : 'optimal';
  }

  protected override firstUpdated() { if (this.animated) this.play(); }

  /** Replays the entrance: the spend rolls up from zero and the markers fade in. */
  play() {
    this.#cancel?.();
    const reduced = prefersReducedMotion();
    this.removeAttribute('data-entering'); void this.offsetWidth;
    this.setAttribute('data-entering', reduced ? 'fade' : '');
    if (reduced) this._spendShown = null;
    else {
      const target = this.spend;
      this.#cancel = tween(durationMs(this, 'slow'), easing(this, 'standard'), p => { this._spendShown = p >= 1 ? null : target * p; });
    }
    clearTimeout(this.#enterTimer);
    this.#enterTimer = window.setTimeout(() => this.removeAttribute('data-entering'), durationMs(this, 'slow') * 2);
  }

  #money(value: number, compact = false) {
    try {
      return new Intl.NumberFormat(this.locale || undefined, { style: 'currency', currency: this.currency || 'USD', maximumFractionDigits: 0, ...(compact ? { notation: 'compact' } : {}) }).format(value);
    } catch { return String(Math.round(value)); }
  }

  // The band in words for assistive technology. bandLabels would also print it above the track, where the
  // markers need the space, so the words go into aria-valuetext through getValueLabel instead.
  // One closure per band: the meter recomputes aria-valuetext when the function changes, so a cap that moves
  // the band hands it a new one.
  #meterTexts = new Map(['optimal', 'suboptimal', 'critical'].map(band => [band,
    (_value: number, details: { formatted: string }) => `${details.formatted}, ${band === 'critical' ? 'over the limit' : band === 'suboptimal' ? 'near the limit' : 'within the limit'}`]));

  #onSlider = (event: Event) => {
    event.stopPropagation();
    const value = Number((event.target as HTMLElement & { value: number }).value);
    if (!Number.isFinite(value) || value === this.draft) return;
    this.setAttribute('data-instant', '');
    this._draft = value; this._saved = '';
    this.dispatchEvent(new CustomEvent<UsageLimitChangeDetail>('sp-usage-limit-input', { detail: { cap: value }, bubbles: true, composed: true }));
  };

  #reset = () => {
    // Reset is a pointer or Enter on a button, not a drag: the cap marker glides back.
    this.removeAttribute('data-instant');
    this._draft = NaN; this._saved = '';
  };

  #save = () => {
    const cap = this.draft, previous = this.cap;
    const event = new CustomEvent<UsageLimitSaveDetail>('sp-usage-limit-save', { detail: { cap, previous }, bubbles: true, composed: true, cancelable: true });
    if (!this.dispatchEvent(event)) return;
    this.cap = cap;
    this._saved = `Limit saved: ${this.#money(cap)} a month.`;
  };

  #message() {
    const cap = this.draft;
    if (this.status === 'over') return { title: 'You passed your limit', text: `Spend is ${this.#money(this.spend - cap)} over the ${this.#money(cap)} limit. Raise the limit to keep services running.` };
    if (this.status === 'forecast-over') {
      const pct = cap > 0 ? new Intl.NumberFormat(this.locale || undefined, { style: 'percent', maximumFractionDigits: 0 }).format((this.forecast - cap) / cap) : '';
      return { title: 'Forecast passes your limit', text: `At this pace you will spend ${this.#money(this.forecast)} this month, ${pct} over the limit.` };
    }
    return undefined;
  }

  override render() {
    const max = this.scaleMax, cap = this.draft;
    const pos = (v: number) => Math.max(0, Math.min(1, v / max));
    const tone: BadgeTone = this.status === 'over' ? 'danger' : this.status === 'forecast-over' ? 'warning' : 'success';
    const statusText = this.status === 'over' ? 'Over limit' : this.status === 'forecast-over' ? 'Forecast over limit' : 'On track';
    const message = this.#message();
    // The last message stays rendered while the notice collapses, so it closes with its content.
    if (message) this.#last = { ...message, tone: this.status === 'over' ? 'danger' : 'warning' };
    const shown = this.#last;
    const spendText = this.#money(this._spendShown ?? this.spend);
    const hasFooter = !!this.querySelector('[slot="footer"]');
    return html`<sp-card class="card" part="card">
      <span slot="title"><slot name="heading">${this.heading}</slot></span>
      ${this.description || this.querySelector('[slot="description"]') ? html`<span slot="description"><slot name="description">${this.description}</slot></span>` : nothing}
      <sp-badge slot="action" class="status" part="status" tone=${tone} size="sm" dot>${statusText}</sp-badge>
      <div class="body">
        <div class="figures" part="figures">
          <span class="spend" part="spend" aria-hidden="true">${spendText}</span>
          <span class="sr">${this.#money(this.spend)} spent</span>
          <span class="of">of ${this.#money(cap)} limit</span>
        </div>
        <div class="scale" part="scale" style="--_spend:${pos(this.spend)};--_forecast:${pos(this.forecast)};--_cap:${pos(cap)}">
          <sp-meter class="meter" part="meter" size="lg" aria-label="Spend so far" value=${this.spend} min="0" max=${max}
            low=${cap * 0.8} high=${cap} optimum="0"
            .format=${{ style: 'currency', currency: this.currency || 'USD', maximumFractionDigits: 0 } as Intl.NumberFormatOptions}
            .getValueLabel=${this.#meterTexts.get(this.dataset.band ?? 'optimal')}></sp-meter>
          <span class="marker forecast" part="forecast-marker" aria-hidden="true"><span class="line"></span></span>
          <span class="marker cap" part="cap-marker" aria-hidden="true"><span class="line"></span></span>
        </div>
        <ul class="legend" part="legend" role="list">
          <li><span class="key key-spend" aria-hidden="true"></span>Spent <strong>${this.#money(this.spend)}</strong></li>
          <li><span class="key key-forecast" aria-hidden="true"></span>Forecast <strong>${this.#money(this.forecast)}</strong></li>
          <li><span class="key key-cap" aria-hidden="true"></span>Limit <strong>${this.#money(cap)}</strong></li>
        </ul>
        <sp-slider class="slider" part="slider" label="Monthly limit" show-value min="0" max=${max} step=${this.step}
          .value=${cap} ?readonly=${this.readonly}
          .format=${{ style: 'currency', currency: this.currency || 'USD', maximumFractionDigits: 0 } as Intl.NumberFormatOptions}
          description=${this.readonly ? 'Only workspace owners can change the limit.' : `Usage stops when spend reaches the limit. Up to ${this.#money(max)}.`}
          @input=${this.#onSlider} @change=${this.#onSlider}></sp-slider>
        <div class="notice" part="notice" ?data-open=${!!message}>
          <div class="notice-inner">
            ${shown ? html`<sp-alert tone=${shown.tone} alert-role=${message ? 'status' : 'none'} ?inert=${!message}>
              <span slot="title">${shown.title}</span>${shown.text}
            </sp-alert>` : nothing}
          </div>
        </div>
        <div class="sr" aria-live="polite">${this._saved}</div>
      </div>
      ${this.readonly ? nothing : html`<div slot="footer" class="actions" part="actions">
        <slot name="footer">${hasFooter ? nothing : html`
          <sp-button variant="ghost" ?disabled=${!this.dirty} @click=${this.#reset}>Reset</sp-button>
          <sp-button variant="primary" ?disabled=${!this.dirty} @click=${this.#save}>Save limit</sp-button>`}</slot>
      </div>`}
    </sp-card>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-usage-limit': SpUsageLimit;
  }
}
