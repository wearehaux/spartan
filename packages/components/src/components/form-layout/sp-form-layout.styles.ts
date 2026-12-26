import { css } from 'lit';
import { elevationShadow } from '../shared/elevation.js';
import { motionDuration, motionEasing } from '../shared/motion.js';

// Local aliases map to the `form-layout/...` Component aliases requested in the token handoff.
const sectionAliases = css`
  :host {
    --_section-gap: var(--sp-form-layout-section-gap);
    --_column-gap: var(--sp-form-layout-column-gap);
    --_field-gap: var(--sp-form-layout-field-gap);
    --_header-gap: var(--sp-form-layout-header-gap);
    --_heading-size: var(--sp-form-layout-heading-font-size);
    --_heading-line: var(--sp-form-layout-heading-line-height);
    --_heading-weight: var(--sp-form-layout-heading-weight);
    --_description-size: var(--sp-form-layout-description-font-size);
    --_description-line: var(--sp-form-layout-description-line-height);
    --_description-color: var(--sp-form-layout-description-color);
    --_divider: var(--sp-form-layout-divider-color);
    --_divider-width: var(--sp-form-layout-divider-width);
    --_danger-border: var(--sp-form-layout-danger-border);
    --_danger-heading: var(--sp-form-layout-danger-heading);
    --_radius: var(--sp-form-layout-radius);
    --_padding: var(--sp-form-layout-padding);
  }
`;

export const formLayoutStyles = [sectionAliases, css`
  :host {
    --_footer-background: var(--sp-form-layout-footer-background);
    --_footer-border: var(--sp-form-layout-footer-border);
    --_footer-gap: var(--sp-form-layout-footer-gap);
    --_enter: ${motionDuration('base')};
    --_exit: ${motionDuration('fast')};
    --_ease-enter: ${motionEasing('emphasized')};
    --_ease-exit: ${motionEasing('standard')};
    display: block; min-inline-size: 0; color: var(--sp-color-foreground-default); font-family: var(--sp-font-family-body), sans-serif;
  }
  :host([hidden]) { display: none; }
  * { box-sizing: border-box; }
  [hidden] { display: none !important; }
  .root { display: grid; gap: var(--_section-gap); min-inline-size: 0; outline: none; }
  .sections { display: grid; gap: var(--_section-gap); min-inline-size: 0; }
  /* A hairline between sections. A danger section draws its own frame instead. */
  ::slotted(sp-form-section:not(:first-child):not([tone='danger'])) { padding-block-start: var(--_section-gap); border-block-start: var(--_divider-width) solid var(--_divider); }

  .footer {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: var(--_footer-gap);
    padding-block-start: var(--_section-gap); border-block-start: var(--_divider-width) solid var(--_divider); min-inline-size: 0;
  }
  .status { flex: 1 1 auto; min-inline-size: 0; font-size: var(--_description-size); line-height: var(--_description-line); color: var(--_description-color); }
  .actions { display: flex; flex-wrap: wrap; gap: var(--_footer-gap); justify-content: flex-end; }

  /* Sticky save bar. It keeps its place in the flow, so showing it never moves the sections above. */
  .footer[data-save-bar] {
    position: sticky; inset-block-end: var(--_padding); z-index: 1;
    padding: var(--_padding); border: var(--_divider-width) solid var(--_footer-border); border-radius: var(--_radius);
    background: var(--_footer-background); box-shadow: ${elevationShadow('raised')};
    opacity: 0; translate: 0 100%; visibility: hidden;
  }
  .footer[data-save-bar][data-open] { opacity: 1; translate: 0 0; visibility: visible; }
  .root[data-ready] .footer[data-save-bar] { transition: opacity var(--_exit) var(--_ease-exit), translate var(--_exit) var(--_ease-exit), visibility 0s linear var(--_exit); }
  .root[data-ready] .footer[data-save-bar][data-open] { transition: opacity var(--_enter) var(--_ease-enter), translate var(--_enter) var(--_ease-enter), visibility 0s linear 0s; }

  @media (prefers-reduced-motion: reduce) {
    .footer[data-save-bar], .footer[data-save-bar][data-open] { translate: none; }
    .root[data-ready] .footer[data-save-bar] { transition: opacity var(--_exit) linear, visibility 0s linear var(--_exit); }
    .root[data-ready] .footer[data-save-bar][data-open] { transition: opacity var(--_exit) linear, visibility 0s linear 0s; }
  }
  @media (forced-colors: active) { .footer[data-save-bar] { border-color: CanvasText; } }
`];

export const formSectionStyles = [sectionAliases, css`
  :host { display: block; min-inline-size: 0; container-type: inline-size; color: var(--sp-color-foreground-default); font-family: var(--sp-font-family-body), sans-serif; }
  :host([hidden]) { display: none; }
  * { box-sizing: border-box; }
  [hidden] { display: none !important; }
  .root { display: grid; gap: var(--_field-gap); min-inline-size: 0; }
  .header { display: grid; gap: var(--_header-gap); align-content: start; min-inline-size: 0; }
  .heading { margin: 0; font-size: var(--_heading-size); line-height: var(--_heading-line); font-weight: var(--_heading-weight); overflow-wrap: anywhere; }
  .description { font-size: var(--_description-size); line-height: var(--_description-line); color: var(--_description-color); overflow-wrap: anywhere; }
  .content { display: grid; gap: var(--_field-gap); min-inline-size: 0; }
  .actions { display: flex; flex-wrap: wrap; gap: var(--sp-density-control-gap); }
  .root[data-tone='danger'] { padding: var(--_padding); border: var(--_divider-width) solid var(--_danger-border); border-radius: var(--_radius); }
  .root[data-tone='danger'] .heading { color: var(--_danger-heading); }
  /* Two columns once the section is wide enough: heading and description at the start, fields at the end. */
  @container (inline-size >= 48rem) {
    .root { grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); column-gap: var(--_column-gap); }
    .header[hidden] + .content { grid-column: 2; }
  }
  @media (forced-colors: active) { .root[data-tone='danger'] { border-color: CanvasText; } }
`];

export const fieldsetStyles = [sectionAliases, css`
  :host { display: block; min-inline-size: 0; color: var(--sp-color-foreground-default); font-family: var(--sp-font-family-body), sans-serif; }
  :host([hidden]) { display: none; }
  * { box-sizing: border-box; }
  [hidden] { display: none !important; }
  .root { display: grid; gap: var(--_header-gap); margin: 0; padding: 0; border: 0; min-inline-size: 0; }
  .legend { padding: 0; font-size: var(--sp-density-control-font-size-small); line-height: var(--sp-density-control-line-height-small); font-weight: var(--sp-font-weight-emphasis); }
  .description { font-size: var(--_description-size); line-height: var(--_description-line); color: var(--_description-color); }
  .content { display: grid; gap: var(--sp-form-group-gap); padding-block-start: var(--_header-gap); min-inline-size: 0; }
  .root[data-disabled] .legend, .root[data-disabled] .description { color: var(--sp-color-foreground-disabled); }
  @media (forced-colors: active) { .root[data-disabled] .legend, .root[data-disabled] .description { color: GrayText; } }
`];
