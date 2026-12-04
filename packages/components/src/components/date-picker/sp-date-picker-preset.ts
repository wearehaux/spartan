import { LitElement, css } from 'lit';

/**
 * One quick choice in an `sp-date-picker` popup, such as "Last 7 days". A hidden data carrier: it renders
 * nothing, and the date picker reads its `value` and text to build a ui-sdk preset in its own shadow root.
 * In range mode `value` holds `start,end`, like `2026-10-10,2026-10-16`. A preset that is `hidden`,
 * `inert` or `disabled`, or whose dates cannot be picked, is left out or disabled.
 */
export class SpDatePickerPreset extends LitElement {
  static override styles = css`:host { display: none !important; }`;
  static override properties = { value: { reflect: true }, disabled: { type: Boolean, reflect: true } };
  declare value: string;
  declare disabled: boolean;
  constructor() { super(); this.value = ''; this.disabled = false; }
  override render() { return null; }
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-date-picker-preset': SpDatePickerPreset;
  }
}
