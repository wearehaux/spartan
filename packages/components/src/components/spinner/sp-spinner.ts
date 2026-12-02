import { LitElement, html, nothing } from 'lit';
import { spinnerStyles } from './sp-spinner.styles.js';

export type SpinnerVariant = 'ring' | 'dots';
export type SpinnerSize = 'sm' | 'md' | 'lg';

/**
 * A loading indicator. `ring` is a rotating arc for waiting on an action or a region. `dots` is a
 * three-dot pulse for a thinking or typing state. It draws in `currentColor`, so it takes the color
 * of its container, and its size follows the Density control icon sizes.
 *
 * The indicator exposes `role="status"` with a visually hidden `label` (default "Loading"). Set
 * `label=""` to make it purely decorative, for example inside a button that already announces
 * its own busy state. Under `prefers-reduced-motion` the motion becomes a slow opacity pulse.
 *
 * @slot - Optional accessible label content. Overrides the `label` text.
 * @csspart base - The status container.
 * @csspart indicator - The ring or the dots wrapper.
 * @csspart dot - Each dot, in the `dots` variant.
 * @csspart label - The visually hidden label.
 */
export class SpSpinner extends LitElement {
  static override styles = spinnerStyles;

  static override properties = {
    variant: { reflect: true },
    size: { reflect: true },
    label: { reflect: true },
  };

  /** Indicator shape: a rotating arc or a three-dot pulse. */
  declare variant: SpinnerVariant;
  /** Indicator size. Density modes scale each step. */
  declare size: SpinnerSize;
  /** Accessible name announced to assistive technology. An empty string hides the spinner from it. */
  declare label: string;

  constructor() {
    super();
    this.variant = 'ring';
    this.size = 'md';
    this.label = 'Loading';
  }

  override render() {
    const decorative = this.label === '';
    return html`<span class="base" part="base" role=${decorative ? nothing : 'status'} aria-hidden=${decorative ? 'true' : nothing}>${
      this.variant === 'dots'
        ? html`<span class="indicator dots" part="indicator" aria-hidden="true"><span class="dot" part="dot"></span><span class="dot" part="dot"></span><span class="dot" part="dot"></span></span>`
        : html`<span class="indicator ring" part="indicator" aria-hidden="true"></span>`
    }${decorative ? nothing : html`<span class="label" part="label"><slot>${this.label}</slot></span>`}</span>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-spinner': SpSpinner;
  }
}
