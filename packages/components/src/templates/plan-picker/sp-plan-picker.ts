import { LitElement, html, nothing, type PropertyValues } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { styles } from './sp-plan-picker.styles.js';
import '../../components/badge/define.js';
import '../../components/button/define.js';
import '../../components/segmented-control/define.js';

export type PlanCycle = 'monthly' | 'annual';
export type PlanPickerLayout = 'cards' | 'list';

/** One pricing tier. Prices are per seat per month; `annual` is the monthly price when billed yearly. */
export interface PlanPickerPlan {
  /** Unique id, reported in every event. */
  id: string;
  name: string;
  description?: string;
  /** Price per month on the monthly cycle. */
  monthly: number;
  /** Price per month on the annual cycle. Defaults to `monthly`. */
  annual?: number;
  /** Included features, each drawn with a check mark. */
  features?: string[];
  /** Emphasizes the tier and gives its action the Primary treatment. */
  recommended?: boolean;
  /** Label of the action. Defaults to `Choose <name>`, or `Current plan` for the current tier. */
  cta?: string;
}

export interface PlanPickerChangeDetail { plan: string; cycle: PlanCycle }
export interface PlanPickerSelectDetail { plan: string; cycle: PlanCycle; price: number }
export interface PlanPickerCycleDetail { cycle: PlanCycle }

const CHECK = html`<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/**
 * Pricing tiers as selectable cards (or compact rows) with a Monthly / Annual switch.
 *
 * The tiers are native radio inputs in one group, so Tab stops once on the checked tier and the arrow keys move
 * and check, as for any radio group. The whole card is the pointer target. Each tier has its own action button,
 * which fires `sp-plan-picker-select` with the plan and cycle; the element never charges or navigates.
 *
 * Switching the cycle rolls every price digit to its new value and shows the savings badge. With `animate` (or
 * after `play()`), the tiers enter staggered and the prices roll up from zero. A change made with the keyboard is
 * instant, and reduced motion removes all movement.
 *
 * @fires sp-plan-picker-change - The checked tier changed through the user. `detail` is `{ plan, cycle }`.
 * @fires sp-plan-picker-cycle-change - The billing cycle changed through the user. `detail` is `{ cycle }`.
 * @fires sp-plan-picker-select - A tier's action was pressed. `detail` is `{ plan, cycle, price }`.
 * @slot heading - Content above the cycle switch, such as a title.
 * @slot footer - Content under the tiers, such as a note about taxes.
 * @csspart toolbar - The row with the heading and the cycle switch.
 * @csspart cycle - The Monthly / Annual segmented control.
 * @csspart savings - The savings badge.
 * @csspart plans - The radio group.
 * @csspart plan - One tier surface. It uses the Card Component roles, so it follows the active Style.
 * @csspart price - The price of a tier.
 * @csspart features - The feature list of a tier.
 * @csspart action - The action button of a tier.
 */
export class SpPlanPicker extends LitElement {
  static override styles = styles;
  static override properties = {
    plans: { type: Array },
    value: { reflect: true },
    current: { reflect: true },
    cycle: { reflect: true },
    layout: { reflect: true },
    currency: { reflect: true },
    locale: { reflect: true },
    label: { reflect: true },
    savings: { reflect: true },
    animated: { type: Boolean, reflect: true, attribute: 'animate' },
    _zero: { state: true },
  };

  /** The tiers. As an attribute, a JSON array. */
  declare plans: PlanPickerPlan[];
  /** Id of the checked tier. Setting it fires nothing. */
  declare value: string;
  /** Id of the tier the account is on now. It gets a badge and a disabled action. */
  declare current: string;
  declare cycle: PlanCycle;
  /** `cards` (default) or `list` for compact rows without feature lists. */
  declare layout: PlanPickerLayout;
  /** ISO 4217 code for `Intl.NumberFormat`. */
  declare currency: string;
  /** Locale for prices. Defaults to the document language. */
  declare locale: string;
  /** Accessible name of the tier group. */
  declare label: string;
  /** Text of the savings badge. Defaults to the best annual saving, for example `Save 20%`. */
  declare savings: string;
  /** Plays the entrance once connected. Without it nothing animates on load. */
  declare animated: boolean;
  declare _zero: boolean;

  #keyboard = false;
  #instantTimer = 0;

  constructor() {
    super();
    this.plans = [];
    this.value = '';
    this.current = '';
    this.cycle = 'monthly';
    this.layout = 'cards';
    this.currency = 'USD';
    this.locale = '';
    this.label = 'Plans';
    this.savings = '';
    this.animated = false;
    this._zero = false;
    this.addEventListener('keydown', () => { this.#keyboard = true; }, { capture: true });
    this.addEventListener('pointerdown', () => { this.#keyboard = false; }, { capture: true });
  }

  /** The checked plan, or undefined. */
  get selectedPlan() { return this.plans.find(p => p.id === this.value); }

  /** Replays the entrance: staggered tiers and prices rolling up from zero. */
  play() {
    this.removeAttribute('data-entering');
    void this.offsetWidth;
    this.toggleAttribute('data-entering', true);
    this._zero = true;
    void this.updateComplete.then(() => requestAnimationFrame(() => requestAnimationFrame(() => { this._zero = false; })));
    window.setTimeout(() => this.removeAttribute('data-entering'), 1200);
  }

  override connectedCallback() {
    super.connectedCallback();
    if (this.animated) this.play();
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (!this.value && this.plans.length) this.value = this.plans.find(p => p.recommended)?.id ?? this.plans[0].id;
    if (changed.has('cycle') && changed.get('cycle') !== undefined && this.#keyboard) this.#instant();
  }

  #instant() {
    this.toggleAttribute('data-instant', true);
    clearTimeout(this.#instantTimer);
    this.#instantTimer = window.setTimeout(() => this.removeAttribute('data-instant'), 50);
  }

  #price(plan: PlanPickerPlan) { return this.cycle === 'annual' ? (plan.annual ?? plan.monthly) : plan.monthly; }

  #format(amount: number) {
    const locale = this.locale || document.documentElement.lang || undefined;
    try {
      return new Intl.NumberFormat(locale, { style: 'currency', currency: this.currency || 'USD', maximumFractionDigits: Number.isInteger(amount) ? 0 : 2, minimumFractionDigits: Number.isInteger(amount) ? 0 : 2 }).format(amount);
    } catch {
      return String(amount);
    }
  }

  get #savingsText() {
    if (this.savings) return this.savings;
    const best = Math.max(0, ...this.plans.filter(p => p.monthly > 0 && p.annual !== undefined).map(p => Math.round((1 - (p.annual as number) / p.monthly) * 100)));
    return best > 0 ? `Save ${best}%` : '';
  }

  #check(plan: PlanPickerPlan) {
    if (plan.id === this.value) return;
    this.value = plan.id;
    this.dispatchEvent(new CustomEvent<PlanPickerChangeDetail>('sp-plan-picker-change', { detail: { plan: plan.id, cycle: this.cycle }, bubbles: true, composed: true }));
  }

  #onRadio(plan: PlanPickerPlan, e: Event) {
    e.stopPropagation();
    if (this.#keyboard) this.#instant();
    this.#check(plan);
  }

  #onCard(plan: PlanPickerPlan, e: Event) {
    if (e.composedPath().some(n => n instanceof HTMLElement && (n.localName === 'sp-button' || n.localName === 'input'))) return;
    this.#check(plan);
  }

  #onAction(plan: PlanPickerPlan) {
    if (plan.id === this.current) return;
    this.#check(plan);
    this.dispatchEvent(new CustomEvent<PlanPickerSelectDetail>('sp-plan-picker-select', { detail: { plan: plan.id, cycle: this.cycle, price: this.#price(plan) }, bubbles: true, composed: true }));
  }

  #onCycle(e: Event) {
    e.stopPropagation();
    const next = (e.target as HTMLElement & { value: string }).value as PlanCycle;
    if (next === this.cycle) return;
    this.cycle = next;
    this.dispatchEvent(new CustomEvent<PlanPickerCycleDetail>('sp-plan-picker-cycle-change', { detail: { cycle: next }, bubbles: true, composed: true }));
  }

  /** The formatted price as columns: each digit is a strip of 0 to 9 that rolls; other characters stay. */
  #rolling(text: string) {
    const chars = [...text];
    return repeat(chars.map((c, i) => ({ c, key: chars.length - i })), x => x.key, ({ c }) => /\d/.test(c)
      ? html`<span class="digit"><span class="strip" style="--_d:${this._zero ? 0 : Number(c)}">${DIGITS.map(d => html`<span>${d}</span>`)}</span></span>`
      : html`<span class="glyph">${c}</span>`);
  }

  #priceBlock(plan: PlanPickerPlan) {
    const amount = this.#price(plan);
    const text = this.#format(amount);
    const annual = this.cycle === 'annual';
    const yearly = annual && amount > 0 ? `Billed ${this.#format(Math.round(amount * 12 * 100) / 100)} yearly` : annual ? 'Free forever' : 'Billed monthly';
    return html`<span class="price-row"><span class="price" part="price" aria-hidden="true">${this.#rolling(text)}</span><span class="period" aria-hidden="true">/ month</span></span>
      <span class="sr" id=${`price-${plan.id}`}>${text} per month. ${yearly}.</span>
      <span class="billed" aria-hidden="true">${yearly}</span>`;
  }

  #plan(plan: PlanPickerPlan, index: number) {
    const checked = plan.id === this.value;
    const isCurrent = plan.id === this.current;
    const list = this.layout === 'list';
    const action = plan.cta ?? (isCurrent ? 'Current plan' : `Choose ${plan.name}`);
    return html`<div class="plan" part="plan" ?data-selected=${checked} ?data-recommended=${!!plan.recommended} ?data-current=${isCurrent} style="--_i:${index}" @click=${(e: Event) => this.#onCard(plan, e)}>
      <div class="body">
        <label class="choose">
          <input type="radio" name="plan" .value=${plan.id} .checked=${checked} aria-label=${plan.name} aria-describedby=${`price-${plan.id} desc-${plan.id}`} @change=${(e: Event) => this.#onRadio(plan, e)} />
          <span class="indicator" aria-hidden="true"></span>
          <span class="title-row">
            <span class="name">${plan.name}</span>
            ${plan.recommended ? html`<sp-badge tone="primary" variant="soft" size="sm">Recommended</sp-badge>` : nothing}
            ${isCurrent ? html`<sp-badge tone="neutral" variant="outline" size="sm">Current plan</sp-badge>` : nothing}
          </span>
          <span class="description" id=${`desc-${plan.id}`}>${plan.description ?? ''}</span>
        </label>
        <div class="pricing">${this.#priceBlock(plan)}</div>
        ${!list && plan.features?.length ? html`<ul class="features" part="features" aria-label=${`${plan.name} features`}>${plan.features.map(f => html`<li><span class="tick">${CHECK}</span><span>${f}</span></li>`)}</ul>` : nothing}
        <sp-button class="action" part="action" size=${list ? 'sm' : 'base'} variant=${plan.recommended && !isCurrent ? 'primary' : 'secondary'} ?disabled=${isCurrent} @click=${() => this.#onAction(plan)}>${action}<span class="sr">, ${this.cycle === 'annual' ? 'billed yearly' : 'billed monthly'}</span></sp-button>
      </div>
    </div>`;
  }

  protected override render() {
    const saving = this.#savingsText;
    return html`<div class="root">
      <div class="toolbar" part="toolbar">
        <div class="heading"><slot name="heading"></slot></div>
        <div class="cycle-wrap">
          <sp-segmented-control part="cycle" aria-label="Billing cycle" size="sm" .value=${this.cycle} .items=${[{ value: 'monthly', label: 'Monthly' }, { value: 'annual', label: 'Annual' }]} @change=${this.#onCycle} @input=${(e: Event) => e.stopPropagation()}></sp-segmented-control>
          ${saving ? html`<sp-badge class="savings" part="savings" tone="success" variant="soft" size="sm" ?data-shown=${this.cycle === 'annual'} aria-hidden=${this.cycle === 'annual' ? 'false' : 'true'}>${saving}</sp-badge>` : nothing}
        </div>
      </div>
      <div class="plans" part="plans" role="radiogroup" aria-label=${this.label} data-layout=${this.layout}>
        ${repeat(this.plans, p => p.id, (p, i) => this.#plan(p, i))}
      </div>
      <slot name="footer"></slot>
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap { 'sp-plan-picker': SpPlanPicker; }
}
