import { css } from 'lit';
import { motionDuration, motionEasing } from '../shared/motion.js';

// Motion: a loaded image fades in over the initials or glyph across the Motion fast duration on the standard
// curve, and the fallback stays visible underneath until the fade ends, so the frame never flashes empty.
// Opacity only, so reduced motion keeps it.
export const avatarStyles = css`
  :host { --_fade-duration: ${motionDuration('fast')}; --_ease-fade: ${motionEasing('standard')}; --_size: var(--sp-avatar-size-40); --_icon-size: var(--sp-avatar-icon-size-40); --_font-size: var(--sp-avatar-initials-font-size-40); --_line-height: var(--sp-avatar-initials-line-height-40); --_radius: var(--sp-radius-pill); display: inline-block; flex: none; vertical-align: middle; color: var(--sp-color-foreground-default); font-family: var(--sp-font-family-body), sans-serif; }
  :host([size=sm]) { --_size: var(--sp-avatar-size-32); --_icon-size: var(--sp-avatar-icon-size-32); --_font-size: var(--sp-avatar-initials-font-size-32); --_line-height: var(--sp-avatar-initials-line-height-32); }
  :host([size=lg]) { --_size: var(--sp-avatar-size-48); --_icon-size: var(--sp-avatar-icon-size-48); --_font-size: var(--sp-avatar-initials-font-size-48); --_line-height: var(--sp-avatar-initials-line-height-48); }
  :host([size=xl]) { --_size: var(--sp-avatar-size-64); --_icon-size: var(--sp-avatar-icon-size-64); --_font-size: var(--sp-avatar-initials-font-size-64); --_line-height: var(--sp-avatar-initials-line-height-64); }
  :host([shape=square]) { --_radius: min(var(--sp-style-field-radius), calc(var(--_size) / 4)); }
  :host([hidden]) { display: none; }
  * { box-sizing: border-box; }
  .root { position: relative; display: block; inline-size: var(--_size); block-size: var(--_size); }
  .frame { position: absolute; inset: 0; display: grid; place-items: center; overflow: hidden; border-radius: var(--_radius); background: var(--sp-color-surface-muted); color: var(--sp-color-foreground-default); user-select: none; }
  .initials { font-size: var(--_font-size); line-height: var(--_line-height); font-weight: var(--sp-font-weight-emphasis); letter-spacing: var(--sp-type-caption-letter-spacing); text-transform: uppercase; white-space: nowrap; }
  .icon { display: grid; place-items: center; inline-size: var(--_icon-size); block-size: var(--_icon-size); color: var(--sp-color-foreground-muted); }
  .icon svg, ::slotted(*) { max-inline-size: 100%; max-block-size: 100%; }
  .icon svg { inline-size: 100%; block-size: 100%; fill: currentColor; }
  .image { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; object-fit: cover; opacity: 0; transition: opacity var(--_fade-duration) var(--_ease-fade); }
  .fallback { transition: visibility var(--_fade-duration); }
  .root[data-state=loaded] .image { opacity: 1; }
  .root[data-state=loaded] .fallback { visibility: hidden; }
  .status { position: absolute; inset-block-end: 0; inset-inline-end: 0; inline-size: calc(var(--_size) * 0.3); block-size: calc(var(--_size) * 0.3); border-radius: var(--sp-radius-pill); border: var(--sp-border-width-emphasis) solid var(--sp-color-surface-default); background: var(--_status-color); }
  .status[data-status=online] { --_status-color: var(--sp-color-success-default); }
  .status[data-status=away] { --_status-color: var(--sp-color-warning-default); }
  .status[data-status=busy] { --_status-color: var(--sp-color-danger-default); }
  .status[data-status=offline] { --_status-color: var(--sp-color-surface-default); box-shadow: inset 0 0 0 var(--sp-border-width-emphasis) var(--sp-color-foreground-muted); }
  @media (forced-colors: active) {
    .frame, .status { forced-color-adjust: none; }
    .frame { background: Canvas; color: CanvasText; border: 1px solid CanvasText; }
    .icon { color: CanvasText; }
    .status { border-color: Canvas; }
    .status[data-status=online] { --_status-color: Highlight; }
    .status[data-status=away] { --_status-color: GrayText; }
    .status[data-status=busy] { --_status-color: CanvasText; }
    .status[data-status=offline] { --_status-color: Canvas; box-shadow: inset 0 0 0 2px CanvasText; }
  }
`;
