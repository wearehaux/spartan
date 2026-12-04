import { LitElement, html, nothing, type PropertyValues } from 'lit';
import { popoverStyles } from './sp-popover.styles.js';
import { inBrowser } from '../shared/ui-sdk.js';

if (inBrowser) void import('@ui-sdk/web/popover');

export type PopoverSide = 'top' | 'right' | 'bottom' | 'left' | 'start' | 'end';
export type PopoverAlign = 'start' | 'center' | 'end';
/** A side, optionally followed by an alignment: `bottom`, `top-start`, `end-center`. */
export type PopoverPlacement = PopoverSide | `${PopoverSide}-${Exclude<PopoverAlign, 'center'>}` | `${PopoverSide}-center`;

/** Why a popover asked to open or close, as ui-sdk reports it. */
export type PopoverOpenChangeReason =
  | 'trigger-press'
  | 'escape-key'
  | 'outside-press'
  | 'focus-out'
  | 'close-press'
  | 'back'
  | 'shortcut'
  | 'swipe'
  | (string & {});

export interface PopoverOpenChangeDetail {
  /** The state the popover is asking to move to. */
  open: boolean;
  /** What asked for it. A script that sets `open` fires no event, so `imperative` never appears here. */
  reason: PopoverOpenChangeReason;
  /** The DOM event behind the request, when there is one. */
  event?: Event;
}

type UiPopover = HTMLElement & { open: boolean; api: { setOpen(open: boolean, options?: { reason?: string; event?: Event }): boolean } };
type OpenChange = CustomEvent<{ value: boolean; reason: string; event?: Event }>;

const SIDES = new Set(['top', 'right', 'bottom', 'left', 'start', 'end']);
const ALIGNS = new Set(['start', 'center', 'end']);
const CONTROL = 'button, a[href], [role="button"], input, select, textarea, [tabindex]';
const TABBABLE = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, [contenteditable]:not([contenteditable="false"]), [tabindex]';

/** The deepest element that holds focus, looking through open shadow roots. */
const deepActive = () => {
  let el: Element | null = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el;
};

/**
 * A click-triggered panel anchored to its trigger, for arbitrary interactive content, built on ui-sdk
 * Popover. The whole `ui-popover` tree renders in this element's shadow root so ui-sdk binds its parts;
 * the trigger and the panel content arrive through slots. ui-sdk owns placement (CSS anchor positioning
 * with flip and shift against the viewport), the top layer, focus entry, Tab handling and dismissal.
 *
 * The default slot is the trigger, usually an `sp-button` or a native `button`. The `content` slot is the
 * panel. The panel has `role="dialog"` and is named by `label`. The trigger's real control (the inner
 * button of an `sp-button`) gets `aria-haspopup="dialog"` and `aria-expanded`. Focus moves into the panel
 * on open and returns to the trigger on close.
 *
 * Open state is uncontrolled. `open` opens or closes without firing an event, like a native input. A
 * user action fires the cancelable, bubbling `sp-open-change`. Call `preventDefault()` to veto it, which is
 * how to control the popover: cancel, validate, then set `open` yourself.
 *
 * Any slotted element with a `data-popover-close` attribute closes the popover when pressed, with the
 * reason `close-press`.
 *
 * `modal` makes the rest of the page inert, locks scrolling and wraps Tab inside the panel. Without it
 * the page stays usable and focus leaving the panel closes it.
 *
 * @fires sp-open-change - A person opened or closed the popover. `detail` is `{ open, reason, event }`. Cancelable.
 * @slot - The trigger.
 * @slot content - The panel content.
 * @csspart trigger - Wrapper around the trigger slot, which is also the anchor.
 * @csspart panel - The floating panel.
 * @csspart body - The scrolling content area inside the panel.
 * @csspart arrow - The arrow, when `arrow` is set.
 */
export class SpPopover extends LitElement {
  static override styles = popoverStyles;

  static override properties = {
    open: { type: Boolean, reflect: true },
    placement: { reflect: true },
    offset: { type: Number, reflect: true },
    arrow: { type: Boolean, reflect: true },
    modal: { type: Boolean, reflect: true },
    ignoreOutsidePress: { type: Boolean, reflect: true, attribute: 'ignore-outside-press' },
    ignoreEscape: { type: Boolean, reflect: true, attribute: 'ignore-escape' },
    label: { reflect: true },
  };

  /** Whether the panel is showing. Setting it from script fires no event. */
  declare open: boolean;
  /** A side, optionally followed by `-start`, `-center` or `-end`. It flips or shifts when it does not fit. `start` and `end` sides follow text direction. */
  declare placement: PopoverPlacement;
  /** Gap between the trigger and the panel, in pixels. */
  declare offset: number;
  /** Shows an arrow that points at the trigger from the side the panel landed on. */
  declare arrow: boolean;
  /** Wraps Tab inside the panel, makes the page inert and locks scrolling. */
  declare modal: boolean;
  /** An outside press no longer closes the popover. `sp-open-change` does not fire for it. */
  declare ignoreOutsidePress: boolean;
  /** Escape no longer closes the popover. `sp-open-change` does not fire for it. */
  declare ignoreEscape: boolean;
  /** Accessible name of the panel. Required, since slotted content has no title ui-sdk can use. */
  declare label: string;

  #observer: MutationObserver | undefined;
  #restoring = false;
  #tabBackward = 0;
  #pointerDown = 0;

  constructor() {
    super();
    this.open = false;
    this.placement = 'bottom';
    this.offset = 8;
    this.arrow = false;
    this.modal = false;
    this.ignoreOutsidePress = false;
    this.ignoreEscape = false;
    this.label = '';
  }

  get #ui() { return this.renderRoot?.querySelector<UiPopover>('ui-popover') ?? null; }
  get #panel() { return this.renderRoot?.querySelector<HTMLElement>('ui-popover-content') ?? null; }
  get #box() { return this.renderRoot?.querySelector<HTMLElement>('.trigger') ?? null; }

  /** Opens the panel like setting `open`: no event fires. */
  show() { this.open = true; }
  /** Closes the panel like clearing `open`: no event fires. */
  hide() { this.open = false; }
  /** Moves focus to the trigger's control. */
  override focus(options?: FocusOptions) { this.#control()?.focus(options); }

  /** The element that really takes focus and presses: the inner button of an `sp-button`, or the slotted element. */
  #control(): HTMLElement | null {
    const el = this.querySelector<HTMLElement>(':scope > :not([slot])');
    if (!el) return null;
    const inner = el.shadowRoot?.querySelector<HTMLElement>('button, a[href], [role="button"]');
    if (inner) return inner;
    if (el.matches(CONTROL)) return el;
    return el.querySelector<HTMLElement>(CONTROL) ?? el;
  }

  /**
   * ui-sdk writes the trigger attributes on its own wrapper, which is not the control. Put the
   * disclosure semantics on the control and take them off the wrapper, where they would be invalid.
   */
  #syncTrigger = () => {
    const control = this.#control();
    const box = this.#box;
    if (box) for (const name of ['aria-expanded', 'aria-haspopup', 'aria-controls', 'type']) if (box.hasAttribute(name)) box.removeAttribute(name);
    if (!control) return;
    control.setAttribute('aria-haspopup', 'dialog');
    control.setAttribute('aria-expanded', String(this.open));
    // The panel lives in this shadow root, and a reference from the trigger's control cannot point into it,
    // so aria-controls names the slotted content, which the panel renders. It only exists while open.
    const content = this.open ? [...this.querySelectorAll<HTMLElement>(':scope > [slot="content"]')] : [];
    try { control.ariaControlsElements = content.length ? content : null; } catch { /* not supported */ }
    if (!content.length) control.removeAttribute('aria-controls');
  };

  // Shift+Tab out of the first element is how a person goes back to the trigger. ui-sdk reports it as a
  // plain `focus-out`, so note the key when it is pressed.
  #onPointerdown = (event: PointerEvent) => { this.#pointerDown = event.timeStamp; };

  #onKeydown = (event: KeyboardEvent) => { if (event.key === 'Tab' && event.shiftKey) this.#tabBackward = event.timeStamp; };

  override connectedCallback() {
    super.connectedCallback();
    this.#observer ??= new MutationObserver(this.#syncTrigger);
    document.addEventListener('keydown', this.#onKeydown, true);
    document.addEventListener('pointerdown', this.#onPointerdown, true);
  }

  override disconnectedCallback() {
    this.#observer?.disconnect();
    document.removeEventListener('keydown', this.#onKeydown, true);
    document.removeEventListener('pointerdown', this.#onPointerdown, true);
    super.disconnectedCallback();
  }

  protected override firstUpdated() {
    const box = this.#box;
    if (box) this.#observer?.observe(box, { attributes: true, attributeFilter: ['aria-expanded', 'aria-haspopup', 'aria-controls', 'type'] });
  }

  protected override updated(changed: PropertyValues<this>) {
    const ui = this.#ui;
    if (ui && ui.open !== this.open) ui.open = this.open;
    this.#syncTrigger();
    // A trigger that renders later, such as an sp-button, has its control after this element updates.
    const trigger = this.querySelector<HTMLElement & { updateComplete?: Promise<unknown> }>(':scope > :not([slot])');
    void trigger?.updateComplete?.then(this.#syncTrigger);
    if (changed.has('open') && changed.get('open') === true && !this.open) this.#restoreFocus('imperative');
  }

  #placement() {
    const [first = 'bottom', second = 'center'] = String(this.placement).split('-');
    return { side: SIDES.has(first) ? first : 'bottom', align: ALIGNS.has(second) ? second : 'center' };
  }

  /** Whether a node is in the slotted panel content, through slots and shadow roots. */
  #inContent(node: Node | null) {
    for (let at: Node | null = node; at; at = (at as Element).assignedSlot ?? at.parentNode ?? (at as ShadowRoot).host ?? null) {
      if (at instanceof Element && at.parentElement === this && at.getAttribute('slot') === 'content') return true;
    }
    return false;
  }

  /** Whether focus is in the panel or lost to the page, so the trigger should take it back. */
  #needsFocus() {
    const active = deepActive();
    return !active || active === document.body || this.#inContent(active);
  }

  #restoreFocus(reason: string) {
    if (this.#restoring) return;
    // A script that closes it only takes focus back when focus was inside; otherwise it would pull focus from the page.
    if (reason === 'imperative' && !this.#inContent(deepActive())) return;
    const backward = reason === 'focus-out' && performance.now() - this.#tabBackward < 200;
    const natural = (reason === 'focus-out' && !backward) || reason === 'window-blur';
    if (natural) return;
    this.#restoring = true;
    const settle = () => { if (this.#needsFocus() || reason === 'escape-key' || reason === 'close-press' || backward) this.focus({ preventScroll: true }); };
    requestAnimationFrame(() => { settle(); requestAnimationFrame(() => { settle(); this.#restoring = false; }); });
  }

  #onOpenChange = (event: Event) => {
    const { value, reason, event: cause } = (event as OpenChange).detail;
    // Our own writes and any controller call come back as `imperative`; they are not a person's choice.
    if (reason === 'imperative') return;
    // Pressing a focusable element outside reaches ui-sdk as `focus-out`, so an ignored outside press covers that too.
    const pressed = reason === 'focus-out' && performance.now() - this.#pointerDown < 300;
    if (!value && (((reason === 'outside-press' || pressed) && this.ignoreOutsidePress) || (reason === 'escape-key' && this.ignoreEscape))) { event.preventDefault(); return; }
    const announced = new CustomEvent<PopoverOpenChangeDetail>('sp-open-change', { detail: { open: value, reason, event: cause }, bubbles: true, composed: true, cancelable: true });
    if (!this.dispatchEvent(announced)) { event.preventDefault(); return; }
    this.open = value;
    if (!value) this.#restoreFocus(reason);
  };

  /** Tab stops in the slotted content, in order, looking through shadow roots and their slots. */
  #tabStops(): HTMLElement[] {
    const stops: HTMLElement[] = [];
    const walk = (el: Element) => {
      if (!(el instanceof HTMLElement) || el.hidden || el.hasAttribute('inert')) return;
      if (!el.shadowRoot?.delegatesFocus && el.matches(TABBABLE) && el.tabIndex >= 0 && !el.matches(':disabled') && el.checkVisibility({ visibilityProperty: true })) stops.push(el);
      if (el.shadowRoot) for (const child of el.shadowRoot.children) walk(child);
      else if (el instanceof HTMLSlotElement) for (const child of el.assignedElements({ flatten: true })) walk(child);
      else for (const child of el.children) walk(child);
    };
    for (const root of this.querySelectorAll(':scope > [slot="content"]')) walk(root);
    return stops;
  }

  // ui-sdk only handles Tab for keys whose target sits inside its content element in the DOM, and a
  // slotted element does not, so a modal popover wraps Tab here instead.
  #onContentKeydown = (event: KeyboardEvent) => {
    if (!this.modal || event.key !== 'Tab' || event.defaultPrevented) return;
    const stops = this.#tabStops();
    const active = deepActive();
    const first = stops[0];
    const last = stops.at(-1);
    const target = !first || !last ? this.#panel : event.shiftKey && (active === first || !stops.includes(active as HTMLElement) && !first.contains(active)) ? last : !event.shiftKey && (active === last || !stops.includes(active as HTMLElement) && !last.contains(active)) ? first : null;
    if (!target) return;
    event.preventDefault();
    target.focus({ preventScroll: true });
  };

  #onContentClick = (event: Event) => {
    const closer = event.composedPath().find(node => node instanceof Element && node !== this && node.hasAttribute('data-popover-close'));
    if (!closer) return;
    this.#ui?.api.setOpen(false, { reason: 'close-press', event });
  };

  override render() {
    const { side, align } = this.#placement();
    return html`
      <ui-popover class="root" modal=${this.modal ? 'true' : 'false'} @openchange=${this.#onOpenChange}>
        <ui-popover-trigger><span class="trigger" part="trigger"><slot @slotchange=${this.#syncTrigger}></slot></span></ui-popover-trigger>
        <ui-popover-content class="panel" part="panel" side=${side} align=${align} side-offset=${this.offset} final-focus="none">
          ${this.arrow ? html`<ui-popover-arrow class="arrow" part="arrow"></ui-popover-arrow>` : nothing}
          ${this.label ? html`<ui-popover-title as-child><span class="label">${this.label}</span></ui-popover-title>` : nothing}
          <div class="body" part="body" @click=${this.#onContentClick} @keydown=${this.#onContentKeydown}><slot name="content"></slot></div>
        </ui-popover-content>
      </ui-popover>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-popover': SpPopover;
  }
}
