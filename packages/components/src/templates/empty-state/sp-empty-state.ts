import { LitElement, html, nothing } from 'lit';
import '../../components/button/define.js';
import { emptyStateStyles } from './sp-empty-state.styles.js';
import { icon } from '../../icons/icon.js';
import { arrowRightBold, magnifyingGlass, tray, warning } from '../../icons/phosphor.js';

export type EmptyStateSize = 'sm' | 'md' | 'lg';
export type EmptyStateKind = 'default' | 'search' | 'error';
export interface EmptyStateActionDetail { action: 'primary' | 'secondary' }

const GLYPHS: Record<EmptyStateKind, string> = {
  default: tray,
  search: magnifyingGlass,
  error: warning,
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
            <span class="tile">${icon(GLYPHS[kind])}</span>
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
        ${this.learnMoreHref ? html`<a class="learn-more" part="learn-more" href=${this.learnMoreHref}>${this.learnMoreLabel || 'Learn more'}${icon(arrowRightBold)}</a>` : nothing}
      </div>
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-empty-state': SpEmptyState;
  }
}
