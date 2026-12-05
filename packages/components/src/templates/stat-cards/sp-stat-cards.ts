import { LitElement, html, nothing, svg, type PropertyValues } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import '../../components/card/define.js';
import '../../components/badge/define.js';
import '../../components/progress/define.js';
import '../../components/segmented-control/define.js';
import type { BadgeTone } from '../../components/badge/sp-badge.js';
import { durationMs, easing, jsonConverter, lerp, prefersReducedMotion, resample, tween } from './analytics-motion.js';
import { statCardsStyles } from './sp-stat-cards.styles.js';

export type StatCardsVariant = 'default' | 'compact' | 'target';
export type StatDirection = 'up' | 'down' | 'flat';

/** One headline metric in one period. Metrics keep their `id` across periods so a switch can roll them. */
export interface StatMetric {
  /** Stable identity across periods. */
  id: string;
  /** Sentence-case label, no trailing colon. */
  label: string;
  /** The value for the period. */
  value: number;
  /** The value of the comparison period. The delta badge is computed from it. Omit for no badge. */
  previous?: number;
  /** Points for the sparkline, oldest first. Omit for no sparkline. */
  trend?: number[];
  /** The goal for the With target variant. */
  target?: number;
  /** `Intl.NumberFormat` options for the value and the target, for example a currency or a unit. */
  format?: Intl.NumberFormatOptions;
  /** Which direction is good news. `down` suits churn, latency or cost. Default `up`. */
  better?: 'up' | 'down';
}

/** One period of the switch: its option and its metrics. */
export interface StatPeriod {
  /** The option value, for example `7d`. */
  value: string;
  /** The option text, for example `7d`. */
  label: string;
  /** Names the comparison for the delta, for example `vs previous 7 days`. */
  comparison?: string;
  metrics: StatMetric[];
}

export interface StatCardsPeriodChangeDetail { period: string; previous: string }

/** The number of points every sparkline is resampled to, so any two periods can morph into each other. */
const SPARK_POINTS = 32;
/** Below this relative change the delta reads as flat. */
const FLAT = 0.0005;

type Shown = { value: number; trend: number[] };

const arrow = (direction: StatDirection) => direction === 'flat'
  ? svg`<path d="M3 8h10" />`
  : direction === 'up' ? svg`<path d="M8 13V3M4 7l4-4 4 4" />` : svg`<path d="M8 3v10M4 9l4 4 4-4" />`;

/**
 * Stat cards: a row of two to four headline metrics, each with a formatted value, a delta badge against the
 * comparison period and a sparkline. A period switch (Segmented Control) swaps the dataset: values roll to the
 * new numbers and sparklines morph, and a second switch mid-roll continues from where the first one is. A
 * switch made with the keyboard is instant.
 *
 * With `animate`, or when `play()` is called, the cards enter one after another, sparklines draw in and the
 * values roll up from zero. Without it nothing moves on load. Reduced motion keeps only short fades.
 *
 * Give the data with the `periods` property or as a JSON `periods` attribute. The element never fetches.
 *
 * @fires sp-stat-cards-period-change - The user picked another period. `detail: { period, previous }`. Bubbles and composes.
 * @slot heading - Rich heading, instead of the `heading` property.
 * @slot actions - Controls after the period switch, such as an export button.
 * @csspart base @csspart header @csspart heading @csspart period @csspart grid @csspart card @csspart label
 * @csspart value @csspart delta @csspart comparison @csspart sparkline @csspart target
 */
export class SpStatCards extends LitElement {
  static override styles = statCardsStyles;

  static override properties = {
    periods: { converter: jsonConverter<StatPeriod[]>(() => []) },
    period: { reflect: true },
    variant: { reflect: true },
    animated: { type: Boolean, reflect: true, attribute: 'animate' },
    heading: {},
    periodLabel: { attribute: 'period-label' },
    locale: {},
    _shown: { state: true },
    _sparkSize: { state: true },
  };

  /** Every period with its metrics. The JSON `periods` attribute sets it too. */
  declare periods: StatPeriod[];
  /** The value of the shown period. Defaults to the first one. Setting it from script rolls without an event. */
  declare period: string;
  /** `default` (value, delta, sparkline), `compact` (no sparklines) or `target` (progress to a goal). */
  declare variant: StatCardsVariant;
  /** The `animate` attribute: plays the entrance once when the element first renders. (`animate` itself is the Web Animations method.) */
  declare animated: boolean;
  /** Visible heading above the cards. */
  declare heading: string;
  /** Accessible name of the period switch. */
  declare periodLabel: string;
  /** Locale for number formatting. Defaults to the document's. */
  declare locale: string;
  declare _shown: Map<string, Shown>;
  declare _sparkSize: { width: number; height: number };

  #cancel: (() => void) | undefined;
  #viaKeyboard = false;
  #entering = false;
  #resize: ResizeObserver | undefined;
  #enterTimer = 0;

  constructor() {
    super();
    this.periods = [];
    this.period = '';
    this.variant = 'default';
    this.animated = false;
    this.heading = '';
    this.periodLabel = 'Period';
    this.locale = '';
    this._shown = new Map();
    this._sparkSize = { width: 0, height: 0 };
  }

  override connectedCallback() {
    super.connectedCallback();
    if (typeof ResizeObserver === 'function') {
      this.#resize ??= new ResizeObserver(entries => {
        const box = entries[0]?.contentRect; if (!box) return;
        const width = Math.round(box.width), height = Math.round(box.height);
        if (width !== this._sparkSize.width || height !== this._sparkSize.height) this._sparkSize = { width, height };
      });
    }
  }

  override disconnectedCallback() {
    this.#cancel?.(); this.#resize?.disconnect(); clearTimeout(this.#enterTimer);
    super.disconnectedCallback();
  }

  /** The period that is shown: `period` when it exists, otherwise the first. */
  get current(): StatPeriod | undefined {
    return this.periods.find(p => p.value === this.period) ?? this.periods[0];
  }

  /** Replays the entrance: staggered cards, sparklines drawing in and values rolling up from zero. */
  play() {
    const period = this.current; if (!period) return;
    this.#cancel?.();
    const reduced = prefersReducedMotion();
    this.#entering = true;
    this.removeAttribute('data-entering');
    // A reflow between removing and adding restarts the CSS keyframes when play() is called again.
    void this.offsetWidth;
    this.setAttribute('data-entering', reduced ? 'fade' : '');
    clearTimeout(this.#enterTimer);
    const done = () => { this.removeAttribute('data-entering'); this.#entering = false; };
    if (reduced) { this._shown = this.#targets(period); this.#enterTimer = window.setTimeout(done, durationMs(this, 'base') + 50); return; }
    // Each value rolls up with its own card: it starts when that card has faded in (fast after its stagger slot)
    // and runs slow, so the cards count up one after another instead of all at once behind finished cards.
    const to = this.#targets(period), ids = [...to.keys()].slice(0, 4);
    const stagger = durationMs(this, 'instant') * 0.6, lead = durationMs(this, 'fast'), ms = durationMs(this, 'slow');
    const total = lead + stagger * (ids.length - 1) + ms;
    const ease = easing(this, 'emphasized');
    this._shown = new Map([...to].map(([id, t]) => [id, { value: 0, trend: t.trend }]));
    this.#cancel = tween(total, t => t, t => {
      const elapsed = t * total;
      this._shown = new Map([...to].map(([id, target]) => {
        const k = Math.max(0, ids.indexOf(id));
        const p = ease(Math.min(1, Math.max(0, (elapsed - lead - k * stagger) / ms)));
        return [id, { value: lerp(0, target.value, p), trend: target.trend }];
      }));
    });
    this.#enterTimer = window.setTimeout(done, total + 50);
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (!this.period && this.periods.length) this.period = this.periods[0].value;
    if ((changed.has('periods') || changed.has('period')) && this.hasUpdated && !this.#entering) {
      const period = this.current; if (period) this.#roll(new Map(this._shown), period, this.#instant() ? 0 : durationMs(this, 'slow'));
    }
    if (!this.hasUpdated && this.current && !this._shown.size) this._shown = this.#targets(this.current);
  }

  protected override firstUpdated() {
    if (this.animated) this.play();
  }

  protected override updated() {
    const spark = this.renderRoot.querySelector('.spark');
    if (spark && this.#resize) { this.#resize.disconnect(); this.#resize.observe(spark); }
  }

  #instant() { return this.#viaKeyboard || prefersReducedMotion(); }

  #targets(period: StatPeriod) {
    return new Map(period.metrics.map(m => [m.id, { value: m.value, trend: resample(m.trend ?? [], SPARK_POINTS) }]));
  }

  /** Rolls every value and sparkline from `from` to the period's numbers. A metric new to the set starts at its target. */
  #roll(from: Map<string, Shown>, period: StatPeriod, ms: number, delay = 0) {
    this.#cancel?.();
    const to = this.#targets(period);
    const start = new Map([...to].map(([id, t]) => [id, from.get(id) ?? t]));
    if (ms <= 0) {
      this._shown = to;
      // Reduced motion and keyboard switches change at once; a short fade still marks the change.
      if (prefersReducedMotion() && this.hasUpdated) for (const el of this.renderRoot.querySelectorAll<HTMLElement>('.value, .spark'))
        el.animate?.([{ opacity: 0.4 }, { opacity: 1 }], { duration: durationMs(this, 'fast'), easing: 'linear' });
      return;
    }
    const ease = easing(this, 'standard');
    this.#cancel = tween(ms, ease, p => {
      this._shown = new Map([...to].map(([id, t]) => {
        const s = start.get(id)!;
        return [id, { value: lerp(s.value, t.value, p), trend: t.trend.map((y, i) => lerp(s.trend[i] ?? y, y, p)) }];
      }));
    }, delay);
  }

  #format(metric: StatMetric, value: number) {
    const options = metric.format ?? { maximumFractionDigits: 0 };
    try { return new Intl.NumberFormat(this.locale || undefined, options).format(value); } catch { return String(Math.round(value)); }
  }

  #delta(metric: StatMetric): { direction: StatDirection; tone: BadgeTone; text: string; words: string } | undefined {
    if (metric.previous === undefined || !Number.isFinite(metric.previous)) return undefined;
    const change = metric.previous === 0 ? (metric.value === 0 ? 0 : 1) : (metric.value - metric.previous) / Math.abs(metric.previous);
    const direction: StatDirection = Math.abs(change) < FLAT ? 'flat' : change > 0 ? 'up' : 'down';
    const good = (metric.better ?? 'up') === direction;
    const tone: BadgeTone = direction === 'flat' ? 'neutral' : good ? 'success' : 'danger';
    const fmt = new Intl.NumberFormat(this.locale || undefined, { style: 'percent', maximumFractionDigits: 1, signDisplay: 'exceptZero' });
    const text = fmt.format(direction === 'flat' ? 0 : change);
    const words = direction === 'flat' ? 'No change' : `${direction === 'up' ? 'Up' : 'Down'} ${new Intl.NumberFormat(this.locale || undefined, { style: 'percent', maximumFractionDigits: 1 }).format(Math.abs(change))}`;
    return { direction, tone, text, words };
  }

  #onKey = (event: KeyboardEvent) => { if (event.key !== 'Tab') this.#viaKeyboard = true; };
  #onPointer = () => { this.#viaKeyboard = false; };
  #onPeriod = (event: Event) => {
    event.stopPropagation();
    const next = (event.target as HTMLElement & { value: string | null }).value;
    if (!next || next === this.period) return;
    const previous = this.period;
    this.period = next;
    this.dispatchEvent(new CustomEvent<StatCardsPeriodChangeDetail>('sp-stat-cards-period-change', { detail: { period: next, previous }, bubbles: true, composed: true }));
  };

  #sparkline(metric: StatMetric, trend: number[]) {
    const { width, height } = this._sparkSize;
    if (!metric.trend?.length) return nothing;
    const w = width || 100, h = height || 32, pad = 2;
    const all = metric.trend.concat(trend);
    const lo = Math.min(...all), hi = Math.max(...all), span = hi - lo || 1;
    const pts = trend.map((y, i) => [(i / (trend.length - 1)) * w, pad + (1 - (y - lo) / span) * (h - pad * 2)]);
    const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
    const area = `${line}L${w} ${h}L0 ${h}Z`;
    return html`<svg class="spark" part="sparkline" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path class="spark-area" d=${area}></path>
      <path class="spark-line" d=${line} pathLength="1"></path>
    </svg>`;
  }

  #card(metric: StatMetric, index: number, period: StatPeriod) {
    const shown = this._shown.get(metric.id) ?? { value: metric.value, trend: resample(metric.trend ?? [], SPARK_POINTS) };
    const delta = this.#delta(metric);
    const final = this.#format(metric, metric.value);
    const comparison = period.comparison ?? '';
    const showTarget = this.variant === 'target' && metric.target !== undefined && metric.target > 0;
    return html`<li class="item" style="--_i:${index}">
      <sp-card class="card" part="card" size="sm">
        <div class="content">
          <span class="label" part="label">${metric.label}</span>
          <div class="figure">
            <span class="value" part="value" aria-hidden="true">${this.#format(metric, shown.value)}</span>
            <span class="sr">${final}</span>
            ${delta ? html`<sp-badge class="delta" part="delta" size="sm" tone=${delta.tone} data-direction=${delta.direction}>
              <svg slot="start" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${arrow(delta.direction)}</svg>
              <span aria-hidden="true">${delta.text}</span><span class="sr">${delta.words}${comparison ? ` ${comparison}` : ''}</span>
            </sp-badge>` : nothing}
          </div>
          ${delta && comparison ? html`<span class="comparison" part="comparison" aria-hidden="true">${comparison}</span>` : nothing}
          ${showTarget ? html`<sp-progress class="target" part="target" size="sm" tone=${metric.value >= metric.target! ? 'success' : 'primary'}
              value=${Math.min(100, (metric.value / metric.target!) * 100)} max="100" show-value
              label=${`Goal ${this.#format(metric, metric.target!)}`}
              .format=${{ style: 'percent', maximumFractionDigits: 0 } as Intl.NumberFormatOptions}
              .getValueLabel=${(v: number | null) => `${Math.round(v ?? 0)}% of the ${this.#format(metric, metric.target!)} goal`}></sp-progress>` : nothing}
          ${this.variant === 'default' ? this.#sparkline(metric, shown.trend) : nothing}
        </div>
      </sp-card>
    </li>`;
  }

  override render() {
    const period = this.current;
    const headingId = 'heading';
    return html`<section class="base" part="base" aria-labelledby=${ifDefined(this.heading || this.querySelector('[slot="heading"]') ? headingId : undefined)}>
      <div class="header" part="header">
        <div class="heading" part="heading" id=${headingId}><slot name="heading">${this.heading}</slot></div>
        <div class="tools">
          ${this.periods.length > 1 ? html`<sp-segmented-control class="period" part="period" size="sm" aria-label=${this.periodLabel}
            .items=${this.periods.map(p => ({ value: p.value, label: p.label }))} .value=${period?.value ?? ''}
            @keydown=${{ handleEvent: this.#onKey, capture: true }} @pointerdown=${{ handleEvent: this.#onPointer, capture: true }} @change=${this.#onPeriod} @input=${(e: Event) => e.stopPropagation()}></sp-segmented-control>` : nothing}
          <slot name="actions"></slot>
        </div>
      </div>
      <ul class="grid" part="grid" role="list">${period?.metrics.slice(0, 4).map((m, i) => this.#card(m, i, period)) ?? nothing}</ul>
    </section>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-stat-cards': SpStatCards;
  }
}
