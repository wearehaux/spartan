import { LitElement, html, nothing, svg } from 'lit';
import '../../components/button/define.js';
import type { ButtonVariant } from '../../components/button/sp-button.js';
import { bannerStyles } from './sp-banner.styles.js';

export type BannerTone = 'accent' | 'info' | 'success' | 'warning' | 'danger';
export type BannerVariant = 'default' | 'compact';
export interface BannerActionDetail { action: 'primary' | 'secondary' }

const glyph = (body: unknown) => html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
const ICONS: Record<BannerTone, unknown> = {
  accent: svg`<path d="M12 3.5l1.9 4.6 4.6 1.9-4.6 1.9L12 16.5l-1.9-4.6L5.5 10l4.6-1.9z" /><path d="M18.5 15.5l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8z" />`,
  info: svg`<circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" />`,
  success: svg`<circle cx="12" cy="12" r="9" /><path d="m8 12.5 3 3 5-6" />`,
  warning: svg`<path d="M10.3 4.3 2.8 17.5A2 2 0 0 0 4.5 20.5h15a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0z" /><path d="M12 9.5v4M12 17h.01" />`,
  danger: svg`<circle cx="12" cy="12" r="9" /><path d="M12 7.5v5M12 16h.01" />`,
};
const PRIMARY: Record<BannerTone, ButtonVariant> = { accent: 'primary', info: 'primary', success: 'primary', warning: 'warning', danger: 'danger' };

/** The decorative line drawing: concentric arcs from the end edge and two sweeping lines. Each path has pathLength 1 so it draws in. */
const ART = [
  ...[28, 50, 72, 94, 116].map(r => `M ${240 - r} 140 A ${r} ${r} 0 0 1 240 ${140 - r}`),
  'M 90 140 C 130 92 170 120 240 36',
  'M 120 0 C 150 40 190 30 240 70',
];

/**
 * An announcement banner for the top of a page or a card: a tone icon, a title, body text, a primary and a
 * secondary action, a dismiss control and a decorative line drawing at the end edge. Tones: `accent` (the
 * Primary roles, for product news), `info`, `success`, `warning` and `danger` (the status roles). `compact`
 * keeps everything on one line where it fits.
 *
 * The line drawing is inline SVG in the tone's border color, hidden from assistive technology. With
 * `animate` its strokes draw in (staggered, slow duration, emphasized curve) when the element connects;
 * otherwise it is drawn at rest. Dismissing collapses the banner's space with grid rows while it fades
 * (base duration, standard curve), then it leaves the accessibility tree. A dismissal from the keyboard is
 * instant. Reduced motion shows the drawing at rest and keeps only the fade.
 *
 * Name the region with `heading` (or the `heading` slot) or `aria-label`.
 *
 * @fires sp-banner-action - An action button was pressed. `detail: { action: 'primary' | 'secondary' }`.
 * @fires sp-banner-dismiss - The dismiss control was pressed. Cancelable; the banner stays when canceled.
 * @slot - Body text, instead of the `description` property.
 * @slot heading - Rich title, instead of the `heading` property.
 * @slot icon - Replaces the tone icon.
 * @slot actions - Replaces the two action buttons, for links or other controls.
 * @csspart base - The banner surface.
 * @csspart art - The decorative line drawing.
 * @csspart icon - The icon box.
 * @csspart heading - The title.
 * @csspart body - The body text.
 * @csspart actions - The action row.
 * @csspart primary - The primary action button.
 * @csspart secondary - The secondary action button.
 * @csspart dismiss - The dismiss button.
 */
export class SpBanner extends LitElement {
  static override styles = bannerStyles;
  static override properties = {
    tone: { reflect: true },
    variant: { reflect: true },
    heading: {},
    description: {},
    primaryAction: { attribute: 'primary-action' },
    secondaryAction: { attribute: 'secondary-action' },
    dismissible: { type: Boolean, reflect: true },
    dismissed: { type: Boolean, reflect: true },
    animated: { type: Boolean, reflect: true, attribute: 'animate' },
    ariaLabel: { attribute: 'aria-label' },
    _instant: { state: true },
  };

  declare tone: BannerTone;
  declare variant: BannerVariant;
  declare heading: string;
  declare description: string;
  /** Label of the primary action button. Empty shows none. */
  declare primaryAction: string;
  /** Label of the secondary action button. Empty shows none. */
  declare secondaryAction: string;
  declare dismissible: boolean;
  /** The banner has been dismissed: its space collapses, it fades and it leaves the accessibility tree. */
  declare dismissed: boolean;
  /** The `animate` attribute: draws the line art in when the element connects. `play()` replays it. */
  declare animated: boolean;
  declare ariaLabel: string | null;
  declare _instant: boolean;

  #enterTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    super();
    this.tone = 'accent';
    this.variant = 'default';
    this.heading = '';
    this.description = '';
    this.primaryAction = '';
    this.secondaryAction = '';
    this.dismissible = false;
    this.dismissed = false;
    this.animated = false;
    this.ariaLabel = null;
    this._instant = false;
  }

  /** Replays the line drawing. */
  play() {
    this.removeAttribute('data-entering');
    void this.offsetWidth;
    this.setAttribute('data-entering', '');
    clearTimeout(this.#enterTimer);
    this.#enterTimer = setTimeout(() => this.removeAttribute('data-entering'), 1000);
  }

  /** Shows a dismissed banner again. */
  show() { this.dismissed = false; }

  override connectedCallback() {
    super.connectedCallback();
    if (this.animated) this.play();
  }
  override disconnectedCallback() {
    clearTimeout(this.#enterTimer);
    super.disconnectedCallback();
  }

  #hasSlot(name: string) { return [...this.children].some(el => (name ? el.getAttribute('slot') === name : !el.hasAttribute('slot'))) || (!name && [...this.childNodes].some(n => n.nodeType === Node.TEXT_NODE && n.textContent!.trim())); }
  #onSlot = () => this.requestUpdate();

  #action(action: 'primary' | 'secondary') {
    this.dispatchEvent(new CustomEvent<BannerActionDetail>('sp-banner-action', { bubbles: true, composed: true, detail: { action } }));
  }

  #dismiss(event: MouseEvent) {
    const keyboard = event.detail === 0;
    if (!this.dispatchEvent(new CustomEvent('sp-banner-dismiss', { bubbles: true, composed: true, cancelable: true }))) return;
    this._instant = keyboard;
    this.dismissed = true;
    if (keyboard) setTimeout(() => { this._instant = false; }, 50);
  }

  override render() {
    const tone = (ICONS[this.tone] ? this.tone : 'accent') as BannerTone;
    const hasHeading = !!this.heading?.trim() || this.#hasSlot('heading');
    const hasBody = !!this.description?.trim() || this.#hasSlot('');
    const customActions = this.#hasSlot('actions');
    const hasActions = customActions || !!this.primaryAction?.trim() || !!this.secondaryAction?.trim();
    const label = this.ariaLabel?.trim();
    return html`<div class="frame" ?data-instant=${this._instant} ?inert=${this.dismissed} aria-hidden=${this.dismissed ? 'true' : nothing}><div class="clip">
      <div class="banner" part="base" role=${hasHeading || label ? 'region' : nothing} aria-labelledby=${hasHeading && !label ? 'heading' : nothing} aria-label=${label || nothing}>
        <svg class="art" part="art" viewBox="0 0 240 140" preserveAspectRatio="xMaxYMid slice" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" aria-hidden="true" focusable="false">
          ${ART.map((d, i) => svg`<path pathLength="1" style="--i:${i}" d=${d} />`)}
        </svg>
        <span class="icon" part="icon" aria-hidden="true"><slot name="icon" @slotchange=${this.#onSlot}>${glyph(ICONS[tone])}</slot></span>
        <div class="main">
          <div class="text">
            <div class="heading" id="heading" part="heading" ?hidden=${!hasHeading}><slot name="heading" @slotchange=${this.#onSlot}>${this.heading}</slot></div>
            <div class="body" part="body" ?hidden=${!hasBody}><slot @slotchange=${this.#onSlot}>${this.description}</slot></div>
          </div>
          <div class="actions" part="actions" ?hidden=${!hasActions}>
            <slot name="actions" @slotchange=${this.#onSlot}>
              ${this.secondaryAction?.trim() ? html`<sp-button class="secondary" part="secondary" size="sm" variant="secondary" @click=${() => this.#action('secondary')}>${this.secondaryAction}</sp-button>` : nothing}
              ${this.primaryAction?.trim() ? html`<sp-button class="primary" part="primary" size="sm" variant=${PRIMARY[tone]} @click=${() => this.#action('primary')}>${this.primaryAction}</sp-button>` : nothing}
            </slot>
          </div>
        </div>
        ${this.dismissible ? html`<button class="dismiss" part="dismiss" type="button" aria-label="Dismiss" @click=${this.#dismiss}>${glyph(svg`<path d="M18 6 6 18M6 6l12 12" />`)}</button>` : nothing}
      </div>
    </div></div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-banner': SpBanner;
  }
}
