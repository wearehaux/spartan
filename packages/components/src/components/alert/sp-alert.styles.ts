import { css } from 'lit';

// Color roles per tone, then per variant (same pattern as Badge):
//   soft    : the tone's surface with its text role, border drawn transparent
//   outline : transparent with a tone border and the tone's text role
//   solid   : the tone's default fill with its foreground
// Neutral uses Semantic Foreground, Surface and Border roles; the other tones are Semantic status
// roles. Only warning has a border role, so the other outline borders use the tone's default fill.
// Every variant keeps a 1px border (transparent when it is not drawn), so the three measure the same.
// Radius is the Style-owned surface radius. Spacing is Density, type is the type roles. All layout
// uses logical properties, so an inherited or nested `dir` mirrors the icon, text and dismiss button.
export const alertStyles = css`
  :host {
    --_strong: var(--sp-color-foreground-default);
    --_on-strong: var(--sp-color-foreground-inverse);
    --_surface: var(--sp-color-surface-muted);
    --_text: var(--sp-color-foreground-default);
    --_line: var(--sp-color-border-strong);

    display: block;
    min-inline-size: 0;
  }

  :host(:not([open])),
  :host([hidden]) {
    display: none;
  }

  :host([tone='info']) {
    --_strong: var(--sp-color-information-default);
    --_on-strong: var(--sp-color-information-foreground);
    --_surface: var(--sp-color-information-surface);
    --_text: var(--sp-color-information-text);
    --_line: var(--sp-color-information-default);
  }

  :host([tone='success']) {
    --_strong: var(--sp-color-success-default);
    --_on-strong: var(--sp-color-success-foreground);
    --_surface: var(--sp-color-success-surface);
    --_text: var(--sp-color-success-text);
    --_line: var(--sp-color-success-default);
  }

  :host([tone='warning']) {
    --_strong: var(--sp-color-warning-default);
    --_on-strong: var(--sp-color-warning-foreground);
    --_surface: var(--sp-color-warning-surface);
    --_text: var(--sp-color-warning-text);
    --_line: var(--sp-color-warning-border);
  }

  :host([tone='danger']) {
    --_strong: var(--sp-color-danger-default);
    --_on-strong: var(--sp-color-danger-foreground);
    --_surface: var(--sp-color-danger-surface);
    --_text: var(--sp-color-danger-text);
    --_line: var(--sp-color-danger-default);
  }

  /* Soft is the default variant. */
  .base {
    --_bg: var(--_surface);
    --_color: var(--_text);
    --_border: transparent;
    --_focus: var(--sp-icon-button-focus-color);
    /* The first text line sets the height of the icon and dismiss boxes, so both center on it. */
    --_line-size: calc(var(--sp-type-body-small-size) * var(--sp-type-body-small-line-height));
    --_title-line: calc(var(--sp-type-label-size) * var(--sp-type-label-line-height));
    --_first-line: var(--_title-line);

    box-sizing: border-box;
    display: flex;
    align-items: flex-start;
    gap: var(--sp-density-space-3);
    inline-size: 100%;
    padding-block: var(--sp-density-space-3);
    padding-inline: var(--sp-density-space-4);
    border: var(--sp-border-width-default) solid var(--_border);
    border-radius: var(--sp-surface-radius);
    background: var(--_bg);
    color: var(--_color);
    font-family: var(--sp-type-body-small-family), system-ui, sans-serif;
    font-size: var(--sp-type-body-small-size);
    font-weight: var(--sp-type-body-small-weight);
    line-height: var(--sp-type-body-small-line-height);
    letter-spacing: var(--sp-type-body-small-letter-spacing);
  }

  .base[hidden] {
    display: none;
  }

  :host([variant='outline']) .base {
    --_bg: transparent;
    --_border: var(--_line);
  }

  :host([variant='solid']) .base {
    --_bg: var(--_strong);
    --_color: var(--_on-strong);
    --_border: var(--_strong);
    --_focus: var(--_on-strong);
  }

  /* Without a title the description is the first line, so the icon centers on it. */
  .base:has(.title:not(.has-content)) {
    --_first-line: var(--_line-size);
  }

  /* The icon box is one first line tall; the glyph is centered in it at the Density icon size. */
  .icon {
    display: none;
    flex: none;
    align-items: center;
    justify-content: center;
    inline-size: var(--sp-button-icon-size-sm);
    block-size: var(--_first-line);
  }

  .icon.has-content {
    display: flex;
  }

  .icon svg,
  .icon ::slotted(*) {
    display: block;
    inline-size: 100%;
    block-size: 100%;
  }

  /* Main row: text then actions. Actions wrap below the text when the alert is narrow or the text is long. */
  .main {
    display: flex;
    flex: 1 1 0;
    flex-wrap: wrap;
    align-items: center;
    column-gap: var(--sp-density-space-4);
    row-gap: var(--sp-density-space-3);
    min-inline-size: 0;
  }

  .content {
    display: grid;
    flex: 1 1 calc(var(--sp-density-space-16) * 3);
    gap: var(--sp-density-space-1);
    min-inline-size: 0;
    overflow-wrap: anywhere;
  }

  .content:not(:has(.has-content)) {
    display: none;
  }

  .title,
  .description {
    display: none;
    min-inline-size: 0;
  }

  .title.has-content,
  .description.has-content {
    display: block;
  }

  .title {
    font-family: var(--sp-type-label-family), system-ui, sans-serif;
    font-size: var(--sp-type-label-size);
    font-weight: var(--sp-type-label-weight);
    line-height: var(--sp-type-label-line-height);
    letter-spacing: var(--sp-type-label-letter-spacing);
  }

  .actions {
    display: none;
    flex: none;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--sp-density-space-2);
    max-inline-size: 100%;
  }

  .actions.has-content {
    display: flex;
  }

  .dismiss {
    all: unset;
    box-sizing: border-box;
    position: relative;
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    inline-size: var(--sp-icon-button-size-xs);
    block-size: var(--sp-icon-button-size-xs);
    /* Center the button on the first text line without growing the row. */
    margin-block: calc((var(--_first-line) - var(--sp-icon-button-size-xs)) / 2);
    border-radius: var(--sp-style-button-radius);
    color: inherit;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  .dismiss svg {
    display: block;
    inline-size: var(--sp-icon-button-icon-size-xs);
    block-size: var(--sp-icon-button-icon-size-xs);
  }

  @media (hover: hover) {
    .dismiss:hover {
      background: color-mix(in srgb, currentColor 12%, transparent);
    }
  }

  .dismiss:active {
    background: color-mix(in srgb, currentColor 20%, transparent);
  }

  .dismiss:focus-visible {
    outline: var(--sp-icon-button-focus-width) solid var(--_focus);
    outline-offset: var(--sp-density-space-0-5);
  }

  @media (forced-colors: active) {
    .base {
      border-color: CanvasText;
    }

    .dismiss:focus-visible {
      outline-color: Highlight;
    }
  }
`;
