import { SpDropdownMenuCarrier } from './carrier.js';
import type { SpDropdownMenuRadioItem } from './sp-dropdown-menu-item.js';

/**
 * Carries the popup of a menu: its size, placement, label and rows. It draws nothing. `sp-dropdown-menu`
 * reads it and renders the popup in its own shadow root.
 *
 * @attr label - Accessible name of the menu. Falls back to the trigger text.
 * @attr size - Popup width: `small`, `base` or `large`.
 * @attr side - Preferred side: `bottom` or `top`. It flips when there is no room.
 * @attr align - Alignment with the trigger: `start` or `end`.
 * @attr loop - Arrow keys wrap by default. `loop="false"` stops at the ends.
 * @slot header - Noninteractive context above the rows.
 * @slot footer - Noninteractive context below the rows.
 */
export class SpDropdownMenuContent extends SpDropdownMenuCarrier {
  get label() { return this.text('label'); }
  set label(next: string) { this.setText('label', next); }
  get size(): 'small' | 'base' | 'large' { const v = this.text('size'); return v === 'base' || v === 'large' ? v : 'small'; }
  set size(next: 'small' | 'base' | 'large') { this.setText('size', next); }
  get side(): 'bottom' | 'top' { return this.text('side') === 'top' ? 'top' : 'bottom'; }
  set side(next: 'bottom' | 'top') { this.setText('side', next); }
  get align(): 'start' | 'end' { return this.text('align') === 'end' ? 'end' : 'start'; }
  set align(next: 'start' | 'end') { this.setText('align', next); }
  get loop() { return this.getAttribute('loop') !== 'false'; }
  set loop(next: boolean) { this.setText('loop', String(Boolean(next))); }
  /** Whether this popup is showing. */
  get isOpen() { return this.owner?.isPopupOpen(this) ?? false; }
}

/** Carries the popup of a sub menu. It takes the same `size` and `label` as the root content. */
export class SpDropdownMenuSubContent extends SpDropdownMenuContent {}

/**
 * Carries a group of rows. Name it with `label`, or with a nested `sp-dropdown-menu-label`, which then
 * shows as the group heading.
 *
 * @attr label - Accessible name of the group.
 */
export class SpDropdownMenuGroup extends SpDropdownMenuCarrier {
  get label() { return this.text('label'); }
  set label(next: string) { this.setText('label', next); }
}

/**
 * Carries a group of mutually exclusive rows. The group owns the current `value`. Setting `value` from
 * script is silent. A person's choice fires `sp-change` with `{ value }`.
 *
 * @attr value - The value of the checked row.
 * @attr label - Accessible name of the group.
 */
export class SpDropdownMenuRadioGroup extends SpDropdownMenuGroup {
  get value() { return this.text('value'); }
  set value(next: string) { this.setText('value', next); }
  /** The radio rows this group owns. */
  get items() { return [...this.querySelectorAll<SpDropdownMenuRadioItem>('sp-dropdown-menu-radio-item')].filter(i => i.closest('sp-dropdown-menu-radio-group') === this); }
  /** Chooses a row like a person would, without a `sp-select` first. Fires `sp-change` when the value changes. */
  select(item: SpDropdownMenuRadioItem) {
    if (!item.value || item.closest('sp-dropdown-menu-radio-group') !== this || item.value === this.value) return;
    this.value = item.value;
    this.dispatchEvent(new CustomEvent('sp-change', { bubbles: true, composed: true, detail: { value: this.value } }));
  }
}

/** Carries a group heading or a standalone label. */
export class SpDropdownMenuLabel extends SpDropdownMenuCarrier {}

/** Carries a divider between rows. */
export class SpDropdownMenuSeparator extends SpDropdownMenuCarrier {}

/** Carries a shortcut hint for its item. Put it in the item with `slot="shortcut"`. It installs no key binding. */
export class SpDropdownMenuShortcut extends SpDropdownMenuCarrier {}
