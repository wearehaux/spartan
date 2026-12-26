import { css } from 'lit';

// Empty. A centered column on transparent ground (shadcn Empty): header (media, title, description) over a
// content area. Every length and color reads an `empty/...` Component token through a local `--_` alias:
// padding and gaps alias Density space, the icon media tile aliases the Density control height, icon size
// and large control radius, the title uses the subheading type role and the description the body small
// role in the muted foreground. `bordered` draws a dashed `empty/border` outline at the Surface radius.
// The header and content share the `empty/content-max-inline-size` measure so long text stays readable.
// Layout is logical, so an inherited or nested `dir` mirrors it.
export const emptyStyles = css`
  :host {
    --_padding: var(--sp-empty-padding);
    --_gap: var(--sp-empty-gap);
    --_header-gap: var(--sp-empty-header-gap);
    --_content-gap: var(--sp-empty-content-gap);
    --_measure: var(--sp-empty-content-max-inline-size);
    --_radius: var(--sp-empty-radius);
    --_border-width: var(--sp-empty-border-width);
    --_border: var(--sp-empty-border);

    display: block;
    min-inline-size: 0;
    color: var(--sp-color-foreground-default);
    font-family: var(--sp-type-body-small-family), system-ui, sans-serif;
    font-size: var(--sp-type-body-small-size);
    font-weight: var(--sp-type-body-small-weight);
    line-height: var(--sp-type-body-small-line-height);
    letter-spacing: var(--sp-type-body-small-letter-spacing);
  }

  :host([hidden]) {
    display: none;
  }

  [hidden] {
    display: none !important;
  }

  .base {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--_gap);
    block-size: 100%;
    min-inline-size: 0;
    padding: var(--_padding);
    border: var(--_border-width) dashed transparent;
    border-radius: var(--_radius);
    text-align: center;
    text-wrap: balance;
  }

  :host([bordered]) .base {
    border-color: var(--_border);
  }

  .header,
  .content {
    display: flex;
    flex-direction: column;
    align-items: center;
    inline-size: 100%;
    max-inline-size: var(--_measure);
    min-inline-size: 0;
    overflow-wrap: anywhere;
  }

  .header {
    gap: var(--_header-gap);
  }

  .content {
    gap: var(--_content-gap);
  }

  /* The media sits one header gap further from the title than the title sits from the description. */
  .media {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    margin-block-end: var(--_header-gap);
  }

  .title {
    color: var(--sp-color-foreground-default);
    font-family: var(--sp-type-subheading-family), system-ui, sans-serif;
    font-size: var(--sp-empty-title-font-size);
    font-weight: var(--sp-empty-title-weight);
    line-height: var(--sp-empty-title-line-height);
    letter-spacing: var(--sp-type-subheading-letter-spacing);
  }

  .description {
    color: var(--sp-empty-description-color);
    font-size: var(--sp-empty-description-font-size);
    line-height: var(--sp-empty-description-line-height);
    text-wrap: pretty;
  }

  .description ::slotted(a) {
    color: inherit;
    text-decoration: underline;
    text-underline-offset: var(--sp-density-space-1);
  }

  @media (hover: hover) {
    .description ::slotted(a:hover) {
      color: var(--sp-color-foreground-default);
    }
  }

  @media (forced-colors: active) {
    :host([bordered]) .base {
      border-color: CanvasText;
    }
  }
`;

// Empty media. `default` lays its content out unframed (an avatar, an avatar group or an image). `icon`
// frames one icon in a tile: `empty/media-size` square (the Density base control height, 40 Relaxed and 32
// Compact), `empty/media-radius`, the muted surface and default foreground, with the icon at
// `empty/media-icon-size` (the Density large control icon, 24 Relaxed and 20 Compact).
export const emptyMediaStyles = css`
  :host {
    --_size: var(--sp-empty-media-size);
    --_icon-size: var(--sp-empty-media-icon-size);

    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
  }

  :host([hidden]) {
    display: none;
  }

  :host([variant='icon']) {
    inline-size: var(--_size);
    block-size: var(--_size);
    border-radius: var(--sp-empty-media-radius);
    background: var(--sp-empty-media-background);
    color: var(--sp-empty-media-foreground);
  }

  :host([variant='icon']) ::slotted(svg),
  :host([variant='icon']) ::slotted(img) {
    display: block;
    flex: none;
    inline-size: var(--_icon-size);
    block-size: var(--_icon-size);
  }

  @media (forced-colors: active) {
    :host([variant='icon']) {
      border: var(--sp-empty-border-width) solid CanvasText;
    }
  }
`;
