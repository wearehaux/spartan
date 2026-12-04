import { LitElement, css, nothing } from 'lit';

/**
 * One option of an `sp-segmented-control`, as light DOM data. It renders nothing: the control reads
 * `value`, `label`, `disabled` and `icon-only` from its option children and draws every item itself,
 * because ui-sdk parts can only bind to their owner inside one shadow root. The attributes are
 * reflected, so changing a property updates the control.
 *
 * Put an icon for the option in a direct child of the *control* with `slot="icon-<value>"`, not
 * inside this element.
 */
export class SpSegmentedControlOption extends LitElement {
  static override styles = css`
    :host {
      display: none;
    }
  `;

  static override properties = {
    value: { reflect: true },
    label: { reflect: true },
    disabled: { type: Boolean, reflect: true },
    icon: { reflect: true },
    iconOnly: { type: Boolean, reflect: true, attribute: 'icon-only' },
  };

  /** What the control's value becomes when this option is checked. Must be unique and not empty. */
  declare value: string;
  /** The option's text. When empty, the element's text content is used. */
  declare label: string;
  /** Skips the option: arrow keys pass it and it cannot be checked. */
  declare disabled: boolean;
  /** Name of the control slot that holds this option's icon. Defaults to `icon-<value>`. */
  declare icon: string;
  /** Hides the text and keeps it as the accessible name. Needs an icon. */
  declare iconOnly: boolean;

  constructor() {
    super();
    this.value = '';
    this.label = '';
    this.disabled = false;
    this.icon = '';
    this.iconOnly = false;
  }

  override render() {
    return nothing;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-segmented-control-option': SpSegmentedControlOption;
  }
}
