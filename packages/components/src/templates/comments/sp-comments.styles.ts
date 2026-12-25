import { css } from 'lit';
import { elevationShadow } from '../../components/shared/elevation.js';
import { motionDuration, motionEasing, pressScale } from '../../components/shared/motion.js';

// Comments. The thread is a Surface (Style owns radius, fill, border and shadow). Text uses Semantic foreground
// roles and the type roles; a mention is the Information status role. A reaction the person has added is a
// pressed toggle, so it uses the System selection roles, which follow Primary. The mention list reuses the Select
// popup and item roles with the popover Elevation. Targets reach the minimum target size through ::before.
//
// Motion. With `animate`, comments stagger in on first render (fade and short rise, 35 ms apart, base duration on
// the emphasized curve). A comment added later opens its row (grid-template-rows 0fr to 1fr) and rises in at
// the bottom. A toggled reaction pops its emoji with a short scale. The resolved expander opens with
// grid-template-rows over the base duration on the loop curve, which suits content already on screen
// that resizes, and its chevron turns. Reduced motion keeps only fades of 150 ms and color changes.
export const commentsStyles = css`
  :host {
    --_gap: var(--sp-density-space-3);
    --_pad: var(--sp-density-space-4);
    --_fg: var(--sp-color-foreground-default);
    --_muted: var(--sp-color-foreground-muted);
    --_target: var(--sp-size-min-target);
    --_focus: var(--sp-color-system-focus);
    --_focus-width: var(--sp-button-focus-width);
    --_indent: calc(var(--sp-avatar-size-32) + var(--_gap));
    --_enter: ${motionDuration('base')};
    --_enter-ease: ${motionEasing('emphasized')};
    --_change: ${motionDuration('fast')};
    --_change-ease: ${motionEasing('standard')};
    --_resize-ease: ${motionEasing('loop')};
    --_press: ${motionDuration('instant')};
    --_rise: var(--sp-density-space-2);

    display: block;
    container-type: inline-size;
    min-inline-size: 0;
    color: var(--_fg);
    font-family: var(--sp-type-body-family), system-ui, sans-serif;
    font-size: var(--sp-type-body-size);
    line-height: var(--sp-type-body-line-height);
    letter-spacing: var(--sp-type-body-letter-spacing);
  }
  :host([hidden]) { display: none; }
  *, *::before, *::after { box-sizing: border-box; }
  .sr { position: absolute; inline-size: 2px; block-size: 2px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .icon { display: block; inline-size: 100%; block-size: 100%; }
  .start-icon { display: block; inline-size: var(--sp-button-icon-size-sm); block-size: var(--sp-button-icon-size-sm); }
  p { margin: 0; }

  .thread {
    display: grid; min-inline-size: 0; padding: var(--_pad); gap: var(--_gap);
    border: var(--sp-surface-border-width) solid var(--sp-surface-border); border-radius: var(--sp-surface-radius);
    background: var(--sp-surface-background); box-shadow: ${elevationShadow('surface')};
  }

  .hit { position: relative; }
  .hit::before { content: ''; position: absolute; inset-block: min(0px, calc((100% - var(--_target)) / 2)); inset-inline: min(0px, calc((100% - var(--_target)) / 2)); }

  /* Resolved bar and expander. */
  .resolved-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--sp-density-space-2); }
  .resolved-label { display: inline-flex; align-items: center; gap: var(--sp-density-space-1-5); color: var(--sp-color-success-text); font-size: var(--sp-type-body-small-size); line-height: var(--sp-type-body-small-line-height); }
  .resolved-label strong { color: var(--_fg); font-weight: var(--sp-font-weight-emphasis); }
  .resolved-icon { inline-size: var(--sp-button-icon-size-sm); block-size: var(--sp-button-icon-size-sm); }
  .expander {
    position: relative; display: inline-flex; align-items: center; gap: var(--sp-density-space-1); min-block-size: var(--sp-button-height-sm);
    margin: 0; padding-inline: var(--sp-button-padding-x-sm); border: 0; border-radius: var(--sp-style-button-radius);
    background: var(--sp-style-button-ghost-background-default); color: var(--sp-style-button-ghost-foreground-default);
    font: inherit; font-size: var(--sp-button-font-size-sm); line-height: var(--sp-button-line-height-sm); font-weight: var(--sp-font-weight-emphasis);
    cursor: pointer; -webkit-tap-highlight-color: transparent;
    transition: background-color var(--_change) var(--_change-ease), scale var(--_press) var(--_change-ease);
  }
  .expander::before { content: ''; position: absolute; inset-block: min(0px, calc((100% - var(--_target)) / 2)); inset-inline: 0; }
  @media (hover: hover) { .expander:hover { background: var(--sp-style-button-ghost-background-hover); } }
  .expander:active { scale: ${pressScale}; }
  .chevron { inline-size: var(--sp-button-icon-size-sm); block-size: var(--sp-button-icon-size-sm); transition: rotate var(--_enter) var(--_resize-ease); }
  .expander[aria-expanded='true'] .chevron { rotate: 180deg; }

  .collapse { display: grid; grid-template-rows: 1fr; transition: grid-template-rows var(--_enter) var(--_resize-ease), opacity var(--_enter) var(--_resize-ease); }
  .collapse[data-collapsed] { grid-template-rows: 0fr; opacity: 0; }
  .collapse-inner { min-block-size: 0; overflow: hidden; }
  :host([resolved]) .collapse:not([data-collapsed]) .collapse-inner { padding-block-start: var(--sp-density-space-1); }
  :host([resolved]) .collapse[data-collapsed] { margin-block-start: calc(-1 * var(--_gap)); }

  /* Comments. */
  .list, .replies, .reactions { list-style: none; margin: 0; padding: 0; }
  .list { display: grid; gap: var(--sp-density-space-4); }
  .comment { display: grid; grid-template-rows: 1fr; }
  .open { min-block-size: 0; }
  .card { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: var(--_gap); }
  .avatar { margin-block-start: var(--sp-density-space-0-5); }
  .main { display: grid; gap: var(--sp-density-space-1); min-inline-size: 0; }
  .meta { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 var(--sp-density-space-2); }
  .author { font-weight: var(--sp-font-weight-emphasis); }
  .time, .edited { color: var(--_muted); font-size: var(--sp-type-caption-size); line-height: var(--sp-type-caption-line-height); }
  .body { white-space: pre-wrap; overflow-wrap: anywhere; }
  .deleted { color: var(--_muted); font-style: italic; }
  .mention { padding-inline: var(--sp-density-space-0-5); border-radius: var(--sp-selection-radius); background: var(--sp-color-information-surface); color: var(--sp-color-information-text); font-weight: var(--sp-font-weight-emphasis); }

  .replies { display: grid; gap: var(--sp-density-space-4); margin-block-start: var(--sp-density-space-4); margin-inline-start: calc(var(--_indent) / 2); padding-inline-start: calc(var(--_indent) / 2); border-inline-start: var(--sp-border-width-emphasis) solid var(--sp-color-border-subtle); }

  .footer { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sp-density-space-1); margin-inline-start: calc(-1 * var(--sp-density-space-1)); padding-block-start: var(--sp-density-space-0-5); }
  .reactions { display: contents; }
  .reaction {
    position: relative; display: inline-flex; align-items: center; gap: var(--sp-density-space-1); min-block-size: var(--sp-button-height-sm);
    margin: 0; padding-inline: var(--sp-density-space-2); border: var(--sp-border-width-default) solid var(--sp-color-border-default); border-radius: var(--sp-radius-pill);
    background: var(--sp-color-surface-default); color: var(--_fg); font: inherit; font-size: var(--sp-type-body-small-size); line-height: var(--sp-type-body-small-line-height);
    cursor: pointer; -webkit-tap-highlight-color: transparent;
    transition: background-color var(--_change) var(--_change-ease), border-color var(--_change) var(--_change-ease), color var(--_change) var(--_change-ease), scale var(--_press) var(--_change-ease);
  }
  .reaction::before { content: ''; position: absolute; inset-block: min(0px, calc((100% - var(--_target)) / 2)); inset-inline: min(0px, calc((100% - var(--_target)) / 2)); }
  @media (hover: hover) { .reaction:hover { background: var(--sp-selection-background-hover); } }
  .reaction:active { scale: ${pressScale}; }
  .reaction[aria-pressed='true'] { border-color: var(--sp-color-system-control-default); background: var(--sp-color-surface-selected); color: var(--sp-color-system-text); }
  .reaction .n { font-variant-numeric: tabular-nums; font-weight: var(--sp-font-weight-emphasis); }
  .emoji { display: inline-block; }
  .reaction[data-pop] .emoji { animation: pop var(--_enter) var(--_enter-ease); }
  .reaction:focus-visible, .expander:focus-visible, .pick:focus-visible { outline: var(--_focus-width) solid var(--_focus); outline-offset: 2px; }

  .picker::part(panel) { inline-size: auto; padding: var(--sp-density-space-1); }
  .picker-grid { display: grid; grid-template-columns: repeat(6, var(--_target)); }
  .pick {
    display: grid; place-items: center; inline-size: var(--_target); block-size: var(--_target); margin: 0; padding: 0; border: 0;
    border-radius: var(--sp-selection-radius); background: transparent; font-size: var(--sp-type-title-size); line-height: 1; cursor: pointer;
    transition: background-color var(--_change) var(--_change-ease), scale var(--_press) var(--_change-ease);
  }
  @media (hover: hover) { .pick:hover { background: var(--sp-selection-background-hover); } }
  .pick:active { scale: ${pressScale}; }
  .picker sp-icon-button .icon { inline-size: var(--sp-button-icon-size-sm); block-size: var(--sp-button-icon-size-sm); }

  /* Composer. */
  .composer { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: var(--_gap); padding-block-start: var(--_gap); border-block-start: var(--sp-border-width-default) solid var(--sp-color-border-subtle); }
  .composer:not(:has(> .avatar)) { grid-template-columns: minmax(0, 1fr); }
  .thread:has(.empty) .composer, .thread:not(:has(.list)) .composer { border-block-start: 0; padding-block-start: 0; }
  .field { position: relative; display: grid; gap: var(--sp-density-space-2); min-inline-size: 0; }
  .replying { display: flex; align-items: center; justify-content: space-between; gap: var(--sp-density-space-2); padding-inline-start: var(--sp-density-space-2-5); border-inline-start: var(--sp-border-width-emphasis) solid var(--sp-color-system-control-default); color: var(--_muted); font-size: var(--sp-type-body-small-size); line-height: var(--sp-type-body-small-line-height); animation: fade var(--_change) var(--_change-ease); }
  .replying strong { color: var(--_fg); font-weight: var(--sp-font-weight-emphasis); }
  .replying sp-icon-button .icon { inline-size: var(--sp-button-icon-size-sm); block-size: var(--sp-button-icon-size-sm); }
  .input-wrap { position: relative; min-inline-size: 0; }
  .input { display: block; }
  .composer-actions { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: var(--sp-density-space-3); }
  .hint { display: inline-flex; align-items: center; gap: var(--sp-density-space-1); color: var(--_muted); font-size: var(--sp-type-caption-size); line-height: var(--sp-type-caption-line-height); }

  /* Mention list: the Select popup and item roles, under the field. */
  .mentions {
    position: absolute; z-index: 1; inset-inline-start: 0; inset-block-start: calc(100% + var(--sp-density-space-1));
    inline-size: min(100%, calc(var(--sp-density-space-16) * 4)); padding: var(--sp-select-popup-padding);
    border: var(--sp-popover-border-width) solid var(--sp-popover-border); border-radius: var(--sp-popover-radius);
    background: var(--sp-popover-background); color: var(--sp-popover-foreground); box-shadow: ${elevationShadow('popover')};
    transform-origin: top; animation: menu var(--_enter) var(--_enter-ease);
  }
  .option {
    display: flex; align-items: center; gap: var(--sp-select-item-gap); min-block-size: var(--sp-select-item-min-height);
    padding-block: var(--sp-select-item-padding-y); padding-inline: var(--sp-select-item-padding-x); border-radius: var(--sp-select-item-radius); cursor: pointer;
  }
  .option[aria-selected='true'] { background: var(--sp-select-item-active-background); color: var(--sp-select-item-active-foreground); }
  .option-text { display: grid; min-inline-size: 0; }
  .option-name { font-weight: var(--sp-font-weight-emphasis); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .option-description { color: var(--_muted); font-size: var(--sp-type-caption-size); line-height: var(--sp-type-caption-line-height); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

  .empty { display: grid; justify-items: center; gap: var(--sp-density-space-1); padding-block: var(--sp-density-space-6); text-align: center; }
  .empty-icon { inline-size: var(--sp-density-space-8); block-size: var(--sp-density-space-8); padding: var(--sp-density-space-1-5); margin-block-end: var(--sp-density-space-2); border-radius: var(--sp-radius-pill); background: var(--sp-color-surface-muted); color: var(--_muted); }
  .empty-title { font-weight: var(--sp-font-weight-emphasis); }
  .empty-text { color: var(--_muted); font-size: var(--sp-type-body-small-size); line-height: var(--sp-type-body-small-line-height); }

  /* Entrance and arrival. */
  :host([data-entering]) .list > .comment { animation: rise var(--_enter) var(--_enter-ease) both; animation-delay: calc(var(--_i) * 35ms); }
  .comment[data-enter] { animation: open var(--_enter) var(--_enter-ease); }
  .comment[data-enter] > .open { animation: rise var(--_enter) var(--_enter-ease); }

  @keyframes rise { from { opacity: 0; translate: 0 var(--_rise); } }
  @keyframes open { from { grid-template-rows: 0fr; } }
  @keyframes pop { 40% { scale: 1.3; } }
  @keyframes menu { from { opacity: 0; scale: var(--sp-popover-scale-from); } }
  @keyframes fade { from { opacity: 0; } }

  @container (inline-size < 24rem) {
    .hint { display: none; }
    .replies { margin-inline-start: 0; padding-inline-start: var(--_gap); }
  }

  @media (prefers-reduced-motion: reduce) {
    @keyframes rise { from { opacity: 0; } }
    @keyframes open { from { grid-template-rows: 1fr; } }
    @keyframes pop { from { opacity: 1; } }
    @keyframes menu { from { opacity: 0; } }
    :host([data-entering]) .list > .comment { animation-delay: 0ms; }
    .collapse { transition: opacity var(--_change) var(--_change-ease); }
    .chevron { transition: none; }
    .reaction:active, .pick:active, .expander:active { scale: 1; }
  }

  @media (forced-colors: active) {
    .reaction[aria-pressed='true'] { border-color: Highlight; border-width: var(--sp-border-width-emphasis); }
    .option[aria-selected='true'] { background: Highlight; color: HighlightText; forced-color-adjust: none; }
    .mention { border: var(--sp-border-width-default) solid CanvasText; }
  }
`;
