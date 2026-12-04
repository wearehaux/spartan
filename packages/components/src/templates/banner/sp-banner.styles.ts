import { css } from 'lit';
import { motionDuration, motionEasing, pressScale } from '../../components/shared/motion.js';

// Banner. The surface is the tone's surface role with its text role and a tone border; Accent reads the
// Primary roles (the brand announcement), the others read the Semantic status roles. Radius, padding, gap,
// icon and dismiss sizes reuse the Alert Component roles so a banner and an alert line up; type is the type
// roles; spacing is Density space; layout is logical, so `dir` mirrors it and the line drawing flips.
//
// Motion. The line drawing draws in only under [data-entering] (the `animate` attribute or play()): each
// stroke's dash offset runs from 1 to 0 over the slow duration on the emphasized curve, 60ms apart. At rest
// it is drawn. Dismissal collapses grid rows (base, standard) while the banner fades (fast, standard), then
// visibility leaves. [data-instant] zeroes it for a keyboard dismissal. Reduced motion keeps the fade only.
export const bannerStyles = css`
  :host {
    --_bg: var(--sp-color-primary-surface);
    --_fg: var(--sp-color-primary-text);
    --_strong: var(--sp-color-primary-default);
    --_line: var(--sp-color-primary-default);
    --_border: var(--sp-color-border-subtle);
    --_radius: var(--sp-alert-radius);
    --_pad-x: var(--sp-alert-padding-x);
    --_pad-y: var(--sp-alert-padding-y);
    --_gap: var(--sp-alert-gap);
    --_icon: var(--sp-alert-icon-size);
    --_title-line: calc(var(--sp-type-label-size) * var(--sp-type-label-line-height));
    --_target: var(--sp-size-min-target);
    --_fast: ${motionDuration('fast')};
    --_base: ${motionDuration('base')};
    --_slow: ${motionDuration('slow')};
    --_instant: ${motionDuration('instant')};
    --_enter: ${motionEasing('emphasized')};
    --_standard: ${motionEasing('standard')};

    display: block;
    min-inline-size: 0;
    font-family: var(--sp-type-body-small-family), system-ui, sans-serif;
    font-size: var(--sp-type-body-small-size);
    line-height: var(--sp-type-body-small-line-height);
    letter-spacing: var(--sp-type-body-small-letter-spacing);
  }
  :host([hidden]) { display: none; }
  :host([tone='info']) { --_bg: var(--sp-color-information-surface); --_fg: var(--sp-color-information-text); --_strong: var(--sp-color-information-default); --_line: var(--sp-color-information-border); --_border: var(--sp-color-information-border); }
  :host([tone='success']) { --_bg: var(--sp-color-success-surface); --_fg: var(--sp-color-success-text); --_strong: var(--sp-color-success-default); --_line: var(--sp-color-success-border); --_border: var(--sp-color-success-border); }
  :host([tone='warning']) { --_bg: var(--sp-color-warning-surface); --_fg: var(--sp-color-warning-text); --_strong: var(--sp-color-warning-default); --_line: var(--sp-color-warning-border); --_border: var(--sp-color-warning-border); }
  :host([tone='danger']) { --_bg: var(--sp-color-danger-surface); --_fg: var(--sp-color-danger-text); --_strong: var(--sp-color-danger-default); --_line: var(--sp-color-danger-border); --_border: var(--sp-color-danger-border); }
  :host([variant='compact']) { --_pad-y: var(--sp-density-space-2); }
  * { box-sizing: border-box; }
  [hidden] { display: none !important; }

  .frame { display: grid; grid-template-rows: 1fr; opacity: 1; transition: grid-template-rows var(--_base) var(--_standard), opacity var(--_fast) var(--_standard), visibility 0s linear 0s; }
  :host([dismissed]) .frame { grid-template-rows: 0fr; opacity: 0; visibility: hidden; transition: grid-template-rows var(--_base) var(--_standard), opacity var(--_fast) var(--_standard), visibility 0s linear var(--_base); }
  .frame[data-instant] { transition-duration: 0s !important; transition-delay: 0s !important; }
  .clip { min-block-size: 0; }
  :host([dismissed]) .clip { overflow: hidden; }

  .banner {
    container: banner / inline-size;
    position: relative;
    isolation: isolate;
    overflow: hidden;
    display: flex;
    align-items: flex-start;
    gap: var(--_gap);
    padding-block: var(--_pad-y);
    padding-inline: var(--_pad-x);
    border: var(--sp-border-width-default) solid var(--_border);
    border-radius: var(--_radius);
    background: var(--_bg);
    color: var(--_fg);
  }

  /* The line drawing sits behind the content at the end edge and fades out toward the start. */
  .art {
    position: absolute;
    z-index: -1;
    inset-block: 0;
    inset-inline-end: 0;
    inline-size: min(60%, calc(var(--_target) * 8));
    block-size: 100%;
    color: var(--_line);
    opacity: 0.45;
    pointer-events: none;
    mask-image: linear-gradient(to left, currentColor 30%, transparent);
  }
  :host(:dir(rtl)) .art { scale: -1 1; }
  .art path { stroke-dasharray: 1; stroke-dashoffset: 0; }
  :host([data-entering]) .art path { animation: draw var(--_slow) var(--_enter) backwards; animation-delay: calc(var(--i) * 60ms); }
  @keyframes draw { from { stroke-dashoffset: 1; } }

  .icon { display: flex; flex: none; align-items: center; justify-content: center; inline-size: var(--_icon); block-size: var(--_title-line); color: var(--_strong); }
  .icon svg, .icon ::slotted(svg) { display: block; inline-size: 100%; block-size: 100%; }

  .main { display: flex; flex: 1; flex-wrap: wrap; align-items: center; column-gap: var(--sp-density-space-4); row-gap: var(--sp-density-space-3); min-inline-size: 0; }
  .text { display: grid; gap: var(--sp-density-space-0-5); flex: 1 1 calc(var(--_target) * 6); min-inline-size: 0; }
  .heading { font-family: var(--sp-type-label-family), system-ui, sans-serif; font-size: var(--sp-type-label-size); font-weight: var(--sp-type-label-weight); line-height: var(--sp-type-label-line-height); letter-spacing: var(--sp-type-label-letter-spacing); overflow-wrap: anywhere; }
  .body { overflow-wrap: anywhere; }
  .actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sp-density-space-2); }

  /* Compact keeps one line: title and body run inline, the body truncates, actions stay on the row. */
  :host([variant='compact']) .banner { align-items: center; }
  :host([variant='compact']) .art { opacity: 0.3; }
  :host([variant='compact']) .icon { block-size: var(--_icon); }
  :host([variant='compact']) .main { flex-wrap: nowrap; }
  :host([variant='compact']) .text { display: flex; align-items: baseline; gap: var(--sp-density-space-2); flex-basis: 0; }
  :host([variant='compact']) .heading { flex: none; }
  :host([variant='compact']) .body { min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  :host([variant='compact']) .actions { flex-wrap: nowrap; flex: none; }

  .dismiss {
    position: relative;
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    inline-size: var(--sp-alert-dismiss-size);
    block-size: var(--sp-alert-dismiss-size);
    margin-block: calc((var(--_title-line) - var(--sp-alert-dismiss-size)) / 2);
    margin-inline-end: calc(-1 * var(--sp-density-space-1));
    padding: 0;
    border: 0;
    border-radius: var(--sp-radius-control);
    background: transparent;
    color: inherit;
    cursor: pointer;
    transition: background-color var(--_instant) var(--_standard), scale var(--_instant) var(--_standard);
    -webkit-tap-highlight-color: transparent;
  }
  :host([variant='compact']) .dismiss { margin-block: 0; }
  .dismiss::after { content: ''; position: absolute; inset: min(0px, calc((var(--sp-alert-dismiss-size) - var(--_target)) / 2)); }
  .dismiss svg { inline-size: var(--sp-alert-dismiss-icon-size); block-size: var(--sp-alert-dismiss-icon-size); }
  @media (hover: hover) { .dismiss:hover { background: color-mix(in srgb, currentColor 10%, transparent); } }
  .dismiss:active { scale: ${pressScale}; }
  .dismiss:focus-visible { outline: var(--sp-alert-dismiss-focus-width) solid var(--sp-alert-dismiss-focus-color); outline-offset: var(--sp-alert-dismiss-focus-offset); }

  /* Narrow containers: compact wraps its actions under the text, and the art steps back. */
  @container banner (inline-size < 30rem) {
    :host([variant='compact']) .main { flex-wrap: wrap; }
    :host([variant='compact']) .text { flex-basis: 100%; }
    .art { opacity: 0.25; }
  }

  @media (prefers-reduced-motion: reduce) {
    :host([data-entering]) .art path { animation: none; }
    .frame, :host([dismissed]) .frame { transition-property: opacity, visibility; }
    .dismiss:active { scale: none; }
  }

  @media (forced-colors: active) {
    .banner { border-color: CanvasText; background: Canvas; color: CanvasText; }
    .art { display: none; }
    .icon { color: CanvasText; }
    .dismiss { color: ButtonText; }
    .dismiss:focus-visible { outline-color: Highlight; }
  }
`;
