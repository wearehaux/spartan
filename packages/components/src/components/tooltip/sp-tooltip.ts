import { LitElement, html, nothing, type PropertyValues } from 'lit';
import { tooltipStyles } from './sp-tooltip.styles.js';
import { inBrowser } from '../shared/ui-sdk.js';

// The entry registers the elements and exports the controller factory, so load it once and keep the promise.
const loaded = inBrowser ? import('@ui-sdk/web/tooltip') : undefined;

type Side = 'top' | 'bottom' | 'left' | 'right' | 'start' | 'end';
type Align = 'start' | 'end';
/**
 * Where the tooltip opens relative to the trigger: a side (`top`, `bottom`, `left`, `right`, or the
 * reading-direction sides `start` and `end`), optionally followed by `-start` or `-end` to line up with that
 * edge of the trigger instead of its middle, for example `bottom-start`. It always flips to the opposite side
 * when there is no room, and shifts along the trigger to stay inside the window.
 */
export type TooltipPlacement = Side | `${Side}-${Align}`;

export interface TooltipOpenChangeDetail {
  /** The state the tooltip is about to take. */
  open: boolean;
  /** What asked for the change: `trigger-hover`, `trigger-focus`, `trigger-press`, `escape-key`, `outside-press`, `focus-out` and others from ui-sdk. */
  reason: string;
}

type Controller = {
  setOpen(open: boolean, options?: { reason?: string; event?: Event }): boolean;
  isOpen(): boolean;
};
type UiTooltip = HTMLElement & { open: boolean; controller: Controller | null };

const SIDES = new Set<string>(['top', 'bottom', 'left', 'right', 'start', 'end']);
const ALIGNS = new Set<string>(['start', 'end']);
/** The arrow sticks out of the tooltip by half its size (`--_arrow-size` is 8px), so the gap grows by that much. */
const ARROW_PROTRUSION = 4;
const EDGE_GAP = 8;

let counter = 0;

/** Splits a placement into ui-sdk's `side` and `align`. An unknown value falls back to `top`. */
export function parsePlacement(placement: string): { side: Side; align: 'center' | Align } {
  const [side, align] = placement.trim().toLowerCase().split('-');
  return { side: (SIDES.has(side) ? side : 'top') as Side, align: align && ALIGNS.has(align) ? (align as Align) : 'center' };
}

/** The text a screen reader should hear for some slotted content, following open shadow roots and slots. */
function flatText(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
  if (!(node instanceof Element) || node.getAttribute('aria-hidden') === 'true' || node.hasAttribute('hidden')) return '';
  if (node instanceof HTMLSlotElement) {
    const assigned = node.assignedNodes({ flatten: true });
    return (assigned.length ? assigned : [...node.childNodes]).map(flatText).join('');
  }
  const own = node.shadowRoot ? [...node.shadowRoot.childNodes] : [...node.childNodes];
  return own.map(flatText).join('');
}

const FOCUSABLE = 'button, a[href], input, select, textarea, summary, [tabindex]:not([tabindex="-1"])';

/**
 * A short, non-interactive label for its trigger, shown on hover and keyboard focus, built on ui-sdk
 * Tooltip. The whole `ui-tooltip` tree renders in this element's shadow root, so ui-sdk binds the parts and
 * owns hover and focus opening, the open delay and the grouping of neighboring tooltips (a second tooltip
 * opens at once while another is open), Escape, the pointer moving onto the tooltip without closing it,
 * positioning with flip and shift, and the arrow. The default slot is the trigger; it can be any control
 * (`sp-button`, `sp-icon-button`, a native button or a link). The text is the `content` property, or rich
 * inline content in the `content` slot.
 *
 * The trigger gets `aria-describedby` pointing at a visually hidden copy of the text, kept in this element's
 * light DOM, because an id reference cannot cross into a shadow root. When the trigger is a component with its
 * own shadow root, such as `sp-button`, the inner button is described as well. A tooltip describes; it does not
 * name. An icon-only trigger still needs its own accessible name (`label` on `sp-icon-button`, or `aria-label`).
 *
 * A tooltip never takes focus, and a touch-only press on the trigger just presses it without showing the
 * tooltip, so nothing essential belongs in one. For anything interactive use a popover or hover card. Pressing
 * the trigger closes the tooltip. A disabled native button gets no pointer or focus events in some browsers, so
 * to explain why an action is unavailable use `aria-disabled="true"` on the control instead of `disabled`.
 *
 * `open` is read and written like a native property: setting it from script fires nothing. When a person
 * (hover, focus, Escape, an outside press) wants to open or close the tooltip, `sp-open-change` fires first
 * and is cancelable. Call `preventDefault()` to keep the current state, which is how to control it.
 *
 * @fires sp-open-change - A person is opening or closing the tooltip. `detail` is `{ open, reason }`. Cancelable.
 * @slot - The trigger.
 * @slot content - Rich inline text for the tooltip. Overrides the `content` property when present.
 * @csspart trigger - The box around the trigger that the tooltip anchors to.
 * @csspart content - The tooltip surface.
 * @csspart text - The tooltip text.
 * @csspart arrow - The arrow, when `arrow` is set.
 */
export class SpTooltip extends LitElement {
  static override styles = tooltipStyles;

  static override properties = {
    content: { reflect: true },
    placement: { reflect: true },
    openDelay: { type: Number, attribute: 'open-delay', reflect: true },
    closeDelay: { type: Number, attribute: 'close-delay', reflect: true },
    disabled: { type: Boolean, reflect: true },
    offset: { type: Number, reflect: true },
    arrow: { type: Boolean, reflect: true },
    open: { type: Boolean, reflect: true },
  };

  /** The tooltip text. Use the `content` slot for markup such as a keyboard shortcut. */
  declare content: string;
  /** Where the tooltip opens. It flips to the opposite side when there is no room. */
  declare placement: TooltipPlacement;
  /** Milliseconds the pointer rests on the trigger before the tooltip opens. Keyboard focus opens it at once. */
  declare openDelay: number;
  /** Milliseconds the tooltip stays once the pointer leaves the trigger and the tooltip. */
  declare closeDelay: number;
  /** Stops the tooltip from opening and removes the description from the trigger. The trigger keeps working. */
  declare disabled: boolean;
  /** Gap between the trigger and the tooltip, in pixels. */
  declare offset: number;
  /** Shows an arrow pointing at the trigger. */
  declare arrow: boolean;
  /** Whether the tooltip is showing. Setting it from script fires no event. */
  declare open: boolean;

  readonly #id = `sp-tooltip-${++counter}`;
  #mirror: HTMLElement | undefined;
  #described = new Set<Element>();
  #observer: MutationObserver | undefined;
  #controller: Controller | undefined;
  /** True while the tooltip was opened by keyboard focus, so only focus leaving closes it. */
  #byFocus = false;
  #description = '';

  constructor() {
    super();
    this.content = '';
    this.placement = 'top';
    this.openDelay = 600;
    this.closeDelay = 0;
    this.disabled = false;
    this.offset = 4;
    this.arrow = false;
    this.open = false;
  }

  get #ui() { return this.renderRoot?.querySelector<UiTooltip>('ui-tooltip') ?? null; }
  get #triggerSlot() { return this.renderRoot?.querySelector<HTMLSlotElement>('slot:not([name])') ?? null; }
  get #contentSlot() { return this.renderRoot?.querySelector<HTMLSlotElement>('slot[name="content"]') ?? null; }

  /** The elements in the trigger slot, which receive the description. */
  get #triggers(): Element[] { return (this.#triggerSlot?.assignedElements({ flatten: true }) ?? []).filter(el => el !== this.#mirror); }

  override connectedCallback() {
    super.connectedCallback();
    this.addEventListener('focusin', this.#onFocusIn);
    this.addEventListener('focusout', this.#onFocusOut);
    void loaded?.then(({ createTooltipController }) => {
      this.#controller ??= createTooltipController() as Controller;
      this.requestUpdate();
    });
    this.#observer ??= new MutationObserver(records => {
      // The hidden copy is ours; its own writes must not trigger another rebuild.
      const ours = (r: MutationRecord) => r.target === this.#mirror || r.target.parentNode === this.#mirror
        || (r.type === 'childList' && [...r.addedNodes, ...r.removedNodes].every(n => n === this.#mirror));
      if (records.every(ours)) return;
      this.#syncDescription();
    });
    this.#observer.observe(this, { childList: true, subtree: true, characterData: true });
  }

  override disconnectedCallback() {
    this.removeEventListener('focusin', this.#onFocusIn);
    this.removeEventListener('focusout', this.#onFocusOut);
    this.#observer?.disconnect();
    this.#unlink();
    super.disconnectedCallback();
  }

  /** Rebuilds the description text, then moves it to the mirror and the trigger. */
  #syncDescription() {
    const slotted = this.#contentSlot?.assignedNodes({ flatten: true }) ?? [];
    const fromSlot = slotted.map(flatText).join('').replace(/\s+/g, ' ').trim();
    this.#description = fromSlot || this.content.trim();
    void this.#link();
  }

  /** The visually hidden copy of the text. It lives in the light DOM so an id reference from the trigger resolves. */
  #ensureMirror() {
    if (!this.#mirror) {
      const mirror = document.createElement('span');
      mirror.id = this.#id;
      mirror.hidden = true;
      mirror.setAttribute('data-sp-tooltip-description', '');
      this.#mirror = mirror;
    }
    if (this.#mirror.parentNode !== this) this.append(this.#mirror);
    return this.#mirror;
  }

  #unlink() {
    const id = this.#id;
    for (const el of this.#described) {
      el.setAttribute('aria-describedby', (el.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(t => t && t !== id).join(' '));
      if (!el.getAttribute('aria-describedby')) el.removeAttribute('aria-describedby');
      for (const inner of this.#innerControls(el)) {
        const els = (inner as Element & { ariaDescribedByElements?: Element[] | null }).ariaDescribedByElements;
        if (els && this.#mirror && els.includes(this.#mirror)) (inner as Element & { ariaDescribedByElements: Element[] | null }).ariaDescribedByElements = els.filter(e => e !== this.#mirror);
      }
    }
    this.#described.clear();
    this.#mirror?.remove();
  }

  /** Focusable controls inside a trigger component's own shadow root, such as the button inside `sp-button`. */
  #innerControls(el: Element): Element[] { return el.shadowRoot ? [...el.shadowRoot.querySelectorAll(FOCUSABLE)] : []; }

  async #link() {
    const text = this.#description;
    if (this.disabled || !text) { this.#unlink(); return; }
    const mirror = this.#ensureMirror();
    if (mirror.textContent !== text) mirror.textContent = text;
    const triggers = this.#triggers;
    for (const el of [...this.#described]) if (!triggers.includes(el)) { this.#described.delete(el); }
    for (const el of triggers) {
      const tokens = (el.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
      if (!tokens.includes(this.#id)) el.setAttribute('aria-describedby', [...tokens, this.#id].join(' '));
      this.#described.add(el);
    }
    // A component with its own shadow root has its focusable control inside it. Wait for its first render.
    for (const el of triggers) {
      if (!el.shadowRoot && el.localName.includes('-')) await (el as Element & { updateComplete?: Promise<unknown> }).updateComplete?.catch?.(() => {});
      for (const inner of this.#innerControls(el) as (Element & { ariaDescribedByElements?: Element[] | null })[]) {
        if (!('ariaDescribedByElements' in inner)) continue;
        const current = inner.ariaDescribedByElements ?? [];
        if (!current.includes(mirror)) inner.ariaDescribedByElements = [...current, mirror];
      }
    }
  }

  protected override updated(changed: PropertyValues<this>) {
    if (changed.has('content') || changed.has('disabled') || !this.#description) this.#syncDescription();
    // The controller keeps the tooltip awake, so it can be opened by focus, and lets this element open it.
    void customElements.whenDefined('ui-tooltip').then(() => {
      const ui = this.#ui;
      if (!ui || !this.#controller) return;
      if (ui.controller !== this.#controller) ui.controller = this.#controller;
      if (this.#controller.isOpen() !== this.open) this.#controller.setOpen(this.open, { reason: 'imperative' });
    });
  }

  /** Keyboard focus opens the tooltip at once. ui-sdk checks that the trigger contains the focused element, and a
   * slotted trigger is not a DOM descendant of its wrapper, so this element opens it instead. */
  #onFocusIn = (event: FocusEvent) => {
    if (this.disabled || !this.#controller) return;
    const target = event.composedPath()[0];
    if (!(target instanceof Element) || !target.matches(':focus-visible')) return;
    if (this.#controller.setOpen(true, { reason: 'trigger-focus', event })) this.#byFocus = true;
  };

  #onFocusOut = (event: FocusEvent) => {
    if (!this.#byFocus) return;
    const next = event.relatedTarget;
    if (next instanceof Node && this.contains(next)) return;
    this.#byFocus = false;
    this.#controller?.setOpen(false, { reason: 'focus-out', event });
  };

  #onOpenChange = (event: Event) => {
    const { value, reason } = (event as CustomEvent<{ value: boolean; reason: string }>).detail;
    // Property writes and another tooltip taking over come back as `imperative`: they are not a person's
    // request, so nothing is announced, but `open` must still follow the real state.
    if (reason === 'imperative') { this.open = value; return; }
    const announced = new CustomEvent<TooltipOpenChangeDetail>('sp-open-change', { detail: { open: value, reason }, bubbles: true, composed: true, cancelable: true });
    if (!this.dispatchEvent(announced)) { event.preventDefault(); return; }
    this.open = value;
  };

  protected override render() {
    const { side, align } = parsePlacement(this.placement);
    return html`
      <ui-tooltip class="root" type="description" delay=${this.openDelay} close-delay=${this.closeDelay} ?disabled=${this.disabled} @openchange=${this.#onOpenChange}>
        <ui-tooltip-trigger><span class="anchor" part="trigger"><slot @slotchange=${() => this.#syncDescription()}></slot></span></ui-tooltip-trigger>
        <ui-tooltip-content part="content" side=${side} align=${align} side-offset=${this.offset + (this.arrow ? ARROW_PROTRUSION : 0)} collision-padding=${EDGE_GAP}>
          ${this.arrow ? html`<ui-tooltip-arrow part="arrow"></ui-tooltip-arrow>` : nothing}
          <span class="text" part="text"><slot name="content" @slotchange=${() => this.#syncDescription()}>${this.content}</slot></span>
        </ui-tooltip-content>
      </ui-tooltip>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-tooltip': SpTooltip;
  }
}
