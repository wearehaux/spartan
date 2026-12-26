import { css } from 'lit';
import { calendarPartStyles } from './calendar-parts.styles.js';

// Calendar. The whole ui-calendar tree renders in this element's shadow root, because ui-sdk parts bind to
// their root through DOM ancestry. The anatomy, color, size and motion live in calendar-parts.styles.ts,
// which the Date Picker popup shares. The host is an inline block that never grows past its container.
export const calendarStyles = [calendarPartStyles, css`
  :host { display: inline-block; max-inline-size: 100%; vertical-align: top; }
  :host([hidden]) { display: none; }
  * { box-sizing: border-box; }
`];
