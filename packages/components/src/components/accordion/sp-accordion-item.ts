import { LitElement, css, html } from 'lit';

/**
 * A non-rendering data carrier for `<sp-accordion>`. It owns no ui-sdk parts: the accordion reads its
 * attributes to build the item and projects the carrier itself into the item's panel, so its
 * children are the panel content.
 *
 * ```html
 * <sp-accordion>
 *   <sp-accordion-item id="shipping" heading="Shipping options" default-open>Standard and express.</sp-accordion-item>
 * </sp-accordion>
 * ```
 *
 * The title attribute is named `heading` because a `title` attribute would show a native tooltip
 * over the whole panel. The accordion sets the `slot` attribute on the carrier, so do not set it.
 *
 * @slot - The panel content.
 */
export class SpAccordionItem extends LitElement {
  static override styles = css`
    :host {
      display: block;
    }

    :host([hidden]) {
      display: none;
    }
  `;

  static override properties = {
    heading: { reflect: true },
    disabled: { type: Boolean, reflect: true },
    defaultOpen: { type: Boolean, attribute: 'default-open', reflect: true },
  };

  /** The trigger text. Rich trigger content goes in a `trigger-<id>` slot on the accordion. */
  declare heading: string;
  /** Prevents this item from opening or closing. Its trigger stays focusable. */
  declare disabled: boolean;
  /** Starts the item open when the accordion has no `value` of its own. */
  declare defaultOpen: boolean;

  constructor() {
    super();
    this.heading = '';
    this.disabled = false;
    this.defaultOpen = false;
  }

  override updated() {
    this.dispatchEvent(new Event('sp-accordion-item-update', { bubbles: true }));
  }

  override render() {
    return html`<slot></slot>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-accordion-item': SpAccordionItem;
  }
}
