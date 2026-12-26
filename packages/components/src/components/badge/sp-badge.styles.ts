import { css } from 'lit';

// Color roles per tone, then per variant:
//   solid   : the tone's default fill with its foreground
//   soft    : the tone's surface with its text role
//   outline : transparent with a tone border and the tone's text role
// Neutral uses Semantic Foreground and Surface roles, Primary follows the Brand hue, and the other
// tones are Semantic status roles whose border role draws the outline. Every variant keeps a 1px
// border (transparent when it is not drawn) so the three variants measure the same. Size, padding
// and radius are Component tokens. Spacing and alignment use logical properties.
export const badgeStyles = css`
  :host {
    --_fill: var(--sp-color-surface-muted);
    --_text: var(--sp-color-foreground-default);
    --_line: var(--sp-color-border-strong);
    --_strong: var(--sp-color-foreground-default);
    --_on-strong: var(--sp-color-foreground-inverse);
    --_surface: var(--sp-color-surface-muted);

    display: inline-flex;
    max-inline-size: 100%;
    vertical-align: middle;
  }

  :host([hidden]) {
    display: none;
  }

  :host([tone='primary']) {
    --_strong: var(--sp-color-primary-default);
    --_on-strong: var(--sp-color-primary-foreground);
    --_surface: var(--sp-color-primary-surface);
    --_text: var(--sp-color-primary-text);
    --_line: var(--sp-color-primary-default);
  }

  :host([tone='success']) {
    --_strong: var(--sp-color-success-default);
    --_on-strong: var(--sp-color-success-foreground);
    --_surface: var(--sp-color-success-surface);
    --_text: var(--sp-color-success-text);
    --_line: var(--sp-color-success-border);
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
    --_line: var(--sp-color-danger-border);
  }

  :host([tone='info']) {
    --_strong: var(--sp-color-information-default);
    --_on-strong: var(--sp-color-information-foreground);
    --_surface: var(--sp-color-information-surface);
    --_text: var(--sp-color-information-text);
    --_line: var(--sp-color-information-border);
  }

  /* Soft is the default variant. */
  .base {
    --_font-size: var(--sp-type-label-small-size);
    --_line-height: var(--sp-type-label-small-line-height);
    --_pad-x: var(--sp-badge-padding-x-sm);
    --_pad-y: var(--sp-density-space-0);
    --_min-height: 0;
    --_bg: var(--_surface);
    --_color: var(--_text);
    --_border: transparent;

    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--sp-badge-gap);
    min-inline-size: 0;
    max-inline-size: 100%;
    min-block-size: var(--_min-height);
    padding-block: var(--_pad-y);
    padding-inline: var(--_pad-x);
    border: var(--sp-border-width-default) solid var(--_border);
    border-radius: var(--sp-badge-radius);
    background: var(--_bg);
    color: var(--_color);
    font-family: var(--sp-type-label-small-family), system-ui, sans-serif;
    font-size: var(--_font-size);
    font-weight: var(--sp-type-label-small-weight);
    line-height: var(--_line-height);
    letter-spacing: var(--sp-type-label-small-letter-spacing);
    white-space: nowrap;
    cursor: default;
    user-select: none;
  }

  :host([size='md']) .base {
    --_pad-x: var(--sp-badge-padding-x);
    --_pad-y: var(--sp-badge-padding-y);
  }

  :host([size='lg']) .base {
    --_font-size: var(--sp-type-label-size);
    --_line-height: var(--sp-type-label-line-height);
    --_pad-x: var(--sp-badge-padding-x-lg);
    --_pad-y: var(--sp-density-space-0);
    --_min-height: var(--sp-badge-height);

    font-family: var(--sp-type-label-family), system-ui, sans-serif;
    font-weight: var(--sp-type-label-weight);
    letter-spacing: var(--sp-type-label-letter-spacing);
  }

  :host([variant='solid']) .base {
    --_bg: var(--_strong);
    --_color: var(--_on-strong);
    --_border: var(--_strong);
  }

  :host([variant='outline']) .base {
    --_bg: transparent;
    --_color: var(--_text);
    --_border: var(--_line);
  }

  .label {
    display: block;
    min-inline-size: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  /* Icon and dot scale with the badge type size, so Density and size change them together. */
  .icon {
    display: none;
    flex: none;
    inline-size: var(--_font-size);
    block-size: var(--_font-size);
  }

  .icon.has-content {
    display: block;
  }

  .icon ::slotted(*) {
    display: block;
    inline-size: 100%;
    block-size: 100%;
  }

  .dot {
    flex: none;
    inline-size: calc(var(--_font-size) / 2);
    block-size: calc(var(--_font-size) / 2);
    border-radius: var(--sp-radius-pill);
    background: currentColor;
  }

  /* Forced colors drop fills, so the pill keeps a system border and a system-colored dot. */
  @media (forced-colors: active) {
    .base {
      border-color: CanvasText;
      color: CanvasText;
    }

    .dot {
      forced-color-adjust: none;
      background: CanvasText;
    }
  }
`;
