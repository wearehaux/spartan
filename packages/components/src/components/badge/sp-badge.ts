import { LitElement, html } from 'lit';
import { badgeStyles } from './sp-badge.styles.js';

export type BadgeVariant = 'solid' | 'soft' | 'outline';
export type BadgeTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';
export type BadgeSize = 'sm' | 'md' | 'lg';

/**
 * A small status or label pill. It is purely presentational: it has no role, no focus stop, and
 * no events. The label text carries the meaning, so a tone is never the only signal.
 *
 * `variant` picks the treatment (solid, soft, outline) and `tone` the meaning. The size sets type
 * and padding; height and spacing follow the Density collection. Layout uses logical properties,
 * so an inherited or nested `dir` mirrors the leading icon and dot.
 *
 * @slot - Badge label.
 * @slot start - Optional leading icon. It is decorative and hidden from assistive technology.
 * @csspart base - The pill container.
 * @csspart dot - The dot indicator, rendered when `dot` is set.
 * @csspart icon - The wrapper around the `start` slot.
 * @csspart label - The wrapper around the label, which truncates when the badge is too narrow.
 */
export class SpBadge extends LitElement {
  static override styles = badgeStyles;

  static override properties = {
    variant: { reflect: true },
    tone: { reflect: true },
    size: { reflect: true },
    dot: { type: Boolean, reflect: true },
  };

  /** Visual treatment: a filled pill, a tinted pill, or a bordered transparent pill. */
  declare variant: BadgeVariant;
  /** Meaning of the badge. `primary` follows the Brand hue; the others are semantic status roles. */
  declare tone: BadgeTone;
  /** Type size, padding, and minimum height. Density modes scale spacing and height. */
  declare size: BadgeSize;
  /** Shows a leading dot indicator in the current text color. Decorative. */
  declare dot: boolean;

  constructor() {
    super();
    this.variant = 'soft';
    this.tone = 'neutral';
    this.size = 'md';
    this.dot = false;
  }

  override render() {
    return html`<span class="base" part="base">
      ${this.dot ? html`<span class="dot" part="dot" aria-hidden="true"></span>` : null}
      <span class="icon" part="icon" aria-hidden="true"><slot name="start" @slotchange=${this.#iconChange}></slot></span>
      <span class="label" part="label"><slot></slot></span>
    </span>`;
  }

  // The icon frame takes no space until something is slotted.
  #iconChange(event: Event) {
    const slot = event.target as HTMLSlotElement;
    slot.parentElement!.classList.toggle('has-content', slot.assignedNodes().length > 0);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-badge': SpBadge;
  }
}
