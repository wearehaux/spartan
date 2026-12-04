import { LitElement, css, nothing } from 'lit';
import type { SpRadioGroup } from './sp-radio-group.js';

export type RadioItemAppearance = 'plain' | 'boxed';
export type RadioItemPlacement = 'start' | 'end';

/**
 * Describes one option of an `sp-radio-group` and carries no visuals. The group reads `value`, `label`,
 * `description`, `disabled`, `invalid`, `appearance`, `placement` and the name attributes from its item
 * children (and the text of their `label` and `description` slots, or default text), then draws every radio in
 * its own shadow root, because ui-sdk parts can only bind to their owner inside one shadow root. The carrier
 * is hidden, so it never appears outside its group. Its attributes are reflected, so changing a property
 * updates the group.
 *
 * Label and description slots on the carrier are read as plain text. For rich markup in an option, give the
 * group a direct child with `slot="label-<value>"` or `slot="description-<value>"` instead.
 *
 * Selection belongs to the group: read `checked` here, and write `value` on the group.
 *
 * @attr value - What the group's value becomes when this option is checked. Unique and not empty.
 * @attr label - The option's name. Falls back to the `label` slot, then the default slot.
 * @attr description - Supporting text. Falls back to the `description` slot.
 * @attr disabled - Skips the option: arrow keys pass it and it cannot be checked.
 * @attr invalid - Local invalid appearance. Group validation stays group-owned.
 * @attr appearance - `plain` or `boxed`.
 * @attr placement - `start` or `end`: the side of the radio, in the inherited writing direction.
 * @attr aria-label - Explicit accessible name.
 * @attr labelled-by - Space-separated ids of elements that name the option.
 * @attr described-by - Space-separated ids of elements that describe the option.
 * @slot label - Option name. Read as text.
 * @slot description - Option detail. Read as text.
 * @slot - Option name when no label slot is given. Read as text.
 */
export class SpRadioGroupItem extends LitElement {
  static override styles = css`
    :host {
      display: none !important;
    }
  `;

  static override properties = {
    value: { reflect: true },
    disabled: { type: Boolean, reflect: true },
    invalid: { type: Boolean, reflect: true },
    appearance: { reflect: true },
    placement: { reflect: true },
    label: { reflect: true },
    description: { reflect: true },
    ariaLabel: { attribute: 'aria-label' },
    labelledBy: { attribute: 'labelled-by' },
    describedBy: { attribute: 'described-by' },
  };

  declare value: string;
  declare disabled: boolean;
  declare invalid: boolean;
  declare appearance: RadioItemAppearance;
  declare placement: RadioItemPlacement;
  declare label: string;
  declare description: string;
  declare ariaLabel: string | null;
  declare labelledBy: string;
  declare describedBy: string;

  constructor() {
    super();
    this.value = '';
    this.disabled = false;
    this.invalid = false;
    this.appearance = 'plain';
    this.placement = 'start';
    this.label = '';
    this.description = '';
    this.ariaLabel = null;
    this.labelledBy = '';
    this.describedBy = '';
  }

  get #owner() {
    return this.closest('sp-radio-group') as SpRadioGroup | null;
  }

  /** Whether the group's value is this option's value. Derived: write `value` on the group instead. */
  get checked() {
    return this.#owner?.isChecked(this) ?? false;
  }

  /** The radio element the group draws for this option, or null before the group has rendered. */
  get control(): HTMLElement | null {
    return this.#owner?.controlFor(this) ?? null;
  }

  /** Checks this option, as a press would. A disabled option or group ignores it. */
  override click() {
    this.#owner?.activate(this);
  }

  /** Moves focus to this option's radio. */
  override focus(options?: FocusOptions) {
    this.control?.focus(options);
  }

  protected override render() {
    return nothing;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-radio-group-item': SpRadioGroupItem;
  }
}
