import { LitElement, html } from 'lit';
import { emptyMediaStyles, emptyStyles } from './sp-empty.styles.js';

export type EmptyHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;
export type EmptyMediaVariant = 'default' | 'icon';

/**
 * An empty state for a page, a panel, a card or a table with nothing to show yet: optional media, a title,
 * a description and a content area for actions or a small form. It follows the shadcn Empty anatomy
 * (media, header with title and description, content) as one element with named slots.
 *
 * The column is centered on transparent ground, so it sits on any surface. `bordered` draws a dashed outline
 * around it, for a drop or placeholder area. Spacing, media size, radius and type come from the `empty/*`
 * Component tokens, which alias Density, Semantic and Style roles, so Relaxed and Compact density, every
 * Style, color scheme, contrast and a nested or inherited `dir` apply.
 *
 * The title is exposed as a heading at `heading-level` (3 by default) so it joins the page outline; set the
 * level that fits where the empty state sits. The component adds no live region: if it replaces content
 * after a search or filter, announce the change from the page.
 *
 * @slot media - An `sp-empty-media`, an avatar or an image above the title. Hidden when empty.
 * @slot title - Short heading. Hidden when empty.
 * @slot - Description. Hidden when empty. Directly slotted links are underlined.
 * @slot content - Actions, links or a small form below the text. Hidden when empty.
 * @csspart base - The centered column.
 * @csspart header - The wrapper around media, title and description.
 * @csspart media - The wrapper around the media slot.
 * @csspart title - The heading wrapper around the title slot.
 * @csspart description - The wrapper around the default slot.
 * @csspart content - The wrapper around the content slot.
 */
export class SpEmpty extends LitElement {
  static override styles = emptyStyles;

  static override properties = {
    bordered: { type: Boolean, reflect: true },
    headingLevel: { type: Number, attribute: 'heading-level' },
    _hasMedia: { state: true },
    _hasTitle: { state: true },
    _hasDescription: { state: true },
    _hasContent: { state: true },
  };

  /** Draws a dashed border around the empty state. */
  declare bordered: boolean;
  /** Level of the title heading, 1 to 6. Defaults to 3. */
  declare headingLevel: EmptyHeadingLevel;

  declare _hasMedia: boolean;
  declare _hasTitle: boolean;
  declare _hasDescription: boolean;
  declare _hasContent: boolean;

  constructor() {
    super();
    this.bordered = false;
    this.headingLevel = 3;
    this._hasMedia = false;
    this._hasTitle = false;
    this._hasDescription = false;
    this._hasContent = false;
  }

  override render() {
    const level = Math.min(6, Math.max(1, Math.round(Number(this.headingLevel)) || 3));
    return html`<div class="base" part="base">
      <div class="header" part="header" ?hidden=${!this._hasMedia && !this._hasTitle && !this._hasDescription}>
        <div class="media" part="media" ?hidden=${!this._hasMedia}><slot name="media" @slotchange=${this.#mediaChange}></slot></div>
        <div class="title" part="title" role="heading" aria-level=${level} ?hidden=${!this._hasTitle}><slot name="title" @slotchange=${this.#titleChange}></slot></div>
        <div class="description" part="description" ?hidden=${!this._hasDescription}><slot @slotchange=${this.#descriptionChange}></slot></div>
      </div>
      <div class="content" part="content" ?hidden=${!this._hasContent}><slot name="content" @slotchange=${this.#contentChange}></slot></div>
    </div>`;
  }

  #mediaChange = (event: Event) => {
    this._hasMedia = hasContent(event.target as HTMLSlotElement);
  };

  #titleChange = (event: Event) => {
    this._hasTitle = hasContent(event.target as HTMLSlotElement);
  };

  #descriptionChange = (event: Event) => {
    this._hasDescription = hasContent(event.target as HTMLSlotElement);
  };

  #contentChange = (event: Event) => {
    this._hasContent = hasContent(event.target as HTMLSlotElement);
  };
}

/**
 * The media of an empty state, placed in the `media` slot of `sp-empty`. `variant="icon"` frames a single
 * icon in a muted tile sized by Density; `default` shows its content as is, for an avatar, an avatar group
 * or an image. Media is decorative by default: mark a slotted `<svg>` `aria-hidden`, and give an image
 * meaningful `alt` text only when it adds information the title does not.
 *
 * @slot - The icon, avatar or image.
 */
export class SpEmptyMedia extends LitElement {
  static override styles = emptyMediaStyles;

  static override properties = {
    variant: { reflect: true },
  };

  /** `icon` frames an icon in a tile; `default` shows the content unframed. */
  declare variant: EmptyMediaVariant;

  constructor() {
    super();
    this.variant = 'default';
  }

  override render() {
    return html`<slot></slot>`;
  }
}

// Whitespace-only text between tags does not count as content.
function hasContent(slot: HTMLSlotElement): boolean {
  return slot.assignedNodes().some(node => node.nodeType !== Node.TEXT_NODE || (node.textContent ?? '').trim() !== '');
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-empty': SpEmpty;
    'sp-empty-media': SpEmptyMedia;
  }
}
