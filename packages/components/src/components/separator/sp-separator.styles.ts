import { css } from 'lit';

// A non-interactive divider. The line color, thickness, inset, label gap and label color are Separator
// Component tokens, so Style, density, color scheme, and contrast all apply.
// Spacing uses logical properties, so an inherited or nested `dir` mirrors the inset.
export const separatorStyles = css`
  :host {
    --_color: var(--sp-separator-color);
    --_thickness: var(--sp-separator-thickness);
    --_inset: var(--sp-separator-inset);
    --_gap: var(--sp-separator-label-gap);

    display: block;
    box-sizing: border-box;
    inline-size: 100%;
  }

  :host([hidden]) {
    display: none;
  }

  /* A vertical divider is a flex item in a row: it takes the row's height. */
  :host([orientation='vertical']) {
    display: flex;
    inline-size: auto;
    align-self: stretch;
  }

  [hidden] {
    display: none !important;
  }

  .root {
    box-sizing: border-box;
    display: flex;
    flex: 1 1 auto;
    align-items: center;
    gap: var(--_gap);
    min-inline-size: 0;
  }

  :host([inset]) .root {
    padding-inline-start: var(--_inset);
  }

  :host([orientation='vertical']) .root {
    flex-direction: column;
    justify-content: center;
  }

  :host([orientation='vertical'][inset]) .root {
    padding-inline-start: 0;
    padding-block: var(--_inset);
  }

  .line {
    display: block;
    flex: 1 1 0;
    background: var(--_color);
  }

  :host(:not([orientation='vertical'])) .line {
    block-size: var(--_thickness);
    min-inline-size: 0;
  }

  :host([orientation='vertical']) .line {
    inline-size: var(--_thickness);
    min-block-size: 0;
  }

  .label {
    flex: none;
    max-inline-size: 100%;
    color: var(--sp-separator-label-foreground);
    font-family: var(--sp-type-caption-family);
    font-size: var(--sp-type-caption-size);
    font-weight: var(--sp-type-caption-weight);
    line-height: var(--sp-type-caption-line-height);
    letter-spacing: var(--sp-type-caption-letter-spacing);
    text-align: center;
  }

  /* Backgrounds are replaced in forced-colors mode, so draw the line with a system color. */
  @media (forced-colors: active) {
    .line {
      forced-color-adjust: none;
      background: CanvasText;
    }

    .label {
      color: CanvasText;
    }
  }
`;
