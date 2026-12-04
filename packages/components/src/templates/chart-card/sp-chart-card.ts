import { LitElement, html, nothing, svg, type PropertyValues } from 'lit';
import '../../components/card/define.js';
import '../../components/segmented-control/define.js';
import '../../components/toggle/define.js';
import { durationMs, jsonConverter, prefersReducedMotion } from '../stat-cards/analytics-motion.js';
import { chartCardStyles } from './sp-chart-card.styles.js';

export type ChartCardVariant = 'line' | 'area' | 'bars';
export type ChartSeriesKey = 'current' | 'comparison';

/** One x position: its label and the value of each series there. */
export interface ChartPoint {
  /** The x label, for example `Mar 4`. Shown on the axis, in the readout and in the data table. */
  label: string;
  /** The current series value. */
  current: number;
  /** The comparison series value at the same position. Omit when the range has no comparison. */
  comparison?: number;
}

/** One range of the switch and its points, oldest first. */
export interface ChartRange {
  value: string;
  label: string;
  points: ChartPoint[];
}

export interface ChartCardRangeChangeDetail { range: string; previous: string }
export interface ChartCardSeriesToggleDetail { series: ChartSeriesKey; visible: boolean }
export interface ChartCardInspectDetail { index: number | null; point: ChartPoint | null }

/** Bars are never thicker than this (px), so a wide card leaves air between the groups. */
const BAR_MAX = 24;
/** The surface gap between the two bars of a group (px). */
const BAR_GAP = 2;
const RADIUS = 4;

/** Clean tick values from zero: steps of 1, 2, 2.5 or 5 times a power of ten, four or five ticks. */
export function niceTicks(max: number): number[] {
  if (!(max > 0)) return [0, 1];
  const raw = max / 4, mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= raw)!;
  const top = Math.ceil(max / step - 1e-9) * step;
  return Array.from({ length: Math.round(top / step) + 1 }, (_, i) => Math.round(i * step * 1e6) / 1e6);
}

/** A bar with a 4px rounded data end and a square baseline. */
const barPath = (x: number, y: number, w: number, base: number) => {
  const h = base - y; if (h <= 0 || w <= 0) return '';
  const r = Math.min(RADIUS, w / 2, h);
  return `M${x} ${base}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${base}Z`;
};

/**
 * Chart card: a line chart of the current series against a dashed comparison series, in a Card with a range
 * switch and legend toggles. The SVG is hand written; there is no chart library.
 *
 * The plot is one focusable stop. Its accessible name summarizes the data, arrow keys move the inspected point
 * (Home and End jump to the ends, Escape clears), and every move is announced. A visually hidden table holds
 * every value, so nothing depends on hover. A pointer anywhere over the plot snaps the crosshair to the nearest
 * position. The time axis always runs left to right, also in right-to-left pages.
 *
 * Motion: legend toggles fade a series (interruptible transition); a range switch made with a pointer fades the
 * new marks in, and a keyboard switch is instant. With `animate`, or `play()`, the current line draws in, the
 * comparison and the area fade in and bars grow from the baseline one after another. Reduced motion keeps fades.
 *
 * @fires sp-chart-card-range-change - The user picked another range. `detail: { range, previous }`.
 * @fires sp-chart-card-series-toggle - A legend toggle showed or hid a series. `detail: { series, visible }`.
 * @fires sp-chart-card-inspect - The inspected point changed by pointer or keyboard. `detail: { index, point }`, both `null` when cleared.
 * @slot heading - Rich card title, instead of the `heading` property.
 * @slot description - Rich supporting text, instead of the `description` property.
 * @slot actions - Controls after the range switch.
 * @csspart card @csspart legend @csspart toggle @csspart plot @csspart svg @csspart grid @csspart axis
 * @csspart series-current @csspart series-comparison @csspart crosshair @csspart tooltip @csspart table
 */
export class SpChartCard extends LitElement {
  static override styles = chartCardStyles;

  static override properties = {
    ranges: { converter: jsonConverter<ChartRange[]>(() => []) },
    range: { reflect: true },
    variant: { reflect: true },
    heading: {},
    description: {},
    currentLabel: { attribute: 'current-label' },
    comparisonLabel: { attribute: 'comparison-label' },
    format: { converter: jsonConverter<Intl.NumberFormatOptions | undefined>(() => undefined) },
    locale: {},
    rangeLabel: { attribute: 'range-label' },
    animated: { type: Boolean, reflect: true, attribute: 'animate' },
    _hidden: { state: true },
    _active: { state: true },
    _size: { state: true },
  };

  /** Every range with its points. The JSON `ranges` attribute sets it too. */
  declare ranges: ChartRange[];
  /** The value of the shown range. Defaults to the first. */
  declare range: string;
  /** `line`, `area` (line with a wash under the current series) or `bars` (grouped columns). */
  declare variant: ChartCardVariant;
  declare heading: string;
  declare description: string;
  /** Legend and readout name of the current series. */
  declare currentLabel: string;
  /** Legend and readout name of the comparison series. */
  declare comparisonLabel: string;
  /** `Intl.NumberFormat` options for values. The JSON `format` attribute sets it too. */
  declare format: Intl.NumberFormatOptions | undefined;
  declare locale: string;
  /** Accessible name of the range switch. */
  declare rangeLabel: string;
  /** The `animate` attribute: plays the entrance once on first render. */
  declare animated: boolean;
  declare _hidden: Set<ChartSeriesKey>;
  declare _active: number | null;
  declare _size: { width: number; height: number };

  #resize: ResizeObserver | undefined;
  #viaKeyboard = false;
  #fade: Animation | undefined;
  #enterTimer = 0;
  #announce = '';

  constructor() {
    super();
    this.ranges = [];
    this.range = '';
    this.variant = 'line';
    this.heading = '';
    this.description = '';
    this.currentLabel = 'This period';
    this.comparisonLabel = 'Previous period';
    this.format = undefined;
    this.locale = '';
    this.rangeLabel = 'Range';
    this.animated = false;
    this._hidden = new Set();
    this._active = null;
    this._size = { width: 0, height: 0 };
  }

  override connectedCallback() {
    super.connectedCallback();
    if (typeof ResizeObserver === 'function') this.#resize ??= new ResizeObserver(entries => {
      const box = entries[0]?.contentRect; if (!box) return;
      const width = Math.round(box.width), height = Math.round(box.height);
      if (width !== this._size.width || height !== this._size.height) this._size = { width, height };
    });
  }

  override disconnectedCallback() { this.#resize?.disconnect(); clearTimeout(this.#enterTimer); super.disconnectedCallback(); }

  get current(): ChartRange | undefined { return this.ranges.find(r => r.value === this.range) ?? this.ranges[0]; }

  /** Replays the entrance. */
  play() {
    this.removeAttribute('data-entering');
    void this.offsetWidth;
    this.setAttribute('data-entering', prefersReducedMotion() ? 'fade' : '');
    clearTimeout(this.#enterTimer);
    this.#enterTimer = window.setTimeout(() => this.removeAttribute('data-entering'), durationMs(this, 'slow') * 2);
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (!this.range && this.ranges.length) this.range = this.ranges[0].value;
    if (changed.has('range') || changed.has('ranges')) {
      const n = this.current?.points.length ?? 0;
      if (this._active !== null && this._active >= n) this._active = n ? n - 1 : null;
    }
  }

  protected override firstUpdated() { if (this.animated) this.play(); }

  protected override updated(changed: PropertyValues<this>) {
    const plot = this.renderRoot.querySelector('.plot');
    if (plot && this.#resize) { this.#resize.disconnect(); this.#resize.observe(plot); }
    this.#placeTooltip();
    if (changed.has('range') && changed.get('range') && !this.#viaKeyboard && !prefersReducedMotion()) this.#fadeMarks();
  }

  #fadeMarks() {
    const marks = this.renderRoot.querySelector<SVGGElement>('.marks'); if (!marks?.animate) return;
    this.#fade?.cancel();
    this.#fade = marks.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }],
      { duration: durationMs(this, 'base'), easing: `cubic-bezier(${this.#bezier('emphasized')})` });
  }

  /** The curve token as cubic-bezier arguments, for Web Animations. */
  #bezier(curve: 'standard' | 'emphasized') {
    const cs = getComputedStyle(this);
    const v = ['x1', 'y1', 'x2', 'y2'].map(k => Number.parseFloat(cs.getPropertyValue(`--sp-motion-easing-${curve}-${k}`)));
    return v.every(Number.isFinite) ? v.join(', ') : '0.2, 0, 0, 1';
  }

  #fmt(value: number, options?: Intl.NumberFormatOptions) {
    try { return new Intl.NumberFormat(this.locale || undefined, options ?? this.format ?? { maximumFractionDigits: 0 }).format(value); }
    catch { return String(value); }
  }

  #tickFmt(value: number, top: number) {
    const base = this.format ?? {};
    return this.#fmt(value, top >= 10000 ? { ...base, notation: 'compact', maximumFractionDigits: 1, minimumFractionDigits: 0 } : base);
  }

  get #hasComparison() { return !!this.current?.points.some(p => p.comparison !== undefined); }

  /** Plot geometry for the measured size. */
  #geometry() {
    const points = this.current?.points ?? [];
    const width = this._size.width || 480, height = this._size.height || 200;
    const max = Math.max(0, ...points.flatMap(p => [p.current, p.comparison ?? 0]));
    const ticks = niceTicks(max), top = ticks[ticks.length - 1] || 1;
    const longest = Math.max(...ticks.map(t => this.#tickFmt(t, top).length));
    const left = Math.round(longest * 7.5 + 12), right = 8, topPad = 8, bottom = 24;
    const x0 = left, x1 = Math.max(left + 1, width - right), y0 = topPad, y1 = Math.max(topPad + 1, height - bottom);
    const n = points.length;
    const bars = this.variant === 'bars';
    const band = n ? (x1 - x0) / n : 0;
    const xAt = (i: number) => bars ? x0 + band * (i + 0.5) : n <= 1 ? (x0 + x1) / 2 : x0 + (i / (n - 1)) * (x1 - x0);
    const yAt = (v: number) => y1 - (v / top) * (y1 - y0);
    return { points, width, height, ticks, top, x0, x1, y0, y1, n, band, xAt, yAt };
  }

  #indexAt(clientX: number) {
    const plot = this.renderRoot.querySelector('.plot')!; const g = this.#geometry();
    if (!g.n) return null;
    const x = clientX - plot.getBoundingClientRect().left;
    const i = this.variant === 'bars' ? Math.floor((x - g.x0) / g.band) : Math.round(((x - g.x0) / (g.x1 - g.x0)) * (g.n - 1));
    return Math.max(0, Math.min(g.n - 1, i));
  }

  #inspect(index: number | null) {
    if (index === this._active) return;
    this._active = index;
    const point = index === null ? null : this.current?.points[index] ?? null;
    this.dispatchEvent(new CustomEvent<ChartCardInspectDetail>('sp-chart-card-inspect', { detail: { index, point }, bubbles: true, composed: true }));
  }

  #readout(point: ChartPoint) {
    const parts: string[] = [];
    if (!this._hidden.has('current')) parts.push(`${this.currentLabel} ${this.#fmt(point.current)}`);
    if (point.comparison !== undefined && !this._hidden.has('comparison')) parts.push(`${this.comparisonLabel} ${this.#fmt(point.comparison)}`);
    return `${point.label}: ${parts.join(', ') || 'all series hidden'}`;
  }

  #onPointerMove = (event: PointerEvent) => { this.#inspect(this.#indexAt(event.clientX)); };
  #onPointerLeave = () => { if (!this.renderRoot.querySelector('.plot')?.matches(':focus-visible')) this.#inspect(null); };
  #onFocus = () => { if (this._active === null && this.current?.points.length) this.#key(this.current.points.length - 1); };
  #onBlur = () => this.#inspect(null);
  #onKeyDown = (event: KeyboardEvent) => {
    const n = this.current?.points.length ?? 0; if (!n) return;
    const at = this._active ?? n - 1;
    const next = ({ ArrowRight: at + 1, ArrowUp: at + 1, ArrowLeft: at - 1, ArrowDown: at - 1, Home: 0, End: n - 1 } as Record<string, number>)[event.key];
    if (event.key === 'Escape') { if (this._active !== null) { event.preventDefault(); this.#inspect(null); } return; }
    if (next === undefined) return;
    event.preventDefault();
    this.#key(Math.max(0, Math.min(n - 1, next)));
  };
  #key(index: number) {
    this.#inspect(index);
    const point = this.current?.points[index];
    if (point) this.#announce = this.#readout(point);
    this.requestUpdate();
  }

  #onRangeKey = (event: KeyboardEvent) => { if (event.key !== 'Tab') this.#viaKeyboard = true; };
  #onRangePointer = () => { this.#viaKeyboard = false; };
  #onRange = (event: Event) => {
    event.stopPropagation();
    const next = (event.target as HTMLElement & { value: string | null }).value;
    if (!next || next === this.range) return;
    const previous = this.range; this.range = next;
    this.dispatchEvent(new CustomEvent<ChartCardRangeChangeDetail>('sp-chart-card-range-change', { detail: { range: next, previous }, bubbles: true, composed: true }));
  };

  #onToggle(series: ChartSeriesKey, event: Event) {
    event.stopPropagation();
    if (event.type !== 'change') return;
    const visible = (event.target as HTMLElement & { pressed: boolean }).pressed;
    const hidden = new Set(this._hidden); if (visible) hidden.delete(series); else hidden.add(series);
    this._hidden = hidden;
    this.dispatchEvent(new CustomEvent<ChartCardSeriesToggleDetail>('sp-chart-card-series-toggle', { detail: { series, visible }, bubbles: true, composed: true }));
  }

  /** Shows or hides a series from script, without an event. */
  setSeriesVisible(series: ChartSeriesKey, visible: boolean) {
    const hidden = new Set(this._hidden); if (visible) hidden.delete(series); else hidden.add(series); this._hidden = hidden;
  }

  /** The readout sits beside the crosshair, inside the plot: after it when it fits, otherwise before it. */
  #placeTooltip() {
    const tip = this.renderRoot.querySelector<HTMLElement>('.tooltip'); if (!tip || this._active === null) return;
    const g = this.#geometry(); const x = g.xAt(this._active);
    const w = tip.offsetWidth, gap = 12;
    const half = this.variant === 'bars' ? g.band / 2 : 0;
    const after = x + half + gap, before = x - half - gap - w;
    const left = after + w <= g.width ? after : Math.max(0, before);
    tip.style.transform = `translateX(${Math.round(left)}px)`;
  }

  #summary() {
    const r = this.current; const points = r?.points ?? [];
    if (!points.length) return `${this.heading || 'Chart'}: no data`;
    const first = points[0], last = points[points.length - 1];
    const kind = this.variant === 'bars' ? 'Bar chart' : this.variant === 'area' ? 'Area chart' : 'Line chart';
    const cmp = last.comparison !== undefined ? `, ${this.comparisonLabel} ${this.#fmt(last.comparison)}` : '';
    return `${kind}${this.heading ? ` of ${this.heading}` : ''}, ${r!.label}, ${points.length} points from ${first.label} to ${last.label}. Latest ${this.currentLabel} ${this.#fmt(last.current)}${cmp}. Use the arrow keys to read each point.`;
  }

  #lineKey(series: ChartSeriesKey) {
    return html`<svg slot="start" class="key key-${series}" viewBox="0 0 16 16" aria-hidden="true" focusable="false">${
      this.variant === 'bars' ? svg`<rect x="3" y="3" width="10" height="10" rx="2"></rect>` : svg`<path d="M1 8h14"></path>`}</svg>`;
  }

  #plot() {
    const g = this.#geometry();
    const { points, ticks, top, x0, x1, y1, xAt, yAt, n } = g;
    const grid = svg`<g class="grid" part="grid">${ticks.map(t => svg`<line x1=${x0} x2=${x1} y1=${yAt(t)} y2=${yAt(t)}></line>`)}</g>`;
    const yAxis = svg`<g class="axis axis-y" part="axis">${ticks.map(t => svg`<text x=${x0 - 8} y=${yAt(t)} dy="0.32em" text-anchor="end">${this.#tickFmt(t, top)}</text>`)}</g>`;
    const xIdx = n <= 1 ? [0] : n === 2 ? [0, 1] : [0, Math.floor((n - 1) / 2), n - 1];
    const xAxis = svg`<g class="axis axis-x" part="axis">${n ? xIdx.map((i, k) => svg`<text x=${xAt(i)} y=${y1 + 16} text-anchor=${this.variant === 'bars' ? 'middle' : k === 0 ? 'start' : k === xIdx.length - 1 && n > 1 ? 'end' : 'middle'}>${points[i].label}</text>`) : nothing}</g>`;
    const hasCmp = this.#hasComparison;
    let marks;
    if (this.variant === 'bars') {
      const group = Math.min(g.band * 0.72, BAR_MAX * 2 + BAR_GAP);
      const w = Math.max(1, Math.min(BAR_MAX, hasCmp ? (group - BAR_GAP) / 2 : group));
      const bar = (key: ChartSeriesKey, i: number, value: number, offset: number) =>
        svg`<path class="bar" style="--_d:${n > 1 ? i / (n - 1) : 0}" d=${barPath(xAt(i) + offset, yAt(value), w, y1)}></path>`;
      marks = svg`
        ${hasCmp ? svg`<g class="series series-comparison" part="series-comparison" ?data-hidden=${this._hidden.has('comparison')}>${points.map((p, i) => p.comparison === undefined ? nothing : bar('comparison', i, p.comparison, -w - BAR_GAP / 2))}</g>` : nothing}
        <g class="series series-current" part="series-current" ?data-hidden=${this._hidden.has('current')}>${points.map((p, i) => bar('current', i, p.current, hasCmp ? BAR_GAP / 2 : -w / 2))}</g>`;
    } else {
      const path = (values: (number | undefined)[]) => values.map((v, i) => v === undefined ? '' : `${i && values[i - 1] !== undefined ? 'L' : 'M'}${xAt(i).toFixed(1)} ${yAt(v).toFixed(1)}`).join('');
      const current = path(points.map(p => p.current));
      const area = n > 1 ? `${current}L${xAt(n - 1).toFixed(1)} ${y1}L${xAt(0).toFixed(1)} ${y1}Z` : '';
      marks = svg`
        ${hasCmp ? svg`<g class="series series-comparison" part="series-comparison" ?data-hidden=${this._hidden.has('comparison')}><path class="line line-comparison" d=${path(points.map(p => p.comparison))}></path></g>` : nothing}
        <g class="series series-current" part="series-current" ?data-hidden=${this._hidden.has('current')}>
          ${this.variant === 'area' ? svg`<path class="area" d=${area}></path>` : nothing}
          <path class="line line-current" d=${current} pathLength="1"></path>
        </g>`;
    }
    const a = this._active;
    const point = a === null ? undefined : points[a];
    const crosshair = point ? svg`<g class="crosshair" part="crosshair">
        ${this.variant === 'bars'
          ? svg`<rect class="band" x=${x0 + g.band * a!} y=${g.y0} width=${g.band} height=${y1 - g.y0}></rect>`
          : svg`<line x1=${xAt(a!)} x2=${xAt(a!)} y1=${g.y0} y2=${y1}></line>
            ${point.comparison !== undefined && !this._hidden.has('comparison') ? svg`<circle class="dot dot-comparison" cx=${xAt(a!)} cy=${yAt(point.comparison)} r="4"></circle>` : nothing}
            ${!this._hidden.has('current') ? svg`<circle class="dot dot-current" cx=${xAt(a!)} cy=${yAt(point.current)} r="4"></circle>` : nothing}`}
      </g>` : nothing;
    return html`<svg class="svg" part="svg" width=${g.width} height=${g.height} viewBox="0 0 ${g.width} ${g.height}" aria-hidden="true" focusable="false">
        ${grid}${yAxis}${xAxis}${this.variant === 'bars' ? crosshair : nothing}<g class="marks">${marks}</g>${this.variant === 'bars' ? nothing : crosshair}
      </svg>
      ${point ? html`<div class="tooltip" part="tooltip" aria-hidden="true">
        <div class="tip-label">${point.label}</div>
        ${!this._hidden.has('current') ? html`<div class="tip-row"><span class="tip-key tip-key-current"></span><strong>${this.#fmt(point.current)}</strong><span>${this.currentLabel}</span></div>` : nothing}
        ${point.comparison !== undefined && !this._hidden.has('comparison') ? html`<div class="tip-row"><span class="tip-key tip-key-comparison"></span><strong>${this.#fmt(point.comparison)}</strong><span>${this.comparisonLabel}</span></div>` : nothing}
      </div>` : nothing}`;
  }

  override render() {
    const r = this.current;
    const points = r?.points ?? [];
    const hasCmp = this.#hasComparison;
    return html`<sp-card class="card" part="card">
      <span slot="title"><slot name="heading">${this.heading}</slot></span>
      ${this.description || this.querySelector('[slot="description"]') ? html`<span slot="description"><slot name="description">${this.description}</slot></span>` : nothing}
      <div slot="action" class="tools">
        ${this.ranges.length > 1 ? html`<sp-segmented-control class="range" size="sm" aria-label=${this.rangeLabel}
          .items=${this.ranges.map(x => ({ value: x.value, label: x.label }))} .value=${r?.value ?? ''}
          @keydown=${{ handleEvent: this.#onRangeKey, capture: true }} @pointerdown=${{ handleEvent: this.#onRangePointer, capture: true }} @change=${this.#onRange} @input=${(e: Event) => e.stopPropagation()}></sp-segmented-control>` : nothing}
        <slot name="actions"></slot>
      </div>
      <div class="body">
        <div class="legend" part="legend" role="group" aria-label="Series">
          <sp-toggle class="toggle toggle-current" part="toggle" size="sm" variant="ghost" ?pressed=${!this._hidden.has('current')}
            @input=${(e: Event) => this.#onToggle('current', e)} @change=${(e: Event) => this.#onToggle('current', e)}>${this.#lineKey('current')}${this.currentLabel}</sp-toggle>
          ${hasCmp ? html`<sp-toggle class="toggle toggle-comparison" part="toggle" size="sm" variant="ghost" ?pressed=${!this._hidden.has('comparison')}
            @input=${(e: Event) => this.#onToggle('comparison', e)} @change=${(e: Event) => this.#onToggle('comparison', e)}>${this.#lineKey('comparison')}${this.comparisonLabel}</sp-toggle>` : nothing}
        </div>
        <div class="plot" part="plot" tabindex="0" role="group" aria-roledescription="chart" aria-label=${this.#summary()}
          dir="ltr" @pointermove=${this.#onPointerMove} @pointerdown=${this.#onPointerMove} @pointerleave=${this.#onPointerLeave}
          @keydown=${this.#onKeyDown} @focus=${this.#onFocus} @blur=${this.#onBlur}>${this.#plot()}</div>
        <div class="sr" aria-live="polite" aria-atomic="true">${this.#announce}</div>
        <table class="sr" part="table">
          <caption id="table-caption">${this.heading || 'Chart'}, ${r?.label ?? ''}</caption>
          <thead><tr><th scope="col">Date</th><th scope="col">${this.currentLabel}</th>${hasCmp ? html`<th scope="col">${this.comparisonLabel}</th>` : nothing}</tr></thead>
          <tbody>${points.map(p => html`<tr><th scope="row">${p.label}</th><td>${this.#fmt(p.current)}</td>${hasCmp ? html`<td>${p.comparison === undefined ? '' : this.#fmt(p.comparison)}</td>` : nothing}</tr>`)}</tbody>
        </table>
      </div>
    </sp-card>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-chart-card': SpChartCard;
  }
}
