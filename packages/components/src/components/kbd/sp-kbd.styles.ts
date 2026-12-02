import { css } from 'lit';

// A key cap is a quiet muted surface with a heavier bottom edge. Height comes from the Density space
// ramp, type from the Code family and Label Small role, and the corner from the Style Selection radius
// capped to half the height so a pill Style never exceeds the cap. Colors are semantic, so Light, Dark,
// and High contrast apply without extra rules. Logical properties mirror the layout under `dir`.
export const kbdStyles = css`
  :host {
    --_height: var(--sp-density-space-6);
    --_pad: var(--sp-density-space-2);
    --_font: var(--sp-type-code-size);
    --_line: var(--sp-type-code-line-height);

    display: inline-flex;
    vertical-align: middle;
    max-inline-size: 100%;
  }

  :host([size='sm']) {
    --_height: var(--sp-density-space-5);
    --_pad: var(--sp-density-space-1-5);
    --_font: var(--sp-type-label-small-size);
    --_line: var(--sp-type-label-small-line-height);
  }

  :host([hidden]) {
    display: none;
  }

  .group {
    display: inline-flex;
    align-items: center;
    gap: var(--sp-density-space-1);
  }

  .key {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    block-size: var(--_height);
    min-inline-size: var(--_height);
    padding-inline: var(--_pad);
    border: var(--sp-border-width-default) solid var(--sp-color-border-default);
    border-block-end-width: var(--sp-border-width-emphasis);
    border-radius: min(var(--sp-style-selection-radius), calc(var(--_height) / 2));
    background: var(--sp-color-surface-muted);
    color: var(--sp-color-foreground-default);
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
