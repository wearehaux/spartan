import { html, nothing } from 'lit';
import { BinarySelectionControl } from '../shared/binary-selection.js';
import { checkboxStyles } from './sp-checkbox.styles.js';

/** Checkbox adds mixed state and its owned indicator to the shared ui-sdk selection control. */
export class SpCheckbox extends BinarySelectionControl {
  static override styles = checkboxStyles;
  static override properties = { ...BinarySelectionControl.properties, indeterminate: { type: Boolean } };
  declare indeterminate: boolean;
  constructor() { super(); this.indeterminate = false; }
  protected override get mixedState() { return this.indeterminate; }
  protected override set mixedState(value: boolean) { this.indeterminate = value; }
  protected override renderControl(s: Parameters<BinarySelectionControl['renderControl']>[0]) {
    return html`<ui-checkbox class="control" part="input" .checked=${s.checked} ?disabled=${s.disabled} ?required=${s.required} aria-invalid=${s.invalid ? 'true' : nothing} @checkedchange=${s.onChange}></ui-checkbox>`;
  }
  // The mark stays rendered while off, so checking it can transition in instead of appearing from display none.
  protected override renderIndicator() {
    return html`<span class="mark" part="indicator" ?data-mixed=${this.indeterminate} ?data-off=${!this.checked && !this.indeterminate}></span>`;
  }
}
declare global { interface HTMLElementTagNameMap { 'sp-checkbox': SpCheckbox; } }
