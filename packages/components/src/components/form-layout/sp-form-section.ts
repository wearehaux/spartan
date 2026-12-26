import { LitElement, html, nothing } from 'lit';
import { formSectionStyles } from './sp-form-layout.styles.js';

export type FormSectionTone = 'default' | 'danger';

/**
 * One settings section: a heading and description beside its fields on a wide container, stacked above
 * them on a narrow one (a container query, so it follows the space it gets, not the viewport). The section is
 * a group named by its heading and described by its description.
 *
 * @slot - The fields, usually `sp-field` or `sp-fieldset` elements.
 * @slot heading - Rich heading content, instead of the `heading` property.
 * @slot description - Rich description, instead of the `description` property.
 * @slot actions - Section-level actions under the fields, for example a Danger zone button.
 * @csspart root - The section grid.
 * @csspart header - The heading and description column.
 * @csspart heading - The heading.
 * @csspart description - The description.
 * @csspart content - The fields column.
 * @csspart actions - The section actions.
 */
export class SpFormSection extends LitElement {
  static override styles = formSectionStyles;
  static override properties = {
    heading: {}, description: {}, tone: { reflect: true },
    headingLevel: { type: Number, attribute: 'heading-level' },
  };
  /** Heading text. */
  declare heading: string;
  /** Supporting text under the heading. */
  declare description: string;
  /** `danger` frames the section with the Danger border, for destructive settings. */
  declare tone: FormSectionTone;
  /** The heading's `aria-level`, 1 to 6. Defaults to 2. */
  declare headingLevel: number;
  #observer: MutationObserver | undefined;

  constructor() { super(); this.heading = ''; this.description = ''; this.tone = 'default'; this.headingLevel = 2; }
  override connectedCallback() {
    super.connectedCallback();
    this.#observer ??= new MutationObserver(() => this.requestUpdate());
    this.#observer.observe(this, { childList: true, attributes: true, attributeFilter: ['slot'], subtree: true, characterData: true });
  }
  override disconnectedCallback() { this.#observer?.disconnect(); super.disconnectedCallback(); }
  #hasSlot(name: string) { return [...this.children].some(el => el.getAttribute('slot') === name); }

  override render() {
    const hasHeading = !!this.heading?.trim() || this.#hasSlot('heading');
    const hasDescription = !!this.description?.trim() || this.#hasSlot('description');
    const level = Math.min(6, Math.max(1, Math.round(Number(this.headingLevel) || 2)));
    return html`<div class="root" part="root" role="group" data-tone=${this.tone === 'danger' ? 'danger' : 'default'}
        aria-labelledby=${hasHeading ? 'heading' : nothing} aria-describedby=${hasDescription ? 'description' : nothing}>
      <div class="header" part="header" ?hidden=${!hasHeading && !hasDescription}>
        <div id="heading" class="heading" part="heading" role="heading" aria-level=${level} ?hidden=${!hasHeading}><slot name="heading">${this.heading}</slot></div>
        <div id="description" class="description" part="description" ?hidden=${!hasDescription}><slot name="description">${this.description}</slot></div>
      </div>
      <div class="content" part="content">
        <slot></slot>
        <div class="actions" part="actions" ?hidden=${!this.#hasSlot('actions')}><slot name="actions"></slot></div>
      </div>
    </div>`;
  }
}

declare global { interface HTMLElementTagNameMap { 'sp-form-section': SpFormSection; } }
