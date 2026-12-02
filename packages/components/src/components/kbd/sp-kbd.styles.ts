import { css } from 'lit';

// A key cap is a quiet muted surface with a heavier bottom edge. Height, padding, type and colors are
// Kbd Component tokens over the Density space ramp, the Code and Label Small type roles and Semantic
// colors, and the corner follows the Style Selection radius capped to half the height so a pill Style
// never exceeds the cap. Light, Dark and High contrast apply without extra rules. Logical properties
// mirror the layout under `dir`.
export const kbdStyles = css`
  :host {
    --_height: var(--sp-kbd-height-md);
    --_pad: var(--sp-kbd-padding-x-md);
    --_font: var(--sp-kbd-font-size-md);
    --_line: var(--sp-kbd-line-height-md);

    display: inline-flex;
    vertical-align: middle;
    max-inline-size: 100%;
  }

  :host([size='sm']) {
    --_height: var(--sp-kbd-height-sm);
    --_pad: var(--sp-kbd-padding-x-sm);
    --_font: var(--sp-kbd-font-size-sm);
    --_line: var(--sp-kbd-line-height-sm);
  }

  :host([hidden]) {
    display: none;
  }

  .group {
    display: inline-flex;
    align-items: center;
    gap: var(--sp-kbd-gap);
  }

  .key {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    block-size: var(--_height);
    min-inline-size: var(--_height);
    padding-inline: var(--_pad);
    border: var(--sp-border-width-default) solid var(--sp-kbd-border);
    border-block-end-width: var(--sp-border-width-emphasis);
    border-radius: min(var(--sp-kbd-radius), calc(var(--_height) / 2));
    background: var(--sp-kbd-background);
    color: var(--sp-kbd-foreground);
    font-family: var(--sp-type-code-family), ui-monospace, monospace;
    font-size: var(--_font);
    font-weight: var(--sp-type-label-small-weight);
    line-height: var(--_line);
    letter-spacing: var(--sp-type-code-letter-spacing);
    white-space: nowrap;
    user-select: none;
  }

  /* Visually hidden text that assistive technology still reads. */
  .sr {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    margin: -1px;
    padding: 0;
    border: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  @media (forced-colors: active) {
    .key {
      border-color: ButtonText;
      background: ButtonFace;
      color: ButtonText;
    }
  }
`;
