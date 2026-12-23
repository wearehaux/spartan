import { css } from 'lit';
import { motionDuration, motionEasing, pressScale } from '../shared/motion.js';

// Calendar anatomy, shared by sp-calendar and the sp-date-picker popup. The rules target ui-sdk parts and
// their state attributes (data-selected, data-today, data-outside, data-unavailable, data-disabled,
// data-range-start, data-range-middle, data-range-end, data-preview).
//
// Size: a day is a square of the Density assistive row height (44 px Relaxed, 36 px Compact), so Relaxed
// meets the 44 px target. Compact trades it for a denser grid, the same choice Density makes for rows.
// Below seven cells of width the columns shrink and the row height stays.
// Color: the selected day and range ends use the System selection roles (which follow Primary), the range band
// is the neutral range Surface with System text, hover is the Style ghost button hover, focus is the System
// focus color. Shape follows the Style button radius, and a range band squares its inner corners.
// Motion: hover color is instant. A day that becomes a single date or a range end fills with the fast
// duration and standard curve; the range band and the preview under the pointer never animate. A month
// turned by a pointer slides a few pixels in from the side it comes from (fast, standard); keys turn it
// instantly. Reduced motion keeps only a fade. Navigation buttons press to the Motion press scale.
//
// Locals that switch to Calendar Component tokens once the lead folds them in (token request b5):
// --_cell (calendar/day-size), --_day-radius (calendar/day-radius), --_selected-* (calendar/day-selected-*),
// --_range-* (calendar/range-*), --_hover-* (calendar/day-hover-*), --_turn (calendar/turn-distance),
// --_today (calendar/today-indicator).
export const calendarPartStyles = css`
  .calendar {
    --_cell: var(--sp-calendar-day-size);
    --_day-radius: var(--sp-calendar-day-radius);
    --_day-font: var(--sp-density-control-font-size-small);
    --_day-line: var(--sp-density-control-line-height-small);
    --_icon: var(--sp-density-control-icon-size-base);
    --_gap: var(--sp-density-space-4);
    --_row-gap: var(--sp-prim-space-0-5);
    --_selected-background: var(--sp-calendar-day-selected-background);
    --_selected-hover: var(--sp-calendar-day-selected-hover);
    --_selected-foreground: var(--sp-calendar-day-selected-foreground);
    --_range-background: var(--sp-calendar-range-background);
    --_range-foreground: var(--sp-calendar-range-foreground);
    --_hover-background: var(--sp-calendar-day-hover-background);
    --_hover-foreground: var(--sp-calendar-day-hover-foreground);
    --_today: var(--sp-calendar-today-indicator);
    --_dot: var(--sp-prim-space-1);
    --_focus-color: var(--sp-calendar-focus-color);
    --_focus-width: var(--sp-field-focus-width);
    --_focus-offset: var(--sp-prim-space-0-5);
    --_turn: var(--sp-calendar-turn-distance);
    --_turn-duration: ${motionDuration('fast')};
    --_turn-ease: ${motionEasing('standard')};
    --_fill-duration: ${motionDuration('fast')};
    --_fill-ease: ${motionEasing('standard')};
    --_press-duration: ${motionDuration('instant')};

    display: grid;
    gap: var(--sp-density-space-2);
    inline-size: max-content;
    max-inline-size: 100%;
    color: var(--sp-color-foreground-default);
    font-family: var(--sp-font-family-body), sans-serif;
    font-size: var(--_day-font);
    line-height: var(--_day-line);
    font-weight: var(--sp-prim-font-weight-regular);
    font-variant-numeric: tabular-nums;
  }

  .header { display: flex; align-items: center; justify-content: space-between; gap: var(--sp-density-space-2); min-inline-size: 0; }
  .heading {
    flex: 1; min-inline-size: 0; margin: 0; text-align: center;
    font-size: var(--sp-density-control-font-size-base); line-height: var(--sp-density-control-line-height-base); font-weight: var(--sp-font-weight-emphasis);
  }
  .nav-part { display: contents; }
  .nav {
    display: inline-flex; align-items: center; justify-content: center; flex: none; box-sizing: border-box;
    inline-size: var(--_cell); block-size: var(--_cell); padding: 0; margin: 0;
    border: 0; border-radius: var(--_day-radius); background: transparent; color: var(--sp-color-foreground-default);
    font: inherit; cursor: pointer; transition: scale var(--_press-duration) var(--_fill-ease);
  }
  .nav .glyph { inline-size: var(--_icon); block-size: var(--_icon); display: block; }
  .calendar:dir(rtl) .nav .glyph { transform: scaleX(-1); }
  .nav:active:not(:disabled):not([data-disabled]) { scale: ${pressScale}; }
  .nav:is(:disabled, [data-disabled]) { color: var(--sp-color-foreground-disabled); cursor: not-allowed; }
  .nav:focus-visible { outline: var(--_focus-width) solid var(--_focus-color); outline-offset: var(--_focus-offset); }

  .months { display: flex; flex-wrap: wrap; gap: var(--_gap); min-inline-size: 0; }
  .grid { display: grid; gap: var(--_row-gap); inline-size: calc(7 * var(--_cell)); max-inline-size: 100%; outline: none; }
  .weekdays, ui-calendar-week, .weekdays > :not(template) { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); }
  .weekdays > :not(template):not(.weekday) { grid-column: 1 / -1; }
  .weeks { display: grid; gap: var(--_row-gap); }
  .weekday {
    display: flex; align-items: center; justify-content: center; padding-block: var(--sp-density-space-1);
    color: var(--sp-color-foreground-muted); font-size: var(--sp-font-size-caption); line-height: var(--sp-font-line-height-caption); font-weight: var(--sp-prim-font-weight-regular);
  }
  .weekday abbr { text-decoration: none; }

  .day {
    position: relative; display: flex; align-items: center; justify-content: center; box-sizing: border-box;
    block-size: var(--_cell); min-inline-size: 0; padding: 0;
    border-radius: var(--_day-radius); background: transparent; color: var(--sp-color-foreground-default);
    cursor: pointer; user-select: none; -webkit-user-select: none; outline: none;
  }
  .day[data-outside] { color: var(--sp-color-foreground-muted); }
  .day[data-today]::after {
    content: ''; position: absolute; inset-block-end: calc(var(--_dot) + var(--_row-gap)); inset-inline-start: calc(50% - var(--_dot) / 2);
    inline-size: var(--_dot); block-size: var(--_dot); border-radius: var(--sp-radius-pill); background: var(--_today);
  }
  @media (hover: hover) {
    .day:hover:not([data-disabled]):not([data-selected]):not([data-preview]) { background: var(--_hover-background); color: var(--_hover-foreground); }
    .nav:hover:not(:disabled):not([data-disabled]) { background: var(--_hover-background); color: var(--_hover-foreground); }
  }
  .day[data-range-middle], .day[data-preview]:not([data-range-start]):not([data-range-end]) {
    background: var(--_range-background); color: var(--_range-foreground); border-radius: 0;
  }
  .day[data-selected]:not([data-range-middle]):not([data-preview]), .day[data-range-start], .day[data-range-end] {
    background: var(--_selected-background); color: var(--_selected-foreground);
  }
  .day[data-selected]:not([data-range-middle]):not([data-preview]) { transition: background-color var(--_fill-duration) var(--_fill-ease), color var(--_fill-duration) var(--_fill-ease); }
  @media (hover: hover) {
    :is(.day[data-selected]:not([data-range-middle]), .day[data-range-start], .day[data-range-end]):hover:not([data-disabled]) { background: var(--_selected-hover); }
  }
  .day[data-range-start]:not([data-range-end]) { border-start-end-radius: 0; border-end-end-radius: 0; }
  .day[data-range-end]:not([data-range-start]) { border-start-start-radius: 0; border-end-start-radius: 0; }
  .day[data-selected][data-today]::after, .day[data-range-start][data-today]::after, .day[data-range-end][data-today]::after { background: var(--_selected-foreground); }
  .day[data-unavailable] { text-decoration: line-through; }
  .day[data-disabled] { color: var(--sp-color-foreground-disabled); cursor: not-allowed; }
  .day[data-disabled][data-range-middle] { color: var(--sp-color-foreground-disabled); }
  .day:focus-visible { z-index: 1; outline: var(--_focus-width) solid var(--_focus-color); outline-offset: var(--_focus-offset); }
  .calendar[data-disabled] .day, .calendar[data-disabled] .heading { color: var(--sp-color-foreground-disabled); cursor: not-allowed; }
  .calendar[data-disabled] .day[data-selected] { background: var(--sp-color-surface-disabled); color: var(--sp-color-foreground-disabled); }
  .calendar[data-readonly] .day { cursor: default; }

  @keyframes sp-calendar-turn-right { from { opacity: 0; translate: var(--_turn) 0; } }
  @keyframes sp-calendar-turn-left { from { opacity: 0; translate: calc(-1 * var(--_turn)) 0; } }
  @keyframes sp-calendar-turn-fade { from { opacity: 0; } }
  .months[data-turn='right'] { animation: sp-calendar-turn-right var(--_turn-duration) var(--_turn-ease); }
  .months[data-turn='left'] { animation: sp-calendar-turn-left var(--_turn-duration) var(--_turn-ease); }

  @media (prefers-reduced-motion: reduce) {
    .months[data-turn] { animation-name: sp-calendar-turn-fade; }
    .nav { transition: none; }
    .nav:active:not(:disabled):not([data-disabled]) { scale: none; }
  }
  @media (forced-colors: active) {
    .day, .nav { forced-color-adjust: none; color: CanvasText; background: Canvas; }
    .day[data-outside] { color: CanvasText; }
    .day[data-selected]:not([data-range-middle]), .day[data-range-start], .day[data-range-end] { background: Highlight; color: HighlightText; }
    .day[data-range-middle], .day[data-preview]:not([data-range-start]):not([data-range-end]) { background: Canvas; color: CanvasText; box-shadow: inset 0 0 0 var(--_focus-width) Highlight; }
    .day[data-disabled], .nav:is(:disabled, [data-disabled]), .calendar[data-disabled] .day { color: GrayText; }
    .day[data-today]::after { background: CanvasText; }
    .day[data-selected][data-today]::after { background: HighlightText; }
    .day:focus-visible, .nav:focus-visible { outline-color: CanvasText; }
  }
`;
