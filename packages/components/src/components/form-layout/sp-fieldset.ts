import { LitElement, html, nothing, type PropertyValues } from 'lit';
import { fieldsetStyles } from './sp-form-layout.styles.js';

/**
 * A group of related controls, such as a set of notification switches, with a legend and a description. It
 * renders a native `fieldset`, so the slotted controls are announced as one named group. A native fieldset
 * does not disable slotted form controls, so `disabled` sets `disabled` on each child element that has it and
 * restores the child's own value afterwards.
 *
 * @slot - The grouped fields.
 * @slot legend - Rich legend content, instead of the `legend` property.
 * @slot description - Rich description, instead of the `description` property.
 * @csspart root - The native fieldset.
 * @csspart legend - The legend.
 * @csspart description - The description.
 * @csspart content - The wrapper around the fields.
 */
export class SpFieldset extends LitElement {
  static override styles = fieldsetStyles;
  static override properties = { legend: {}, description: {}, disabled: { type: Boolean, reflect: true } };
  /** Legend text that names the group. */
  declare legend: string;
  /** Supporting text for the whole group. */
  declare description: string;
  /** Disables every child that has a `disabled` property. */
  declare disabled: boolean;
  #managed = new Map<Element, boolean>();
  #observer: MutationObserver | undefined;

  constructor() { super(); this.legend = ''; this.description = ''; this.disabled = false; }
  override connectedCallback() {
    super.connectedCallback();
    this.#observer ??= new MutationObserver(() => { this.requestUpdate(); this.#propagate(); });
    this.#observer.observe(this, { childList: true, attributes: true, attributeFilter: ['slot'], subtree: true, characterData: true });
  }
  override disconnectedCallback() { this.#observer?.disconnect(); super.disconnectedCallback(); }
  protected override updated(changed: PropertyValues<this>) { if (changed.has('disabled')) this.#propagate(); }

  #propagate() {
    const children = [...this.children].filter(el => !el.hasAttribute('slot') && 'disabled' in el) as (Element & { disabled: boolean })[];
    if (this.disabled) for (const el of children) { if (!this.#managed.has(el)) this.#managed.set(el, el.disabled); if (!el.disabled) el.disabled = true; }
    else { for (const [el, original] of this.#managed) (el as Element & { disabled: boolean }).disabled = original; this.#managed.clear(); }
  }
  #hasSlot(name: string) { return [...this.children].some(el => el.getAttribute('slot') === name); }

  override render() {
    const hasLegend = !!this.legend?.trim() || this.#hasSlot('legend');
    const hasDescription = !!this.description?.trim() || this.#hasSlot('description');
    return html`<fieldset class="root" part="root" ?data-disabled=${this.disabled} aria-describedby=${hasDescription ? 'description' : nothing}>
      <legend class="legend" part="legend" ?hidden=${!hasLegend}><slot name="legend">${this.legend}</slot></legend>
      <div id="description" class="description" part="description" ?hidden=${!hasDescription}><slot name="description">${this.description}</slot></div>
      <div class="content" part="content"><slot></slot></div>
    </fieldset>`;
  }
}

declare global { interface HTMLElementTagNameMap { 'sp-fieldset': SpFieldset; } }
