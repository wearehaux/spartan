import { LitElement, css, html } from 'lit';

// `!important` wins over page rules, so a carrier never shows outside its parent.
const hidden = css`
  :host { display: none !important; }
`;

/**
 * Groups options and carries no visuals. `sp-select` renders the group, its label and its options in
 * its own shadow root. Name the group with `label`, or with a nested `sp-select-label`. Hide or `inert`
 * the group to remove all its options from the list.
 *
 * @attr label - The group heading.
 * @slot - `sp-select-item` and `sp-select-label` children.
 */
export class SpSelectGroup extends LitElement {
  static override styles = hidden;
  protected override render() { return html`<slot></slot>`; }
  get label() { return this.getAttribute('label') ?? ''; }
  set label(next: string) { this.setAttribute('label', String(next ?? '')); }
}

/**
 * The heading of a group, as text, and carries no visuals. Place it inside `sp-select-group`.
 *
 * @slot - The heading text.
 */
export class SpSelectLabel extends LitElement {
  static override styles = hidden;
  protected override render() { return html`<slot></slot>`; }
}

/** A separator between options or groups, and carries no visuals. */
export class SpSelectSeparator extends LitElement {
  static override styles = hidden;
  protected override render() { return html`<slot></slot>`; }
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-select-group': SpSelectGroup;
    'sp-select-label': SpSelectLabel;
    'sp-select-separator': SpSelectSeparator;
  }
}
