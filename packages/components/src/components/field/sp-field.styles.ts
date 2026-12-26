import { css } from 'lit';
import { motionDuration, motionEasing } from '../shared/motion.js';

// Local aliases first. Each maps to the `form-field/...` Component alias requested in the token handoff, so
// folding the tokens in only changes the right-hand side of these lines.
export const fieldStyles = css`
  :host {
    --_label-gap: var(--sp-form-field-label-gap);
    --_message-gap: var(--sp-form-field-message-gap);
    --_column-gap: var(--sp-form-field-column-gap);
    --_label-size: var(--sp-form-field-label-font-size);
    --_label-line: var(--sp-form-field-label-line-height);
    --_label-weight: var(--sp-form-field-label-weight);
    --_message-size: var(--sp-form-field-message-font-size);
    --_message-line: var(--sp-form-field-message-line-height);
    --_message-color: var(--sp-form-field-message-color);
    --_error-color: var(--sp-form-field-error-color);
    --_warning-color: var(--sp-form-field-counter-warning-color);
    --_disabled-color: var(--sp-form-field-disabled-color);
    --_control-height: var(--sp-field-height-base);
    --_enter: ${motionDuration('fast')};
    --_exit: ${motionDuration('instant')};
    --_color-duration: ${motionDuration('fast')};
    --_ease-enter: ${motionEasing('emphasized')};
    --_ease-exit: ${motionEasing('standard')};
    display: block; min-inline-size: 0; color: var(--sp-color-foreground-default); font-family: var(--sp-font-family-body), sans-serif;
  }
  :host([hidden]) { display: none; }
  :host([orientation='horizontal']) { container-type: inline-size; }
  * { box-sizing: border-box; }
  [hidden] { display: none !important; }

  .root {
    display: grid; grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas: 'label label' 'control control' 'message counter';
    min-inline-size: 0;
  }
  .label-row {
    grid-area: label; display: flex; flex-wrap: wrap; align-items: baseline; gap: var(--_message-gap);
    padding-block-end: var(--_label-gap); min-inline-size: 0;
    font-size: var(--_label-size); line-height: var(--_label-line);
  }
  .label { font-weight: var(--_label-weight); overflow-wrap: anywhere; }
  .required { color: var(--_error-color); font-weight: var(--_label-weight); }
  .optional { color: var(--_message-color); font-weight: var(--sp-font-weight-body); }
  .control { grid-area: control; display: grid; min-inline-size: 0; }
  ::slotted(*) { min-inline-size: 0; max-inline-size: 100%; }

  /* Description and error share one cell. Each opens with a 0fr to 1fr row, so the space grows without a jump. */
  .message { grid-area: message; align-self: start; display: grid; grid-template-rows: 0fr; min-inline-size: 0; }
  .message[data-open] { grid-template-rows: 1fr; }
  .clip { min-block-size: 0; overflow: hidden; }
  .text { padding-block-start: var(--_message-gap); font-size: var(--_message-size); line-height: var(--_message-line); color: var(--_message-color); overflow-wrap: anywhere; }
  .error .text { color: var(--_error-color); opacity: 0; translate: 0 -2px; }
  .error[data-open] .text { opacity: 1; translate: 0 0; }
  /* While an error shows, it takes the description's place. The description keeps its row so nothing jumps. */
  .root[data-error] .description .text { opacity: 0; visibility: hidden; }

  .counter {
    grid-area: counter; align-self: start; padding-block-start: var(--_message-gap); padding-inline-start: var(--_label-gap);
    font-size: var(--_message-size); line-height: var(--_message-line); color: var(--_message-color);
    font-variant-numeric: tabular-nums; white-space: nowrap;
  }
  .counter[data-level='warning'] { color: var(--_warning-color); }
  .counter[data-level='danger'] { color: var(--_error-color); font-weight: var(--_label-weight); }

  .root[data-disabled] .label-row, .root[data-disabled] .text, .root[data-disabled] .counter { color: var(--_disabled-color); }
  .root[data-disabled] .label { cursor: not-allowed; }

  .visually-hidden { position: absolute; inline-size: 1px; block-size: 1px; margin: -1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; border: 0; }

  /* Motion. Nothing transitions until the first frames have painted, so the resting state never animates in. */
  .root[data-ready] .message { transition: grid-template-rows var(--_exit) var(--_ease-exit); }
  .root[data-ready] .message[data-open] { transition: grid-template-rows var(--_enter) var(--_ease-enter); }
  .root[data-ready] .error .text { transition: opacity var(--_exit) var(--_ease-exit), translate var(--_exit) var(--_ease-exit); }
  .root[data-ready] .error[data-open] .text { transition: opacity var(--_enter) var(--_ease-enter), translate var(--_enter) var(--_ease-enter); }
  .root[data-ready] .description .text { transition: opacity var(--_enter) var(--_ease-enter), visibility 0s linear 0s; }
  .root[data-ready][data-error] .description .text { transition: opacity var(--_exit) var(--_ease-exit), visibility 0s linear var(--_exit); }
  .root[data-ready] .counter { transition: color var(--_color-duration) var(--_ease-exit); }

  /* Horizontal: label and description beside the control once the field is wide enough; it stacks below that. */
  @container (inline-size >= 36rem) {
    .root[data-orientation='horizontal'] {
      grid-template-columns: minmax(0, 2fr) minmax(0, 3fr) auto; column-gap: var(--_column-gap);
      grid-template-areas: 'label control control' 'description control control' '. message counter';
      grid-template-rows: auto 1fr auto;
    }
    .root[data-orientation='horizontal'] .label-row { padding-block-start: max(0px, calc((var(--_control-height) - var(--_label-line)) / 2)); padding-block-end: 0; }
    .root[data-orientation='horizontal'] .description { grid-area: description; }
    .root[data-orientation='horizontal'][data-error] .description .text { opacity: 1; visibility: visible; }
    .root[data-orientation='horizontal'] .control { align-self: start; }
    /* Settings rows: a switch, checkbox or button sits at the end of the row. */
    .root[data-orientation='horizontal'] .control ::slotted(:is(sp-switch, sp-checkbox, sp-button)) { justify-self: end; }
  }

  @media (prefers-reduced-motion: reduce) {
    .root[data-ready] .message, .root[data-ready] .message[data-open] { transition: none; }
    .error .text, .error[data-open] .text { translate: none; }
    .root[data-ready] .error .text, .root[data-ready] .error[data-open] .text { transition: opacity var(--_exit) linear; }
  }
  @media (forced-colors: active) {
    .root[data-disabled] .label-row, .root[data-disabled] .text, .root[data-disabled] .counter { color: GrayText; }
    .counter[data-level='danger'] { text-decoration: underline; }
  }
`;
