import { SpDropdownMenuCarrier } from './carrier.js';
import { accessibleLabelText } from '../shared/accessible-label.js';
import type { SpDropdownMenuRadioGroup } from './sp-dropdown-menu-content.js';
import type { SpDropdownMenuSub } from './sp-dropdown-menu.js';

export const contentSelector = 'sp-dropdown-menu-content,sp-dropdown-menu-sub-content';
export const itemSelector = 'sp-dropdown-menu-item,sp-dropdown-menu-checkbox-item,sp-dropdown-menu-radio-item,sp-dropdown-menu-sub-trigger';

/**
 * Carries one action row. It draws nothing: `sp-dropdown-menu` reads it and renders the row in its own
 * shadow root. Not a form control; use `sp-select` for a submitted value.
 *
 * The default slot is the label, `slot="start"` a decorative icon, `slot="description"` a second line and
 * `slot="shortcut"` a hint such as an `sp-dropdown-menu-shortcut`. These are copied into the row, so
 * listeners attached to them do not carry over.
 *
 * @attr value - Reported in `sp-select`.
 * @attr label - Row text, used when the element has no content of its own and for typeahead.
 * @attr description - Second line, also the accessible description.
 * @attr disabled - Discoverable by keyboard but cannot activate.
 * @attr variant - `default` or `destructive`.
 * @attr inset - Reserves the indicator space at the start.
 * @attr stay-open - Keeps the menu open after the row activates.
 * @fires sp-select - A person activated the row, before it takes effect. Bubbles, composed, cancelable. `detail` is `{ value, originalEvent }`.
 */
export class SpDropdownMenuItem extends SpDropdownMenuCarrier {
  get value() { return this.text('value'); }
  set value(next: string) { this.setText('value', next); }
  get label() { return this.text('label'); }
  set label(next: string) { this.setText('label', next); }
  get description() { return this.text('description'); }
  set description(next: string) { this.setText('description', next); }
  get disabled() { return this.flag('disabled'); }
  set disabled(next: boolean) { this.setFlag('disabled', next); }
  get variant(): 'default' | 'destructive' { return this.text('variant') === 'destructive' ? 'destructive' : 'default'; }
  set variant(next: 'default' | 'destructive') { this.setText('variant', next); }
  get inset() { return this.flag('inset'); }
  set inset(next: boolean) { this.setFlag('inset', next); }
  get stayOpen() { return this.flag('stay-open'); }
  set stayOpen(next: boolean) { this.setFlag('stay-open', next); }

  /** The popup carrier this row sits in. */
  get menu() { return this.closest(contentSelector); }
  /** The text of the row, as typeahead and the accessible name read it. */
  get textValue() { return this.label.trim() || [...this.childNodes].filter(n => !(n instanceof Element) || !n.hasAttribute('slot')).map(n => n instanceof Element ? accessibleLabelText(n) : n.textContent).join(' ').replace(/\s+/g, ' ').trim(); }

  /** Activates the row like a press would, from the keyboard or the pointer. Does nothing while the menu is closed or the row is disabled. */
  activate(_originalEvent?: Event) { this.owner?.activateRow(this); }
  override click() { this.activate(); }
}

/**
 * Carries a row with a checked state. `checked` and `indeterminate` are current state with no form
 * semantics. Activating a mixed row checks it and clears the mixed state. Setting them from script is
 * silent. A person's choice fires `sp-change` with `{ checked }`.
 *
 * @attr checked - Whether the row is checked.
 * @attr indeterminate - Mixed state.
 * @fires sp-change - A person changed the state. Bubbles, composed. `detail` is `{ checked }`.
 */
export class SpDropdownMenuCheckboxItem extends SpDropdownMenuItem {
  get checked() { return this.flag('checked'); }
  set checked(next: boolean) { this.setFlag('checked', next); }
  get indeterminate() { return this.flag('indeterminate'); }
  set indeterminate(next: boolean) { this.setFlag('indeterminate', next); }
}

/**
 * Carries a row of an `sp-dropdown-menu-radio-group`. The group owns the current value, and this row is
 * checked when its `value` matches. Use a nonempty value that is unique within the group.
 */
export class SpDropdownMenuRadioItem extends SpDropdownMenuItem {
  /** Read only. True when this row is the group's checked row. */
  get checked() {
    const group = this.closest<SpDropdownMenuRadioGroup>('sp-dropdown-menu-radio-group');
    if (!group || !this.value || group.value !== this.value) return false;
    return group.items.find(i => i.value === this.value) === this;
  }
}

/**
 * Carries the row that opens a sub menu. It sits in an `sp-dropdown-menu-sub` beside an
 * `sp-dropdown-menu-sub-content`.
 */
export class SpDropdownMenuSubTrigger extends SpDropdownMenuItem {
  /** The sub menu this row opens. */
  get sub() { return this.parentElement as SpDropdownMenuSub | null; }
  override activate() { void this.sub?.show('first'); }
}
