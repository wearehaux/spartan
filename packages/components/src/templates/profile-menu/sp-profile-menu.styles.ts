import { css } from 'lit';
import { motionDuration, motionEasing, pressScale } from '../../components/shared/motion.js';

// The trigger is a native button with the Ghost button roles of the active Style, at least the minimum target
// in both directions. The menu itself is `sp-dropdown-menu`, which owns its surface, rows and motion.
//
// Motion: the chevron turns over `fast` while the menu is open, the trigger presses to the shared scale, and a
// new workspace name settles in (base, emphasized) after a person switches. With `animate`, the trigger rises in
// once. Reduced motion keeps color and opacity only.
export const styles = css`
  :host {
    --_fill: var(--sp-style-button-ghost-background-default);
    --_fill-hover: var(--sp-style-button-ghost-background-hover);
    --_fill-active: var(--sp-style-button-ghost-background-pressed);
    --_color: var(--sp-style-button-ghost-foreground-default);
    --_color-hover: var(--sp-style-button-ghost-foreground-hover);
    --_border: var(--sp-style-button-ghost-border-default);
    --_border-hover: var(--sp-style-button-ghost-border-hover);
    --_target: var(--sp-size-min-target);

    --_fast: ${motionDuration('fast')};
    --_instant: ${motionDuration('instant')};
    --_standard: ${motionEasing('standard')};
    --_enter: ${motionDuration('base')};
    --_enter-ease: ${motionEasing('emphasized')};
    --_rise: var(--sp-density-space-1);

    display: inline-block;
    max-inline-size: 100%;
    vertical-align: middle;
    font-family: var(--sp-type-body-family), system-ui, sans-serif;
  }
  :host([hidden]) { display: none; }

  .trigger {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    gap: var(--sp-density-space-2);
    max-inline-size: 100%;
    min-block-size: var(--_target);
    min-inline-size: var(--_target);
    margin: 0;
    padding-block: var(--sp-density-space-1);
    padding-inline: var(--sp-density-space-1) var(--sp-density-space-2);
    border: var(--sp-style-button-border-width) solid var(--_border);
    border-radius: var(--sp-style-button-radius);
    background: var(--_fill);
    color: var(--_color);
    font: inherit;
    text-align: start;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition: background-color var(--_instant) var(--_standard), border-color var(--_instant) var(--_standard), scale var(--_fast) var(--_standard);
  }
  :host([trigger='avatar']) .trigger { justify-content: center; padding: var(--sp-density-space-0-5); border-radius: var(--sp-radius-pill); }
  @media (hover: hover) {
    .trigger:hover { background: var(--_fill-hover); border-color: var(--_border-hover); color: var(--_color-hover); }
  }
  .trigger:active { background: var(--_fill-active); scale: ${pressScale}; }
  .trigger[aria-expanded='true'] { background: var(--_fill-hover); }
  .trigger:focus-visible { outline: var(--sp-button-focus-width) solid var(--sp-button-focus-color); outline-offset: var(--sp-button-focus-offset); }

  /* The account menu is taller than the default menu viewport; let it use the room it has so the header stays in view. */
  .menu::part(content) { max-block-size: min(calc(var(--sp-dropdown-menu-viewport-max-height) * 2), var(--available-height, 100vh)); }

  .who { display: grid; min-inline-size: 0; }
  .name, .workspace { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .name { font-size: var(--sp-type-label-size); line-height: var(--sp-type-label-line-height); font-weight: var(--sp-font-weight-emphasis); }
  .workspace { color: var(--sp-color-foreground-muted); font-size: var(--sp-type-body-small-size); line-height: var(--sp-type-body-small-line-height); }
  .workspace[data-swap] { animation: sp-profile-swap var(--_enter) var(--_enter-ease); }

  .chevron { display: grid; flex: none; inline-size: var(--sp-dropdown-menu-icon-size); block-size: var(--sp-dropdown-menu-icon-size); color: var(--sp-color-foreground-muted); transition: rotate var(--_fast) var(--_standard); }
  .chevron svg { inline-size: 100%; block-size: 100%; }
  .trigger[aria-expanded='true'] .chevron { rotate: 180deg; }

  :host([data-entering]) .trigger { animation: sp-profile-in var(--_enter) var(--_enter-ease) backwards; }
  @keyframes sp-profile-in { from { opacity: 0; translate: 0 var(--_rise); } }
  @keyframes sp-profile-swap { from { opacity: 0; translate: 0 var(--_rise); } }
  @keyframes sp-profile-fade { from { opacity: 0; } }

  @media (prefers-reduced-motion: reduce) {
    .trigger { transition: background-color var(--_instant) var(--_standard), border-color var(--_instant) var(--_standard); }
    .trigger:active { scale: none; }
    .chevron { transition: none; }
    .workspace[data-swap], :host([data-entering]) .trigger { animation-name: sp-profile-fade; }
  }

  @media (forced-colors: active) {
    .trigger { border-color: ButtonText; color: ButtonText; background: ButtonFace; }
    .trigger:focus-visible { outline-color: Highlight; }
    .workspace, .chevron { color: ButtonText; }
  }
`;
