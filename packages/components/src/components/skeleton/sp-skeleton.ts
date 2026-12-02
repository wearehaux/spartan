import { LitElement, html, nothing } from 'lit';
import { skeletonStyles } from './sp-skeleton.styles.js';

export type SkeletonVariant = 'text' | 'circle' | 'rect';

// A bare number such as "48" is read as pixels, so `width="48"` works like `width="48px"`.
const toLength = (value: string | undefined) => {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;
  return /^\d+(\.\d+)?$/.test(trimmed) ? `${trimmed}px` : trimmed;
};

/**
 * A loading placeholder that reserves the space of content that has not arrived yet.
 *
 * Purely presentational: it has no interaction and no form value. By default it is hidden from
 * assistive technology (`aria-hidden`), because the loading state belongs to the container that
 * owns the content (set `aria-busy` there). Set `label` to expose it instead as a polite
 * `role="status"` region with a visually hidden message, for a skeleton that stands alone.
 *
 * Variants: `text` draws `lines` bars (the last one shorter when there is more than one), `circle`
 * draws a round avatar-like shape, `rect` draws a block (image, card, button). Size it with the
 * `width` and `height` properties, or with the `--skeleton-width` and `--skeleton-height` custom
 * properties set on the host or an ancestor. For `text`, `height` is the height of each line.
 *
 * The shimmer is a soft highlight sweeping along the fill. Under `prefers-reduced-motion: reduce`
 * the sweep stops and the placeholder stays a static fill. Layout follows the inherited `dir`: the
 * sweep runs from the start side. Radii follow the active style, density scales the line height
 * and spacing, and every color comes from semantic roles, so all five theme settings apply.
 *
 * @csspart base - The wrapper that carries the status role or `aria-hidden`.
 * @csspart shape - Each drawn shape: one per line for `text`, a single one for `circle` and `rect`.
 * @cssprop [--skeleton-width] - Width of the shape (container width for `text`). Overridden by the `width` property.
 * @cssprop [--skeleton-height] - Height of the shape (of each line for `text`). Overridden by the `height` property.
 */
export class SpSkeleton extends LitElement {
  static override styles = skeletonStyles;

  static override properties = {
    variant: { reflect: true },
    lines: { type: Number, reflect: true },
    width: {},
    height: {},
    label: {},
  };

  /** Shape of the placeholder. */
  declare variant: SkeletonVariant;
  /** Number of text lines. Used by `text` only. With more than one, the last line is shorter. */
  declare lines: number;
  /** CSS width, such as `12rem` or `50%`. A bare number means pixels. */
  declare width: string | undefined;
  /** CSS height, such as `2rem`. A bare number means pixels. For `text`, the height of each line. */
  declare height: string | undefined;
  /** When set, exposes the skeleton as `role="status"` with this visually hidden text. */
  declare label: string | undefined;

  constructor() {
    super();
    this.variant = 'rect';
    this.lines = 1;
    this.width = undefined;
    this.height = undefined;
    this.label = undefined;
  }

  // Lengths go through setProperty, so a value is parsed as one declaration and cannot inject rules.
  protected override updated() {
    const base = this.renderRoot.querySelector<HTMLElement>('.base');
    if (!base) return;
    for (const [name, value] of [['--_w', toLength(this.width)], ['--_h', toLength(this.height)]] as const) {
      if (value) base.style.setProperty(name, value);
      else base.style.removeProperty(name);
    }
  }

  override render() {
    const label = this.label?.trim();
    const count = this.variant === 'text' ? Math.max(1, Math.min(100, Math.floor(this.lines) || 1)) : 1;
    return html`
      <div part="base" class="base" role=${label ? 'status' : nothing} aria-hidden=${label ? nothing : 'true'}>
        ${label ? html`<span class="label">${label}</span>` : nothing}
        <div class="shapes" aria-hidden="true">
          ${Array.from({ length: count }, () => html`<span part="shape" class="shape"></span>`)}
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-skeleton': SpSkeleton;
  }
}
