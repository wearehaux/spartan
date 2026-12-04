import { LitElement, html } from 'lit';
import { carrierStyles } from './menu.styles.js';
import type { SpDropdownMenu } from './sp-dropdown-menu.js';

/**
 * Base of every Dropdown Menu child element. A carrier describes one part of the menu through its tag name,
 * attributes and content, and draws nothing: it is hidden, so it never appears outside its parent.
 * `sp-dropdown-menu` reads the carriers and renders the whole menu in its own shadow root, which is how
 * ui-sdk binds its parts. Properties are backed by attributes, so a change from script reaches the parent
 * as an ordinary attribute mutation.
 */
export abstract class SpDropdownMenuCarrier extends LitElement {
  static override styles = carrierStyles;

  protected override render() { return html`<slot></slot>`; }

  /** The menu this element belongs to. */
  get owner(): SpDropdownMenu | null { return this.closest('sp-dropdown-menu'); }

  protected text(name: string) { return this.getAttribute(name) ?? ''; }
  protected setText(name: string, next: string) { this.setAttribute(name, next); }
  protected flag(name: string) { return this.hasAttribute(name); }
  protected setFlag(name: string, next: boolean) { this.toggleAttribute(name, Boolean(next)); }

  /** Whether the element takes part in the menu: not `hidden` or `inert` itself or through a carrier ancestor. */
  get available() { return !this.closest('[hidden],[inert]'); }
}
