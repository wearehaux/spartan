import { LitElement, html, nothing, svg } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import '../../components/button/define.js';
import '../../components/icon-button/define.js';
import '../../components/progress/define.js';
import { onboardingChecklistStyles } from './sp-onboarding-checklist.styles.js';

export type OnboardingChecklistVariant = 'default' | 'compact';

/** One step of the checklist. */
export interface OnboardingStep {
  /** Unique and stable. Events report it. */
  id: string;
  title: string;
  /** Shown while the step is expanded. */
  description?: string;
  /** Label of the step's action button, shown while it is expanded. */
  action?: string;
  /** A short time estimate, such as "2 min". */
  estimate?: string;
  done?: boolean;
}

export interface OnboardingChecklistChangeDetail { step: OnboardingStep; done: boolean; completed: number; total: number }
export interface OnboardingChecklistActionDetail { step: OnboardingStep }
export interface OnboardingChecklistToggleDetail { collapsed: boolean }

const chevron = svg`<path d="m6 9 6 6 6-6" />`;
const close = svg`<path d="M18 6 6 18M6 6l12 12" />`;
const clock = svg`<circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />`;
const icon = (body: unknown, cls = 'glyph') => html`<svg class=${cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;

/**
 * A "Get started" card: a progress reading, then an ordered list of setup steps. Each step has a check that
 * marks it done (the check draws in, the title strikes through and mutes, and the progress advances) and a
 * title that expands its description, time estimate and action. Completing a step expands the next open one.
 * When every step is done the card shows a short celebration and a completion message. The header can
 * collapse the list, and a dismiss control removes the card (it collapses its space and fades).
 *
 * Data comes from `steps` (a property, or JSON in the `steps` attribute). The element never fetches: it
 * reports user actions as events and keeps `steps` current, so `el.steps` always holds the latest state.
 *
 * Motion. With `animate`, the header and the rows enter split and staggered (40 ms apart, under 400 ms).
 * Changes the user causes animate with interruptible transitions: the check swaps in with a deep scale and
 * blur and its stroke draws; the title color fades; step panels and the whole list open with grid rows; the
 * dismissal collapses and fades. A change made from the keyboard is instant. Reduced motion keeps only
 * short opacity and color changes.
 *
 * @fires sp-onboarding-checklist-change - A step was marked done or not done. `detail: { step, done, completed, total }`.
 * @fires sp-onboarding-checklist-action - A step's action button was pressed. `detail: { step }`.
 * @fires sp-onboarding-checklist-complete - The last open step was marked done by the user.
 * @fires sp-onboarding-checklist-toggle - The list was collapsed or expanded. `detail: { collapsed }`.
 * @fires sp-onboarding-checklist-dismiss - The dismiss control was pressed. Cancelable; the card stays when canceled.
 * @slot heading - Rich heading, instead of the `heading` property.
 * @slot description - Rich text under the heading, instead of the `description` property.
 * @slot complete - Rich completion message, shown when every step is done.
 * @csspart base - The card surface.
 * @csspart header - The header row.
 * @csspart progress - The progress reading (a ring by default, a bar when compact).
 * @csspart heading - The heading.
 * @csspart summary - The "3 of 5 done" text.
 * @csspart collapse - The collapse button.
 * @csspart dismiss - The dismiss button.
 * @csspart steps - The ordered list.
 * @csspart step - A step row. Done steps carry `data-done`, the expanded one `data-open`.
 * @csspart check - A step's check button.
 * @csspart step-title - A step's expand button.
 * @csspart estimate - A step's time estimate.
 * @csspart step-panel - A step's expanding panel.
 * @csspart step-action - A step's action button.
 * @csspart complete - The completion message.
 */
export class SpOnboardingChecklist extends LitElement {
  static override styles = onboardingChecklistStyles;
  static override properties = {
    steps: { type: Array },
    heading: {},
    description: {},
    variant: { reflect: true },
    expanded: { reflect: true },
    collapsed: { type: Boolean, reflect: true },
    dismissible: { type: Boolean, reflect: true },
    dismissed: { type: Boolean, reflect: true },
    animated: { type: Boolean, reflect: true, attribute: 'animate' },
    headingLevel: { type: Number, attribute: 'heading-level' },
    completeHeading: { attribute: 'complete-heading' },
    completeDescription: { attribute: 'complete-description' },
    _celebrate: { state: true },
    _instant: { state: true },
  };

  declare steps: OnboardingStep[];
  /** The card heading. */
  declare heading: string;
  /** Supporting text under the heading. */
  declare description: string;
  /** `compact` is a narrow sidebar widget with a progress bar and tighter rows. */
  declare variant: OnboardingChecklistVariant;
  /** The id of the expanded step. Empty expands the first step that is not done; `none` expands none. */
  declare expanded: string;
  /** Shows only the header. */
  declare collapsed: boolean;
  /** Shows the dismiss control. */
  declare dismissible: boolean;
  /** The card has been dismissed: it collapses its space, fades and leaves the accessibility tree. */
  declare dismissed: boolean;
  /** The `animate` attribute: plays the entrance once when the element connects. `play()` replays it. (`animate` itself is the Web Animations method.) */
  declare animated: boolean;
  /** The heading level, 2 by default. */
  declare headingLevel: number;
  declare completeHeading: string;
  declare completeDescription: string;
  declare _celebrate: boolean;
  declare _instant: boolean;

  #timer: ReturnType<typeof setTimeout> | undefined;
  #enterTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    super();
    this.steps = [];
    this.heading = 'Get started';
    this.description = '';
    this.variant = 'default';
    this.expanded = '';
    this.collapsed = false;
    this.dismissible = false;
    this.dismissed = false;
    this.animated = false;
    this.headingLevel = 2;
    this.completeHeading = 'You’re all set';
    this.completeDescription = 'Every setup step is done. You can dismiss this checklist.';
    this._celebrate = false;
    this._instant = false;
  }

  /** How many steps are done. */
  get completed() { return this.#list.filter(s => s.done).length; }
  get total() { return this.#list.length; }
  get #list() { return Array.isArray(this.steps) ? this.steps : []; }
  get #current() {
    const list = this.#list;
    if (this.expanded && list.some(s => s.id === this.expanded)) return this.expanded;
    if (this.expanded === 'none') return '';
    return list.find(s => !s.done)?.id ?? '';
  }

  /** Replays the entrance choreography. */
  play() {
    this.removeAttribute('data-entering');
    void this.offsetWidth;
    this.setAttribute('data-entering', '');
    clearTimeout(this.#enterTimer);
    // The entrance is a one-shot: rows added later must not replay it.
    this.#enterTimer = setTimeout(() => this.removeAttribute('data-entering'), 800);
  }

  override connectedCallback() {
    super.connectedCallback();
    if (this.animated) this.play();
  }
  override disconnectedCallback() {
    clearTimeout(this.#timer);
    clearTimeout(this.#enterTimer);
    super.disconnectedCallback();
  }

  /** Makes the next render instant when a change came from the keyboard (a click with no pointer). */
  #mark(event: Event) {
    const keyboard = event instanceof MouseEvent && event.detail === 0;
    this._instant = keyboard;
    if (keyboard) requestAnimationFrame(() => requestAnimationFrame(() => { this._instant = false; }));
  }

  #toggleStep(step: OnboardingStep, event: Event) {
    this.#mark(event);
    const done = !step.done;
    this.steps = this.#list.map(s => (s.id === step.id ? { ...s, done } : s));
    const next = this.steps.find(s => s.id === step.id)!;
    const completed = this.completed;
    const total = this.total;
    // Completing a step expands the next open one; reopening a step expands it.
    if (done) {
      const after = this.steps.slice(this.steps.indexOf(next) + 1).find(s => !s.done) ?? this.steps.find(s => !s.done);
      this.expanded = after?.id ?? 'none';
    } else this.expanded = step.id;
    this.dispatchEvent(new CustomEvent<OnboardingChecklistChangeDetail>('sp-onboarding-checklist-change', { bubbles: true, composed: true, detail: { step: next, done, completed, total } }));
    if (done && completed === total && total > 0) {
      if (!this._instant) {
        this._celebrate = true;
        clearTimeout(this.#timer);
        this.#timer = setTimeout(() => { this._celebrate = false; }, 1200);
      }
      this.dispatchEvent(new CustomEvent('sp-onboarding-checklist-complete', { bubbles: true, composed: true }));
    }
  }

  #expand(step: OnboardingStep, event: Event) {
    this.#mark(event);
    this.expanded = this.#current === step.id ? 'none' : step.id;
  }

  #action(step: OnboardingStep) {
    this.dispatchEvent(new CustomEvent<OnboardingChecklistActionDetail>('sp-onboarding-checklist-action', { bubbles: true, composed: true, detail: { step } }));
  }

  #collapse(event: Event) {
    this.#mark(event);
    this.collapsed = !this.collapsed;
    this.dispatchEvent(new CustomEvent<OnboardingChecklistToggleDetail>('sp-onboarding-checklist-toggle', { bubbles: true, composed: true, detail: { collapsed: this.collapsed } }));
  }

  #dismiss(event: Event) {
    this.#mark(event);
    const proceed = this.dispatchEvent(new CustomEvent('sp-onboarding-checklist-dismiss', { bubbles: true, composed: true, cancelable: true }));
    if (proceed) this.dismissed = true;
  }

  #hasSlot(name: string) { return [...this.children].some(el => el.getAttribute('slot') === name); }

  override render() {
    const list = this.#list;
    const completed = this.completed;
    const total = this.total;
    const allDone = total > 0 && completed === total;
    const current = this.#current;
    const compact = this.variant === 'compact';
    const summary = `${completed} of ${total} done`;
    const level = Math.min(6, Math.max(1, Math.round(this.headingLevel) || 2));
    const hasDescription = !!this.description?.trim() || this.#hasSlot('description');
    const progress = compact
      ? html`<sp-progress class="bar" part="progress" size="sm" value=${completed} max=${Math.max(total, 1)} tone=${allDone ? 'success' : 'primary'} aria-label=${`Setup progress, ${summary}`}></sp-progress>`
      : html`<sp-progress class="ring" part="progress" shape="circular" size="md" show-value value=${completed} max=${Math.max(total, 1)} tone=${allDone ? 'success' : 'primary'} aria-label=${`Setup progress, ${summary}`}><span slot="value">${completed}/${total}</span></sp-progress>`;
    return html`<div class="frame" ?inert=${this.dismissed} aria-hidden=${this.dismissed ? 'true' : nothing}><div class="clip">
      <section class="card" part="base" aria-labelledby="heading" ?data-instant=${this._instant} ?data-complete=${allDone} ?data-celebrate=${this._celebrate}>
        <header class="header enter" part="header" style="--i:0">
          ${compact ? nothing : html`<div class="meter">${progress}<span class="burst" aria-hidden="true">${[0, 1, 2, 3, 4, 5, 6, 7].map(i => html`<span style="--a:${i * 45}deg"></span>`)}</span></div>`}
          <div class="titles">
            <div class="heading" id="heading" part="heading" role="heading" aria-level=${level}><slot name="heading">${this.heading}</slot></div>
            <p class="summary" part="summary">${summary}</p>
            <div class="description" ?hidden=${!hasDescription || compact}><slot name="description">${this.description}</slot></div>
          </div>
          <div class="controls">
            <sp-icon-button class="collapse" part="collapse" variant="ghost" size=${compact ? 'sm' : 'base'} label=${this.collapsed ? 'Show steps' : 'Hide steps'} aria-expanded=${String(!this.collapsed)} @click=${this.#collapse}>${icon(chevron, 'glyph chevron')}</sp-icon-button>
            ${this.dismissible ? html`<sp-icon-button class="dismiss" part="dismiss" variant="ghost" size=${compact ? 'sm' : 'base'} label="Dismiss checklist" @click=${this.#dismiss}>${icon(close)}</sp-icon-button>` : nothing}
          </div>
        </header>
        ${compact ? html`<div class="bar-row enter" style="--i:1">${progress}<span class="burst" aria-hidden="true">${[0, 1, 2, 3, 4, 5, 6, 7].map(i => html`<span style="--a:${i * 45}deg"></span>`)}</span></div>` : nothing}
        <div class="body" ?data-open=${!this.collapsed}><div class="body-inner" ?inert=${this.collapsed}>
          <div class="complete" part="complete" role="status" ?data-open=${allDone}><div class="complete-inner">
            ${allDone ? html`<span class="complete-icon" aria-hidden="true">${icon(svg`<path d="M5 12.5 10 17 19 7" />`)}</span><div class="complete-text"><strong><slot name="complete">${this.completeHeading}</slot></strong><span>${this.completeDescription}</span></div>` : nothing}
          </div></div>
          <ol class="steps" part="steps">
            ${repeat(list, s => s.id, (step, index) => {
              const open = current === step.id;
              const panel = 'panel-' + index;
              const hasPanel = !!(step.description || step.action);
              return html`<li class="step enter" part="step" style="--i:${index + (compact ? 2 : 1)}" ?data-done=${!!step.done} ?data-open=${open && hasPanel}>
                <button class="check" part="check" type="button" role="checkbox" aria-checked=${step.done ? 'true' : 'false'} aria-label=${step.title} @click=${(e: Event) => this.#toggleStep(step, e)}>
                  <svg class="check-empty" viewBox="0 0 24 24" stroke-width="1.75" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9.5" /></svg>
                  <svg class="check-done" viewBox="0 0 24 24" stroke-width="2.25" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10" /><path pathLength="1" d="M7.5 12.5 10.5 15.5 16.5 9" /></svg>
                </button>
                <div class="step-main">
                  <button class="step-toggle" part="step-title" type="button" aria-expanded=${hasPanel ? String(open) : nothing} aria-controls=${hasPanel ? panel : nothing} ?disabled=${!hasPanel} @click=${(e: Event) => this.#expand(step, e)}>
                    <span class="title">${step.title}</span>
                    ${step.estimate ? html`<span class="estimate" part="estimate">${icon(clock, 'glyph clock')}<span class="sr">, estimated </span>${step.estimate}</span>` : nothing}
                    ${hasPanel ? icon(chevron, 'glyph chevron') : nothing}
                  </button>
                  ${hasPanel ? html`<div class="step-panel" part="step-panel" id=${panel} ?data-open=${open}><div class="step-panel-inner" ?inert=${!open}>
                    ${step.description ? html`<p class="step-description">${step.description}</p>` : nothing}
                    ${step.action && !step.done ? html`<sp-button class="step-action" part="step-action" size="sm" variant="primary" @click=${() => this.#action(step)}>${step.action}</sp-button>` : nothing}
                  </div></div>` : nothing}
                </div>
              </li>`;
            })}
          </ol>
        </div></div>
      </section>
    </div></div>`;
  }

}

declare global {
  interface HTMLElementTagNameMap {
    'sp-onboarding-checklist': SpOnboardingChecklist;
  }
}
