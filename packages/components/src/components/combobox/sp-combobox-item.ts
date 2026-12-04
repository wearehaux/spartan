import { SpSelectItem } from '../select/sp-select-item.js';
import { SpSelectGroup, SpSelectSeparator } from '../select/sp-select-group.js';

/**
 * Describes one option of `sp-combobox` and carries no visuals. It reads like `sp-select-item`, plus
 * `keywords`: extra comma-separated words that filtering matches without showing them.
 *
 * ```html
 * <sp-combobox-item value="de" keywords="deutschland">Germany</sp-combobox-item>
 * ```
 *
 * @attr value - Unique, non-empty value.
 * @attr label - Explicit label: the text filtering matches and the input shows once chosen.
 * @attr description - Secondary text.
 * @attr keywords - Comma-separated words that also match.
 * @attr disabled - The option cannot be chosen.
 * @slot - The label text.
 * @slot start - A decorative icon, cloned into the option.
 * @slot description - Secondary text, read as plain text.
 */
export class SpComboboxItem extends SpSelectItem {
  get keywords() { return this.getAttribute('keywords') ?? ''; }
  set keywords(next: string) { this.setAttribute('keywords', String(next ?? '')); }
}

/**
 * Groups `sp-combobox-item` children under a heading, and carries no visuals. Name it with `label`.
 * A group whose options all filter out disappears with them.
 *
 * @attr label - The group heading.
 */
export class SpComboboxGroup extends SpSelectGroup {}

/** A separator between options or groups, and carries no visuals. */
export class SpComboboxSeparator extends SpSelectSeparator {}

declare global {
  interface HTMLElementTagNameMap {
    'sp-combobox-item': SpComboboxItem;
    'sp-combobox-group': SpComboboxGroup;
    'sp-combobox-separator': SpComboboxSeparator;
  }
}
