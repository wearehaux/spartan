import { LitElement, html } from 'lit';
import { separatorStyles } from './sp-separator.styles.js';
import { inBrowser } from '../shared/ui-sdk.js';

if (inBrowser) void import('@ui-sdk/web/separator');

export type SeparatorOrientation = 'horizontal' | 'vertical';

/**
 * A non-interactive divider between groups of content. It never takes focus.
 *
 * Without a label it renders one ui-sdk `<ui-separator>` in its shadow root. That line has
 * `role="separator"` and `aria-orientation`, or `role="none"` when `decorative` is set.
 *
 * With slotted label text (the "or" divider) the label is the content a reader should hear, so
 * both lines are decorative (`role="none"`) and the label is read as plain text. The ARIA
 * separator role cannot expose text of its own, so `decorative` has no further effect there.
 *
 * `inset` indents the line from the start edge (the top and bottom of a vertical line), to align
 * it with content such as list text after an icon or avatar. A vertical divider takes the height
 * of its flex row (`align-self: stretch`). Give it a height of its own outside a row.
 *
 * @slot - Optional label centered between two lines.
 * @csspart base - The wrapper around the lines and the label.
 * @csspart line - A line. A labeled divider has two.
 * @csspart label - The label text wrapper.
 */
export class SpSeparator extends LitElement {
  static override styles = separatorStyles;

  static override properties = {
    orientation: { reflect: true },
    decorative: { type: Boolean, reflect: true },
    inset: { type: Boolean, reflect: true },
    _hasLabel: { state: true },
  };

  /** Which way the line runs. A vertical divider separates items in a row. */
  declare orientation: SeparatorOrientation;
  /** Hides an unlabeled line from assistive technology (`role="none"`). For a purely visual line. */
  declare decorative: boolean;
  /** Indents the line from its start edge, or from both ends when vertical. */
  declare inset: boolean;
  declare _hasLabel: boolean;

  constructor() {
    super();
    this.orientation = 'horizontal';
    this.decorative = false;
    this.inset = false;
    this._hasLabel = false;
  }

  override render() {
    const orientation = this.orientation === 'vertical' ? 'vertical' : 'horizontal';
    const lineDecorative = this.decorative || this._hasLabel;
    return html`
      <div class="root" part="base">
        <ui-separator class="line" part="line" orientation=${orientation} ?decorative=${lineDecorative}></ui-separator>
        <span class="label" part="label" ?hidden=${!this._hasLabel}><slot @slotchange=${this.#labelChange}></slot></span>
        <ui-separator class="line" part="line" orientation=${orientation} decorative ?hidden=${!this._hasLabel}></ui-separator>
      </div>
    `;
  }

  // Whitespace between tags is not a label.
  #labelChange(event: Event) {
    const nodes = (event.target as HTMLSlotElement).assignedNodes({ flatten: true });
    this._hasLabel = nodes.some(node => node.nodeType === Node.ELEMENT_NODE || !!node.textContent?.trim());
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-separator': SpSeparator;
  }
}
