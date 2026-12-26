import { css, unsafeCSS } from 'lit';
import { motionDuration, motionEasing } from '../../components/shared/motion.js';

// The two-layer Card shadow, read from Card Component roles so each Style lifts the tier the way it lifts a Card.
const cardShadow = (family: 'card' | 'card-elevated') =>
  unsafeCSS(
    `0 var(--sp-${family}-shadow-offset-y) var(--sp-${family}-shadow-blur) var(--sp-${family}-shadow), ` +
      `0 var(--sp-${family}-shadow-ambient-offset-y) var(--sp-${family}-shadow-ambient-blur) var(--sp-${family}-shadow-ambient)`,
  );

// Tier surfaces use the Card Component roles (radius, surface, border, padding, shadow), so the four Styles,
// both schemes, high contrast and density apply. Selection and focus are System roles. Recommended uses the
// elevated Card shadow and the Primary action; it never takes the System selection color.
//
// Motion: the price digits roll (slow, loop curve) when the cycle changes, and the savings badge fades and
// settles (base, emphasized). Both are transitions, so a quick Monthly, Annual, Monthly retargets mid-way.
// The entrance (`data-entering`) staggers the tiers by 40 ms. Keyboard changes set `data-instant`, which
// removes the transition time. Reduced motion keeps only opacity.
export const styles = css`
  :host {
    --_radius: var(--sp-card-radius);
    --_bg: var(--sp-card-background);
    --_border: var(--sp-card-border);
    --_border-width: var(--sp-card-border-width);
    --_shadow: ${cardShadow('card')};
    --_pad-x: var(--sp-card-padding-x);
    --_pad-y: var(--sp-card-padding-y);
    --_gap: var(--sp-card-gap);
    --_muted: var(--sp-card-description-foreground);
    --_select-color: var(--sp-card-selected-border);
    --_select-width: var(--sp-card-selected-border-width);
    --_focus-color: var(--sp-card-focus-color);
    --_focus-width: var(--sp-card-focus-width);
    --_focus-offset: var(--sp-card-focus-offset);
    --_price-size: var(--sp-type-title-size);
    --_price-line: calc(var(--sp-type-title-size) * var(--sp-type-title-line-height));
    --_radio: var(--sp-radio-group-size);

    --_roll: ${motionDuration('slow')};
    --_roll-ease: ${motionEasing('loop')};
    --_color: ${motionDuration('fast')};
    --_color-ease: ${motionEasing('standard')};
    --_enter: ${motionDuration('base')};
    --_enter-ease: ${motionEasing('emphasized')};
    --_stagger: calc(var(--sp-motion-duration-instant) * 0.4ms);
    --_rise: var(--sp-density-space-2);

    display: block;
    container-type: inline-size;
    color: var(--sp-color-foreground-default);
    font-family: var(--sp-type-body-family), system-ui, sans-serif;
    font-size: var(--sp-type-body-size);
    line-height: var(--sp-type-body-line-height);
  }
  :host([hidden]) { display: none; }
  *, *::before, *::after { box-sizing: border-box; }

  .root { display: grid; gap: var(--sp-density-space-5); min-inline-size: 0; }

  .toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--sp-density-space-3); }
  .heading { min-inline-size: 0; }
  .cycle-wrap { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sp-density-space-3); }

  .savings {
    opacity: 0;
    scale: 0.95;
    translate: calc(-1 * var(--_rise)) 0;
    visibility: hidden;
    transition: opacity var(--_enter) var(--_enter-ease), scale var(--_enter) var(--_enter-ease), translate var(--_enter) var(--_enter-ease), visibility 0s linear var(--_enter);
  }
  :host(:dir(rtl)) .savings { translate: var(--_rise) 0; }
  .savings[data-shown] { opacity: 1; scale: 1; translate: 0 0; visibility: visible; transition-delay: 0s; }

  /* Tiers */
  .plans { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr)); gap: var(--sp-density-space-4); min-inline-size: 0; }
  .plans[data-layout='list'] { grid-template-columns: minmax(0, 1fr); gap: var(--sp-density-space-2); }

  .plan {
    position: relative;
    display: flex;
    min-inline-size: 0;
    padding: var(--_pad-y) var(--_pad-x);
    border: var(--_border-width) solid var(--_border);
    border-radius: var(--_radius);
    background: var(--_bg);
    box-shadow: var(--_shadow);
    cursor: pointer;
    transition: box-shadow var(--_color) var(--_color-ease), border-color var(--_color) var(--_color-ease);
  }
  .plan[data-recommended] { --_shadow: ${cardShadow('card-elevated')}; --_border: var(--sp-card-elevated-border); background: var(--sp-card-elevated-background); }
  /* The selection ring sits on top of the border so the tier never changes size. */
  .plan::after {
    content: '';
    position: absolute;
    inset: calc(-1 * var(--_border-width));
    border: var(--_select-width) solid transparent;
    border-radius: var(--_radius);
    pointer-events: none;
    transition: border-color var(--_color) var(--_color-ease);
  }
  .plan[data-selected]::after { border-color: var(--_select-color); }
  .plan:has(input:focus-visible) { outline: var(--_focus-width) solid var(--_focus-color); outline-offset: var(--_focus-offset); }

  .body { display: flex; flex: 1; flex-direction: column; gap: var(--_gap); min-inline-size: 0; }

  .choose { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) auto; column-gap: var(--sp-density-space-3); row-gap: var(--sp-density-space-1); cursor: pointer; }
  .choose input { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; margin: 0; opacity: 0; cursor: pointer; }
  .title-row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sp-density-space-2); grid-column: 1; grid-row: 1; min-inline-size: 0; }
  .name { font-family: var(--sp-type-subheading-family), system-ui, sans-serif; font-size: var(--sp-type-subheading-size); line-height: var(--sp-type-subheading-line-height); font-weight: var(--sp-type-subheading-weight); overflow-wrap: anywhere; }
  .description { grid-column: 1 / -1; color: var(--_muted); font-size: var(--sp-type-body-small-size); line-height: var(--sp-type-body-small-line-height); overflow-wrap: anywhere; }
  .description:empty { display: none; }

  .indicator {
    position: relative;
    grid-column: 2;
    grid-row: 1;
    align-self: start;
    inline-size: var(--_radio);
    block-size: var(--_radio);
    margin-block-start: var(--sp-density-space-0-5);
    border: var(--sp-border-width-default) solid var(--sp-color-border-strong);
    border-radius: var(--sp-radius-pill);
    background: var(--sp-color-surface-default);
    transition: background-color var(--_color) var(--_color-ease), border-color var(--_color) var(--_color-ease);
  }
  .indicator::after {
    content: '';
    position: absolute;
    inset: 25%;
    border-radius: var(--sp-radius-pill);
    background: var(--sp-selection-foreground-checked);
    scale: 0;
    transition: scale var(--_color) var(--_enter-ease);
  }
  .plan[data-selected] .indicator { border-color: var(--sp-selection-background-checked); background: var(--sp-selection-background-checked); }
  .plan[data-selected] .indicator::after { scale: 1; }

  /* Price: each digit is a strip of 0 to 9 inside a one-line window. */
  .pricing { display: grid; gap: var(--sp-density-space-0-5); }
  .price-row { display: flex; flex-wrap: wrap; align-items: baseline; gap: var(--sp-density-space-1); }
  .price {
    display: inline-flex;
    align-items: flex-start;
    font-family: var(--sp-type-title-family), system-ui, sans-serif;
    font-size: var(--_price-size);
    line-height: var(--_price-line);
    font-weight: var(--sp-type-title-weight);
    font-variant-numeric: tabular-nums;
    letter-spacing: var(--sp-type-title-letter-spacing);
  }
  .glyph { display: inline-block; block-size: var(--_price-line); }
  .digit { display: inline-block; block-size: var(--_price-line); overflow: clip; }
  .strip {
    display: flex;
    flex-direction: column;
    translate: 0 calc(var(--_d, 0) * var(--_price-line) * -1);
    transition: translate var(--_roll) var(--_roll-ease);
  }
  .strip > span { display: block; block-size: var(--_price-line); text-align: center; }
  .period, .billed { color: var(--_muted); font-size: var(--sp-type-body-small-size); line-height: var(--sp-type-body-small-line-height); }

  .features { display: grid; gap: var(--sp-density-space-2); margin: 0; padding: 0; list-style: none; font-size: var(--sp-type-body-small-size); line-height: var(--sp-type-body-small-line-height); }
  .features li { display: flex; align-items: flex-start; gap: var(--sp-density-space-2); min-inline-size: 0; overflow-wrap: anywhere; }
  .tick { display: grid; flex: none; place-items: center; inline-size: var(--sp-dropdown-menu-icon-size); block-size: calc(var(--sp-type-body-small-size) * var(--sp-type-body-small-line-height)); color: var(--sp-color-success-text); }
  .tick svg { inline-size: 100%; block-size: auto; }

  .action { display: flex; inline-size: 100%; margin-block-start: auto; }

  /* Compact list: one row per tier. */
  .plans[data-layout='list'] .plan { --_pad-x: var(--sp-card-padding-x-sm); --_pad-y: var(--sp-card-padding-y-sm); }
  .plans[data-layout='list'] .body { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; align-items: center; column-gap: var(--sp-density-space-4); row-gap: var(--sp-density-space-2); }
  .plans[data-layout='list'] .choose { grid-template-columns: auto minmax(0, 1fr); }
  .plans[data-layout='list'] .indicator { grid-column: 1; grid-row: 1 / span 2; align-self: center; margin: 0; }
  .plans[data-layout='list'] .title-row { grid-column: 2; }
  .plans[data-layout='list'] .description { grid-column: 2; }
  .plans[data-layout='list'] .pricing { justify-items: end; text-align: end; }
  .plans[data-layout='list'] .price { --_price-size: var(--sp-type-subheading-size); --_price-line: calc(var(--sp-type-subheading-size) * var(--sp-type-subheading-line-height)); }
  .plans[data-layout='list'] .action { inline-size: auto; margin: 0; }

  @container (inline-size < 32rem) {
    .plans[data-layout='list'] .body { grid-template-columns: minmax(0, 1fr) auto; }
    .plans[data-layout='list'] .action { grid-column: 1 / -1; inline-size: 100%; }
    .toolbar { justify-content: flex-start; }
  }

  .sr { position: absolute; inline-size: 2px; block-size: 2px; margin: 0; padding: 0; border: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

  /* Entrance */
  :host([data-entering]) .plan { animation: sp-plan-in var(--_enter) var(--_enter-ease) backwards; animation-delay: calc(var(--_i, 0) * var(--_stagger)); }
  @keyframes sp-plan-in { from { opacity: 0; translate: 0 var(--_rise); } }
  @keyframes sp-plan-fade { from { opacity: 0; } }

  :host([data-instant]) .strip, :host([data-instant]) .savings, :host([data-instant]) .indicator, :host([data-instant]) .indicator::after, :host([data-instant]) .plan::after { transition-duration: 0s; transition-delay: 0s; }

  @media (prefers-reduced-motion: reduce) {
    .strip { transition: none; }
    .savings { scale: 1; translate: 0 0; transition: opacity var(--_color) var(--_color-ease), visibility 0s linear var(--_color); }
    :host(:dir(rtl)) .savings { translate: 0 0; }
    .indicator::after { transition: none; }
    :host([data-entering]) .plan { animation-name: sp-plan-fade; animation-delay: 0s; }
  }

  @media (forced-colors: active) {
    .plan { border-color: CanvasText; }
    .plan[data-selected]::after { border-color: Highlight; }
    .indicator { border-color: CanvasText; background: Canvas; }
    .plan[data-selected] .indicator { border-color: Highlight; background: Highlight; }
    .indicator::after { background: HighlightText; }
    .tick { color: CanvasText; }
  }
`;
