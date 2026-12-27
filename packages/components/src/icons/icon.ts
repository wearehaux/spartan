import { html, nothing } from 'lit';

/** A decorative Phosphor icon that follows the text color. It is hidden from assistive technology; name the control that holds it. */
export const icon = (path: string, className?: string) =>
  html`<svg class=${className ?? nothing} viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" focusable="false"><path d=${path}></path></svg>`;
