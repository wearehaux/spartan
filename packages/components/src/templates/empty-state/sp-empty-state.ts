import { LitElement, html, nothing, svg } from 'lit';
import '../../components/button/define.js';
import { emptyStateStyles } from './sp-empty-state.styles.js';

export type EmptyStateSize = 'sm' | 'md' | 'lg';
export type EmptyStateKind = 'default' | 'search' | 'error';
export interface EmptyStateActionDetail { action: 'primary' | 'secondary' }

const GLYPHS: Record<EmptyStateKind, unknown> = {
  default: svg`<path d="M3.5 8.5h17v10a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" /><path d="M3.5 8.5 6 4.5h12l2.5 4" /><path d="M9.5 12.5h5" />`,
  search: svg`<circle cx="10.5" cy="10.5" r="6" /><path d="m15 15 5 5" /><path d="M8.5 10.5h4" />`,
  error: svg`<path d="M10.3 4.3 2.8 17.5A2 2 0 0 0 4.5 20.5h15a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0z" /><path d="M12 9.5v4M12 17h.01" />`,
};

/**
 * A centered empty state: an illustration, a title, a description, a primary and a secondary action, and an
 * optional "Learn more" link. `kind` picks the default illustration and its tone: `default` (an empty tray),
 * `search` (no results) and `error` (something failed, in the Danger roles). The default illustration is a
 * token-colored composition: a raised tile holding the glyph over two offset ghost cards. Replace it with the
 * `illustration` slot.
 *
 * Sizes: `sm` fits inside a card or a table, `md` a panel, `lg` a whole page.
 *
 * Motion. With `animate`, the pieces enter split and staggered: illustration, heading, copy, actions, 80ms
 * apart, each rising by Density space 2 and fading over the fast duration on the emphasized curve, 390ms in
 * all. `play()` replays it. Without `animate` nothing moves on load. Reduced motion fades the pieces together.
 *
 * @fires sp-empty-state-action - An action button was pressed. `detail: { action: 'primary' | 'secondary' }`.
 * @slot - Description, instead of the `description` property.
 * @slot heading - Rich title, instead of the `heading` property.
 * @slot illustration - Replaces the default illustration.
 * @slot actions - Replaces the action buttons.
 * @csspart base - The centered column.
 * @csspart illustration - The illustration box.
 * @csspart heading - The title.
 * @csspart description - The description.
 * @csspart actions - The action row.
 * @csspart primary - The primary action button.
 * @csspart secondary - The secondary action button.
 * @csspart learn-more - The "Learn more" link.
 */
export class SpEmptyState extends LitElement {
  static override styles = emptyStateStyles;
  static override properties = {
    heading: {},
    description: {},
    kind: { reflect: true },
    size: { reflect: true },
    primaryAction: { attribute: 'primary-action' },
    secondaryAction: { attribute: 'secondary-action' },
    learnMoreHref: { attribute: 'learn-more-href' },
    learnMoreLabel: { attribute: 'learn-more-label' },
    headingLevel: { type: Number, attribute: 'heading-level' },
    animated: { type: Boolean, reflect: true, attribute: 'animate' },
  };

  declare heading: string;
  declare description: string;
  /** Picks the default illustration and its tone. */
  declare kind: EmptyStateKind;
  declare size: EmptyStateSize;
  /** Label of the primary action button. Empty shows none. */
  declare primaryAction: string;
  /** Label of the secondary action button. Empty shows none. */
  declare secondaryAction: string;
  /** Shows a "Learn more" link to this URL. */
  declare learnMoreHref: string;
  declare learnMoreLabel: string;
  /** The heading level, 2 by default. */
  declare headingLevel: number;
  /** The `animate` attribute: the pieces enter staggered when the element connects. `play()` replays it. */
  declare animated: boolean;

  #enterTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    super();
    this.heading = '';
    this.description = '';
    this.kind = 'default';
    this.size = 'md';
    this.primaryAction = '';
    this.secondaryAction = '';
    this.learnMoreHref = '';
    this.learnMoreLabel = 'Learn more';
    this.headingLevel = 2;
    this.animated = false;
  }

  /** Replays the entrance. */
  play() {
    this.removeAttribute('data-entering');
    void this.offsetWidth;
    this.setAttribute('data-entering', '');
    clearTimeout(this.#enterTimer);
    this.#enterTimer = setTimeout(() => this.removeAttribute('data-entering'), 700);
  }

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
    this.dispatchEvent(new CustomEvent<EmptyStateActionDetail>('sp-empty-state-action', { bubbles: true, composed: true, detail: { action } }));
  }

  override render() {
    const kind = (GLYPHS[this.kind] ? this.kind : 'default') as EmptyStateKind;
    const level = Math.min(6, Math.max(1, Math.round(this.headingLevel) || 2));
    const hasHeading = !!this.heading?.trim() || this.#hasSlot('heading');
    const hasDescription = !!this.description?.trim() || this.#hasSlot('');
    const primary = this.primaryAction?.trim();
    const secondary = this.secondaryAction?.trim();
    const hasActions = !!primary || !!secondary || this.#hasSlot('actions');
    const size = this.size === 'sm' || this.size === 'lg' ? this.size : 'base';
    return html`<div class="base" part="base">
      <div class="illustration piece" part="illustration" style="--i:0" aria-hidden="true">
        <slot name="illustration" @slotchange=${this.#onSlot}>
          <span class="art">
            <span class="ghost ghost-start"></span>
            <span class="ghost ghost-end"></span>
            <span class="tile"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" focusable="false">${GLYPHS[kind]}</svg></span>
          </span>
        </slot>
      </div>
      <div class="heading piece" part="heading" style="--i:1" role="heading" aria-level=${level} ?hidden=${!hasHeading}><slot name="heading" @slotchange=${this.#onSlot}>${this.heading}</slot></div>
      <div class="description piece" part="description" style="--i:2" ?hidden=${!hasDescription}><slot @slotchange=${this.#onSlot}>${this.description}</slot></div>
      <div class="actions piece" part="actions" style="--i:3" ?hidden=${!hasActions && !this.learnMoreHref}>
        ${hasActions ? html`<div class="buttons"><slot name="actions" @slotchange=${this.#onSlot}>
          ${secondary ? html`<sp-button class="secondary" part="secondary" size=${size === 'lg' ? 'base' : 'sm'} variant="secondary" @click=${() => this.#action('secondary')}>${secondary}</sp-button>` : nothing}
          ${primary ? html`<sp-button class="primary" part="primary" size=${size === 'lg' ? 'base' : 'sm'} variant="primary" @click=${() => this.#action('primary')}>${primary}</sp-button>` : nothing}
        </slot></div>` : nothing}
        ${this.learnMoreHref ? html`<a class="learn-more" part="learn-more" href=${this.learnMoreHref}>${this.learnMoreLabel || 'Learn more'}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12h14M13 6l6 6-6 6" /></svg></a>` : nothing}
      </div>
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-empty-state': SpEmptyState;
  }
}
