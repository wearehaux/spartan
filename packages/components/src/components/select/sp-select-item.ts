import { LitElement, css, html } from 'lit';
import { accessibleLabelText } from '../shared/accessible-label.js';

/** The plain text of an option or label: its `label` attribute, else its text, skipping `slot` children. */
export function carrierText(el: Element, skipSlotted = true): string {
  const label = el.getAttribute('label')?.trim();
  if (label) return label;
  // Text and elements only: Lit leaves comment markers between the nodes it renders.
  return [...el.childNodes]
    .filter(node => node instanceof Element ? !(skipSlotted && node.hasAttribute('slot')) : node.nodeType === Node.TEXT_NODE)
    .map(node => (node instanceof Element ? accessibleLabelText(node) : node.textContent))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Describes one option and carries no visuals. `sp-select` reads `value`, `label`, `description` and
 * `disabled`, plus the text and a `slot="start"` / `slot="description"` child, then renders the option in
 * its own shadow root. The carrier itself is hidden, so it never appears outside its parent.
 *
 * ```html
 * <sp-select-item value="home" description="Saved address"><span slot="start">⌂</span>Home</sp-select-item>
 * ```
 *
 * `label` is the explicit trigger, typeahead and accessible name. Without it the default text is used.
 * A `slot="start"` child is a decorative icon: the select clones it into the option. A
 * `slot="description"` child supplies the option's description in place of the `description` attribute.
 *
 * @attr value - Unique, non-empty value.
 * @attr label - Explicit label.
 * @attr description - Secondary text.
 * @attr disabled - The option cannot be chosen.
 * @slot - The label text.
 * @slot start - A decorative icon, cloned into the option.
 * @slot description - Secondary text, read as plain text.
 */
export class SpSelectItem extends LitElement {
  // `!important` wins over page rules such as `sp-select-item { display: block }`, so a carrier never shows.
  static override styles = css`
    :host { display: none !important; }
  `;

  protected override render() { return html`<slot></slot>`; }

  get value() { return this.getAttribute('value') ?? ''; }
  set value(next: string) { this.setAttribute('value', String(next ?? '')); }
  get label() { return this.getAttribute('label') ?? ''; }
  set label(next: string) { this.setAttribute('label', String(next ?? '')); }
  get description() { return this.getAttribute('description') ?? ''; }
  set description(next: string) { this.setAttribute('description', String(next ?? '')); }
  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(next: boolean) { this.toggleAttribute('disabled', Boolean(next)); }
  /** The text the trigger shows and typeahead matches. */
  get textValue() { return carrierText(this); }
  /** The plain-text description. */
  get descriptionText() {
    return this.description.trim() || [...this.querySelectorAll(':scope > [slot="description"]')].map(accessibleLabelText).join(' ').trim();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-select-item': SpSelectItem;
  }
}
