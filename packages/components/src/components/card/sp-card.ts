import { LitElement, html, type PropertyValues } from 'lit';
import { html as staticHtml, unsafeStatic } from 'lit/static-html.js';
import { cardStyles } from './sp-card.styles.js';

export type CardVariant = 'default' | 'outline' | 'filled' | 'elevated';
export type CardSize = 'sm' | 'md' | 'lg';
export type CardOrientation = 'vertical' | 'horizontal';
export type CardHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

type Region = 'media' | 'title' | 'description' | 'action' | 'content' | 'footer';
type Filled = Record<Region, boolean>;

const NONE: Filled = { media: false, title: false, description: false, action: false, content: false, footer: false };

// A slot counts as filled when an element or non-blank text is assigned. Whitespace between
// tags in a template must not keep an empty header or footer open.
const hasContent = (slot: HTMLSlotElement) =>
  slot.assignedNodes({ flatten: true }).some(node => node.nodeType === Node.ELEMENT_NODE || (node.nodeType === Node.TEXT_NODE && node.textContent!.trim() !== ''));

const clampLevel = (value: unknown): CardHeadingLevel => {
  const n = Math.trunc(Number(value));
  return (n >= 1 && n <= 6 ? n : 3) as CardHeadingLevel;
};

/**
 * A surface that groups related content: an optional media area, a header (title, description,
 * action), a body, and a footer. It is a container, not a control: it has no role, no focus stop
 * and no events of its own.
 *
 * Anatomy follows the shadcn Card (header, title, description, action, content, footer) with a
 * `media` slot added. Empty regions collapse, so a card with only a title and a body has no blank
 * header or footer space.
 *
 * `variant` picks the surface treatment. `default` follows the active Style (Atlas and Selene draw
 * a border, Helios a layered shadow, Ares a strong boundary); `outline`, `filled` and `elevated`
 * override it. `size` sets padding. Card padding is the approved 16 px horizontal and 20 px
 * vertical for `md` in both densities; `sm` and `lg` use the fixed density space roles.
 *
 * The title renders inside a real heading element. `heading-level` (1 to 6, default 3) sets its
 * level, so the card fits the outline of the page. Slot plain text or inline content in `title`,
 * not a heading of your own.
 *
 * `interactive` makes the whole card the hit area of ONE real link or button. Slot the target as
 * the `title` element itself, for example `<a slot="title" href="/projects/1">Project</a>` or
 * `<button slot="title" type="button">Project</button>`. The component stretches that element's hit
 * area across the card with a pseudo-element, so the native link and button behavior (middle
 * click, context menu, Enter, Space, form semantics) is kept and the tab order has one stop. Controls
 * in the `action` and `footer` slots, and interactive elements slotted directly into the default
 * slot, sit above the stretched area and stay independently clickable. The card does not set
 * `aria-pressed`, `aria-current` or `aria-selected`: put them on the target.
 *
 * `selected` is visual only. It draws a System selection ring that does not change the card size.
 *
 * Layout uses logical properties, so an inherited or nested `dir` mirrors the card, including the
 * media side in the horizontal orientation. The horizontal orientation wraps the media above the
 * body when the card is narrow, with no breakpoint.
 *
 * @slot - Body content.
 * @slot media - Full-bleed media (an image, a chart, a skeleton) outside the padding. Top in the
 *   vertical orientation, inline-start in the horizontal one.
 * @slot title - The card title. For an interactive card, the link or button that is the target.
 * @slot description - Supporting text under the title.
 * @slot action - Controls aligned to the end of the header, such as an icon button or a menu.
 * @slot footer - Footer content, usually actions.
 * @csspart base - The card surface.
 * @csspart media - The wrapper around the `media` slot.
 * @csspart body - The padded column that holds header, content and footer.
 * @csspart header - The row with the title block and the action.
 * @csspart title - The heading element.
 * @csspart description - The wrapper around the `description` slot.
 * @csspart action - The wrapper around the `action` slot.
 * @csspart content - The wrapper around the default slot.
 * @csspart footer - The wrapper around the `footer` slot.
 */
export class SpCard extends LitElement {
  static override styles = cardStyles;

  static override properties = {
    variant: { reflect: true },
    size: { reflect: true },
    orientation: { reflect: true },
    headingLevel: { type: Number, attribute: 'heading-level', reflect: true },
    interactive: { type: Boolean, reflect: true },
    selected: { type: Boolean, reflect: true },
    flushContent: { type: Boolean, attribute: 'flush-content', reflect: true },
    _filled: { state: true },
  };

  /** Surface treatment. `default` follows the Style; the others are explicit overrides. */
  declare variant: CardVariant;
  /** Padding scale. `md` is the approved Card padding. */
  declare size: CardSize;
  /** `horizontal` puts the media at the inline-start edge, and wraps it above the body when narrow. */
  declare orientation: CardOrientation;
  /** Level of the heading that wraps the `title` slot, 1 to 6. Other values fall back to 3. */
  declare headingLevel: CardHeadingLevel;
  /** Stretches the hit area of the slotted title link or button across the whole card. */
  declare interactive: boolean;
  /** Draws the selection ring. Visual only: convey the state on the target (aria-pressed, aria-current). */
  declare selected: boolean;
  /** Removes the horizontal padding of the default slot, for tables, lists and charts that touch the edges. */
  declare flushContent: boolean;

  declare _filled: Filled;

  #warned = false;

  constructor() {
    super();
    this.addEventListener('pointerdown', this.#onPress);
    this.variant = 'default';
    this.size = 'md';
    this.orientation = 'vertical';
    this.headingLevel = 3;
    this.interactive = false;
    this.selected = false;
    this.flushContent = false;
    this._filled = NONE;
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('headingLevel')) this.headingLevel = clampLevel(this.headingLevel);
  }

  override render() {
    const f = this._filled;
    const header = f.title || f.description || f.action;
    const tag = unsafeStatic(`h${clampLevel(this.headingLevel)}`);
    return html`<div class="base" part="base">
      <div class="clip">
        <div class="media" part="media" ?data-empty=${!f.media}><slot name="media" @slotchange=${(e: Event) => this.#sync('media', e)}></slot></div>
        <div class="body" part="body" ?data-empty=${!(header || f.content || f.footer)}>
          <div class="header" part="header" ?data-empty=${!header}>
            <div class="heading-group">
              ${staticHtml`<${tag} class="title" part="title" ?data-empty=${!f.title}><slot name="title" @slotchange=${(e: Event) => this.#sync('title', e)}></slot></${tag}>`}
              <div class="description" part="description" ?data-empty=${!f.description}><slot name="description" @slotchange=${(e: Event) => this.#sync('description', e)}></slot></div>
            </div>
            <div class="action" part="action" ?data-empty=${!f.action}><slot name="action" @slotchange=${(e: Event) => this.#sync('action', e)}></slot></div>
          </div>
          <div class="content" part="content" ?data-empty=${!f.content}><slot @slotchange=${(e: Event) => this.#sync('content', e)}></slot></div>
          <div class="footer" part="footer" ?data-empty=${!f.footer}><slot name="footer" @slotchange=${(e: Event) => this.#sync('footer', e)}></slot></div>
        </div>
      </div>
    </div>`;
  }

  // Press feedback for an interactive card: while the primary button is held on the title target (its
  // stretched hit area covers the card), the base carries `data-pressed` and settles to the press scale.
  // Presses on action, footer or content controls hit those controls instead, so the card stays still.
  // `:has()` inside `:host()` does not match in Chromium, so this state is set from script.
  #onPress = (event: PointerEvent) => {
    if (!this.interactive || event.button !== 0) return;
    const target = event.target as Element | null;
    if (!target || target.getAttribute('slot') !== 'title' || target.parentElement !== this) return;
    if (!target.matches('a[href], button:not(:disabled)') || target.getAttribute('aria-disabled') === 'true') return;
    const base = this.renderRoot.querySelector('.base');
    if (!base) return;
    base.toggleAttribute('data-pressed', true);
    const release = () => {
      base.removeAttribute('data-pressed');
      window.removeEventListener('pointerup', release, true);
      window.removeEventListener('pointercancel', release, true);
    };
    window.addEventListener('pointerup', release, true);
    window.addEventListener('pointercancel', release, true);
  };

  #sync(region: Region, event: Event) {
    const slot = event.target as HTMLSlotElement;
    const filled = hasContent(slot);
    if (this._filled[region] !== filled) this._filled = { ...this._filled, [region]: filled };
    if (region === 'title') this.#checkTarget(slot);
  }

  // An interactive card needs a real link or button as its target; without one it would look
  // clickable and do nothing. Warn once so the mistake shows up in development.
  #checkTarget(slot: HTMLSlotElement) {
    if (!this.interactive || this.#warned) return;
    const target = slot.assignedElements({ flatten: true }).some(el => el.matches('a[href], button'));
    if (!target) {
      this.#warned = true;
      console.warn('sp-card: `interactive` needs the title slot to hold the link or button itself, for example <a slot="title" href="...">.', this);
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-card': SpCard;
  }
}
