import { LitElement, html, nothing, type PropertyValues } from 'lit';
import { hoverCardStyles } from './sp-hover-card.styles.js';
import { inBrowser } from '../shared/ui-sdk.js';

if (inBrowser) void import('@ui-sdk/web/hover-card');

export type HoverCardSide = 'top' | 'right' | 'bottom' | 'left';
export type HoverCardAlign = 'start' | 'center' | 'end';
/** A side, optionally followed by `-start` or `-end`. `start` and `end` follow the reading direction. */
export type HoverCardPlacement =
  | HoverCardSide
  | 'top-start' | 'top-end' | 'bottom-start' | 'bottom-end'
  | 'left-start' | 'left-end' | 'right-start' | 'right-end';

export interface HoverCardOpenChangeDetail {
  /** Whether the card is about to be open. */
  open: boolean;
  /** What asked for the change: `trigger-hover`, `trigger-focus`, `focus-out`, `escape-key`, `outside-press` or `window-blur`. */
  reason: string;
}

export interface HoverCardOpenCompleteDetail {
  /** Whether the card finished opening (true) or closing (false). */
  open: boolean;
}

type UiHoverCard = HTMLElement & { open: boolean; api?: { setOpen(open: boolean, options?: { reason?: string; event?: Event }): boolean } };

const SIDES = ['top', 'right', 'bottom', 'left'];
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * A rich preview that opens when a person rests the pointer on the trigger or moves keyboard focus to it,
 * built on ui-sdk Hover Card. The whole `ui-hover-card` tree renders in this element's shadow root, so
 * ui-sdk binds the parts and owns the top layer, anchor positioning (it flips and shifts at the window
 * edge), the open and close delays, pointer travel from the trigger into the card, Escape, outside press
 * and focus leaving.
 *
 * Put the trigger (usually a link) in the default slot and the card in `slot="content"`. The card may hold
 * interactive content: the pointer can cross the gap into it, and Tab from the trigger moves into it.
 *
 * Accessibility. The card is supplementary. It opens on hover and keyboard focus only, so touch and screen
 * reader users may never see it. Everything it shows must be reachable from the page the trigger goes to,
 * and the trigger must work fully without the card: give it an `href` and an accessible name. Do not use
 * a hover card for a label of an icon button (use a tooltip) or for content that opens on a press (use a
 * popover).
 *
 * Open state is uncontrolled by default. Setting `open` from script opens or closes the card without
 * firing an event, like a native input. A person's action fires the cancelable, bubbling
 * `sp-open-change`; call `preventDefault()` to keep the current state, which is how to control the card.
 *
 * @fires sp-open-change - The card wants to open or close. `detail` is `{ open, reason }`. Cancelable.
 * @fires sp-open-complete - The card finished opening or closing, after its transition. `detail` is `{ open }`.
 * @slot - The trigger, usually a link.
 * @slot content - The card content.
 * @csspart trigger - The inline box around the trigger.
 * @csspart content - The card surface.
 * @csspart arrow - The arrow, when `arrow` is set.
 */
export class SpHoverCard extends LitElement {
  static override styles = hoverCardStyles;

  static override properties = {
    open: { type: Boolean, reflect: true },
    placement: { reflect: true },
    offset: { type: Number, reflect: true },
    openDelay: { type: Number, attribute: 'open-delay', reflect: true },
    closeDelay: { type: Number, attribute: 'close-delay', reflect: true },
    arrow: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
  };

  /** Whether the card is showing. Setting it from script fires no event. */
  declare open: boolean;
  /** Where the card opens: a side, optionally with `-start` or `-end`. It flips when there is no room. */
  declare placement: HoverCardPlacement;
  /** Gap between the trigger and the card, in pixels. */
  declare offset: number;
  /** Milliseconds the pointer rests on the trigger, or focus stays on it, before the card opens. */
  declare openDelay: number;
  /** Milliseconds before the card closes once the pointer leaves the trigger and the card. */
  declare closeDelay: number;
  /** Shows an arrow that points at the trigger from the side the card lands on. */
  declare arrow: boolean;
  /** Stops the card from opening. The trigger keeps working as it does without a card. */
  declare disabled: boolean;

  constructor() {
    super();
    this.open = false;
    this.placement = 'bottom';
    this.offset = 8;
    this.openDelay = 600;
    this.closeDelay = 300;
    this.arrow = false;
    this.disabled = false;
  }

  get #ui() { return this.renderRoot?.querySelector<UiHoverCard>('ui-hover-card') ?? null; }

  /** Opens the card now, without delay or event. */
  show() { this.open = true; }
  /** Closes the card now, without delay or event. */
  hide() { this.open = false; }

  get #side(): HoverCardSide {
    const side = String(this.placement).split('-')[0];
    return (SIDES.includes(side) ? side : 'bottom') as HoverCardSide;
  }

  get #align(): HoverCardAlign {
    const align = String(this.placement).split('-')[1];
    return align === 'start' || align === 'end' ? align : 'center';
  }

  override connectedCallback() {
    super.connectedCallback();
    window.addEventListener('pointerdown', this.#notePress, true);
    window.addEventListener('mousedown', this.#notePress, true);
    window.addEventListener('keydown', this.#noteKey, true);
  }

  override disconnectedCallback() {
    clearTimeout(this.#focusTimer);
    window.removeEventListener('pointerdown', this.#notePress, true);
    window.removeEventListener('mousedown', this.#notePress, true);
    window.removeEventListener('keydown', this.#noteKey, true);
    super.disconnectedCallback();
  }

  protected override updated(_changed: PropertyValues<this>) {
    // ui-sdk owns open state. Write ours to it only when it differs; the echo comes back as `imperative`.
    const ui = this.#ui;
    if (!ui) return;
    void customElements.whenDefined('ui-hover-card').then(() => {
      if (this.isConnected && ui.open !== this.open) ui.open = this.open;
    });
  }

  /** The first focusable element the person put in the default slot, normally the link. */
  get #triggerElement(): HTMLElement | undefined {
    const slot = this.renderRoot?.querySelector<HTMLSlotElement>('slot:not([name])');
    const nodes = slot?.assignedElements({ flatten: true }) ?? [];
    return nodes.map(node => node.matches(FOCUSABLE) ? node as HTMLElement : node.querySelector<HTMLElement>(FOCUSABLE)).find(Boolean) ?? undefined;
  }

  /** Whether focus is on the trigger. */
  #holdsFocus() {
    const slot = this.renderRoot?.querySelector<HTMLSlotElement>('slot:not([name])');
    return (slot?.assignedElements({ flatten: true }) ?? []).some(node => node.contains(document.activeElement));
  }

  /** The slotted card content is light DOM, so ui-sdk's tree-based `contains` never sees it. */
  #focusIn(scope: 'any' | 'content') {
    const active = document.activeElement;
    if (!active) return false;
    if (scope === 'any') return this.contains(active);
    const slot = this.renderRoot?.querySelector<HTMLSlotElement>('slot[name="content"]');
    return (slot?.assignedElements({ flatten: true }) ?? []).some(node => node.contains(active));
  }

  /**
   * ui-sdk decides containment with `Node.contains`, which cannot see slotted light DOM. Without this,
   * moving focus from the trigger into the card, or pressing inside it, would count as leaving it.
   */
  #isInside(reason: string, source: Event | undefined) {
    if (reason === 'focus-out') {
      // `focusout` fires before the next element is focused, so read where focus is going from the event.
      const next = source?.type === 'focusout' ? (source as FocusEvent).relatedTarget : source?.type === 'focusin' ? source.target : document.activeElement;
      return next instanceof Node && (this.contains(next) || Boolean(this.renderRoot?.contains(next)));
    }
    if (reason === 'outside-press') return Boolean(source?.composedPath().includes(this)) || this.#pressedInside();
    if (reason === 'trigger-hover') return this.#focusIn('content');
    return false;
  }

  #quietUntil = 0;
  #lastKey = -Infinity;
  #noteKey = () => { this.#lastKey = performance.now(); };
  #focusTimer: ReturnType<typeof setTimeout> | undefined;

  /**
   * ui-sdk opens on keyboard focus only when `document.activeElement` is inside its trigger part, which
   * a slotted link never is. Do the same here: focus that a key just moved (`Tab`, `Shift+Tab`) onto the
   * trigger opens the card after the open delay, and leaving the trigger first cancels it. Focus that
   * script or ui-sdk restores, such as after a canceled open, never opens it.
   */
  #onTriggerFocusIn = (event: FocusEvent) => {
    clearTimeout(this.#focusTimer);
    const target = event.target as HTMLElement | null;
    if (this.disabled || this.open || performance.now() < this.#quietUntil || !target?.matches?.(':focus-visible') || performance.now() - this.#lastKey > 150) return;
    this.#focusTimer = setTimeout(() => {
      if (this.#holdsFocus() && !this.disabled && !this.open) this.#ui?.api?.setOpen(true, { reason: 'trigger-focus', event });
    }, this.openDelay);
  };
  #onTriggerFocusOut = () => clearTimeout(this.#focusTimer);

  #press: { inside: boolean; at: number } | undefined;
  /** A press is reported to ui-sdk after dispatch, when its path is gone, so note where it landed first. */
  #notePress = (event: Event) => { this.#press = { inside: event.composedPath().includes(this), at: performance.now() }; };
  #pressedInside = () => Boolean(this.#press?.inside) && performance.now() - this.#press!.at < 1000;

  #onOpenChange = (event: Event) => {
    const { value, reason, event: source } = (event as CustomEvent<{ value: boolean; reason: string; event?: Event }>).detail;
    // Our own property writes come back as `imperative`; they are not a person's action.
    if (reason === 'imperative') return;
    if (!value && this.#isInside(reason, source)) { event.preventDefault(); return; }
    const announced = new CustomEvent<HoverCardOpenChangeDetail>('sp-open-change', {
      detail: { open: Boolean(value), reason }, bubbles: true, composed: true, cancelable: true,
    });
    if (!this.dispatchEvent(announced)) { event.preventDefault(); return; }
    const escaped = !value && reason === 'escape-key';
    const restore = escaped && this.#focusIn('content');
    // Focus that comes back to the trigger after Escape must not reopen the card.
    if (escaped) this.#quietUntil = performance.now() + 250;
    this.open = Boolean(value);
    // Escape inside the card hands focus back to the trigger. ui-sdk usually does it, but it cannot reach
    // slotted light DOM, so check once it settles.
    if (restore) setTimeout(() => { if (!this.#holdsFocus()) this.#triggerElement?.focus(); });
  };

  #onComplete = (event: Event) => {
    const open = Boolean((event as CustomEvent<{ value: boolean }>).detail?.value);
    this.dispatchEvent(new CustomEvent<HoverCardOpenCompleteDetail>('sp-open-complete', { detail: { open }, bubbles: true, composed: true }));
  };

  override render() {
    return html`
      <ui-hover-card
        delay=${this.openDelay} close-delay=${this.closeDelay} ?disabled=${this.disabled}
        @openchange=${this.#onOpenChange} @openchangecomplete=${this.#onComplete}>
        <ui-hover-card-trigger><span class="trigger" part="trigger" @focusin=${this.#onTriggerFocusIn} @focusout=${this.#onTriggerFocusOut}><slot></slot></span></ui-hover-card-trigger>
        <ui-hover-card-content hidden part="content" side=${this.#side} align=${this.#align} side-offset=${this.offset} collision-padding="8">
          <div class="body"><slot name="content"></slot></div>
          ${this.arrow ? html`<ui-hover-card-arrow part="arrow"></ui-hover-card-arrow>` : nothing}
        </ui-hover-card-content>
      </ui-hover-card>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-hover-card': SpHoverCard;
  }
}
