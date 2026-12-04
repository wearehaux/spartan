import { LitElement, html, nothing, type PropertyValues } from 'lit';
import { drawerStyles } from './sp-drawer.styles.js';
import { inBrowser } from '../shared/ui-sdk.js';

if (inBrowser) void import('@ui-sdk/web/drawer');

export type DrawerSide = 'start' | 'end' | 'top' | 'bottom';
export type DrawerSize = 'small' | 'medium' | 'large';

/** Why the drawer wants to open or close. The ui-sdk reasons, plus `trigger-press` for the slotted trigger. */
export type DrawerOpenChangeReason =
  | 'trigger-press'
  | 'close-press'
  | 'outside-press'
  | 'escape-key'
  | 'swipe'
  | 'back'
  | 'shortcut'
  | 'parent-close'
  | 'action';

export interface DrawerOpenChangeDetail {
  /** The requested state. `true` opens the drawer, `false` closes it. */
  open: boolean;
  /** What asked for the change. */
  reason: DrawerOpenChangeReason | (string & {});
  /** `keyboard`, `mouse`, `touch`, `pen` or `virtual`, when ui-sdk reports it. */
  source?: string;
}

export interface DrawerDismissAttemptDetail {
  /** The dismissal that was refused: `escape-key`, `outside-press`, `swipe` or `back`. */
  reason: string;
}

type UiDrawer = HTMLElement & { open: boolean; api?: { close(): void; open(): void } };
type OpenChangeEvent = CustomEvent<{ value?: boolean; reason: string; source?: string }>;

const CLOSE_ICON = html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>`;

/**
 * An edge-anchored panel built on ui-sdk Drawer. The whole `ui-drawer` tree renders in this element's
 * shadow root, so ui-sdk binds the parts and owns the top layer, the `dialog` role, the title and
 * description wiring, the focus trap, the inert page and scroll lock, Escape, backdrop press, and
 * swipe to dismiss. Triggers and rich content come from slots.
 *
 * Modal by default. `non-modal` leaves the page usable beside the drawer. `start` and `end` follow the
 * writing direction, so `end` opens from the right in `ltr` and the left in `rtl`. `bottom` is a sheet
 * you can drag down to dismiss.
 *
 * Open state is uncontrolled and mirrored in `open`. A person's request (trigger, close button, Escape,
 * backdrop press, swipe) fires the cancelable, bubbling `sp-open-change` before anything moves: call
 * `preventDefault()` to keep the state, which is how to control the drawer. Setting `open` from script
 * fires nothing, like setting a native input's `value`. `persistent` refuses Escape, outside presses and
 * swipes and reports each refusal in `sp-dismiss-attempt`; the close button, a `data-sp-drawer-close`
 * element and the trigger still close it.
 *
 * Mark any slotted element `data-sp-drawer-close` (a Cancel button in the footer, say) and activating
 * it closes the drawer with reason `close-press`. Elements in the `close` slot do the same.
 *
 * @fires sp-open-change - A person asked to open or close. `detail` is `{ open, reason, source }`. Cancelable.
 * @fires sp-dismiss-attempt - A dismissal was refused because `persistent` is set. `detail` is `{ reason }`.
 * @slot trigger - The element that opens the drawer, usually a button. It gets `aria-haspopup` and `aria-expanded`.
 * @slot title - The drawer heading. Names the dialog.
 * @slot description - Supporting text. Describes the dialog.
 * @slot body - The scrolling content. Unslotted children are body content too.
 * @slot footer - Actions, aligned to the end.
 * @slot close - Replaces the default close button. Activating it closes the drawer.
 * @csspart base - The ui-drawer root.
 * @csspart backdrop - The dim behind a modal drawer.
 * @csspart viewport - The full-screen layer that positions the panel.
 * @csspart panel - The sheet.
 * @csspart grip - The drag affordance on top and bottom sheets.
 * @csspart header - Title, description and close button.
 * @csspart title - The heading.
 * @csspart description - The supporting text.
 * @csspart close - The default close button.
 * @csspart body - The scrolling area.
 * @csspart footer - The action row.
 */
export class SpDrawer extends LitElement {
  static override styles = drawerStyles;

  static override properties = {
    open: { type: Boolean, reflect: true },
    side: { reflect: true },
    size: { reflect: true },
    nonModal: { type: Boolean, attribute: 'non-modal', reflect: true },
    persistent: { type: Boolean, reflect: true },
    label: { reflect: true },
    closeLabel: { attribute: 'close-label' },
    _hasTitle: { state: true },
    _hasDescription: { state: true },
    _hasFooter: { state: true },
    _hasClose: { state: true },
  };

  /** Whether the drawer is open. Setting it from script fires no event. */
  declare open: boolean;
  /** The edge it comes from. `start` and `end` follow the writing direction. */
  declare side: DrawerSide;
  /** Width of a side drawer, or the height cap of a top or bottom sheet: `small`, `medium` or `large`. */
  declare size: DrawerSize;
  /** Leaves the page usable and focus free to leave. Modal drawers dim the page, make it inert and lock scrolling. */
  declare nonModal: boolean;
  /** Refuses Escape, outside presses and swipes. The close button, close elements and trigger still close it. */
  declare persistent: boolean;
  /** Accessible name when no `title` slot is provided. */
  declare label: string;
  /** Accessible name of the default close button. */
  declare closeLabel: string;
  declare _hasTitle: boolean;
  declare _hasDescription: boolean;
  declare _hasFooter: boolean;
  declare _hasClose: boolean;

  #observer: MutationObserver | undefined;
  #returnTo: HTMLElement | null = null;

  constructor() {
    super();
    this.open = false;
    this.side = 'end';
    this.size = 'small';
    this.nonModal = false;
    this.persistent = false;
    this.label = '';
    this.closeLabel = 'Close';
    this._hasTitle = false;
    this._hasDescription = false;
    this._hasFooter = false;
    this._hasClose = false;
  }

  get #ui() { return this.renderRoot?.querySelector<UiDrawer>('ui-drawer') ?? null; }
  get #triggers() { return [...this.children].filter(c => c.getAttribute('slot') === 'trigger') as HTMLElement[]; }

  /** Opens the drawer like setting `open`: no event fires. */
  show() { this.open = true; }
  /** Closes the drawer like setting `open`: no event fires. */
  hide() { this.open = false; }

  override connectedCallback() {
    super.connectedCallback();
    this.addEventListener('click', this.#onClick);
    this.addEventListener('keydown', this.#onKeydown);
    this.#readSlots();
    this.#observer ??= new MutationObserver(() => { this.#readSlots(); this.#syncTrigger(); });
    this.#observer.observe(this, { childList: true, attributes: true, attributeFilter: ['slot'] });
  }

  override disconnectedCallback() {
    this.removeEventListener('click', this.#onClick);
    this.removeEventListener('keydown', this.#onKeydown);
    this.#observer?.disconnect();
    super.disconnectedCallback();
  }

  #readSlots() {
    const has = (name: string) => [...this.children].some(c => c.getAttribute('slot') === name);
    this._hasTitle = has('title');
    this._hasDescription = has('description');
    this._hasFooter = has('footer');
    this._hasClose = has('close');
  }

  /**
   * ui-sdk has no trigger part for a slotted button, so the trigger state is written here: on the native
   * button inside an `sp-button`, or on the slotted element itself.
   */
  #syncTrigger() {
    for (const trigger of this.#triggers) {
      const apply = () => {
        const el = trigger.shadowRoot?.querySelector('button') ?? trigger;
        el.setAttribute('aria-haspopup', 'dialog');
        el.setAttribute('aria-expanded', String(this.open));
      };
      const pending = (trigger as HTMLElement & { updateComplete?: Promise<unknown> }).updateComplete;
      apply();
      if (pending) void pending.then(apply);
    }
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('open') && changed.get('open') === false && this.open) {
      // Remember what held focus so a close can hand it back when ui-sdk cannot find the trigger.
      const active = document.activeElement;
      this.#returnTo = active instanceof HTMLElement && active !== document.body ? active : this.#triggers[0] ?? null;
    }
  }

  protected override updated() {
    this.#syncTrigger();
    const ui = this.#ui;
    if (!ui) return;
    // Writing the property before ui-sdk upgrades the element would shadow its accessor.
    if (!customElements.get('ui-drawer')) {
      void customElements.whenDefined('ui-drawer').then(() => this.requestUpdate());
      return;
    }
    if (ui.open !== this.open) ui.open = this.open;
  }

  /** Finds what a click asked for by walking its path, stopping at a nested drawer. */
  #onClick = (event: Event) => {
    if (event.defaultPrevented) return;
    for (const node of event.composedPath()) {
      if (node === this) break;
      if (!(node instanceof HTMLElement)) continue;
      // Everything past a nested drawer belongs to it, and it handles its own clicks.
      if (node.localName === 'sp-drawer') break;
      const slot = node.parentElement === this ? node.getAttribute('slot') : null;
      if (slot === 'trigger') {
        if (node.hasAttribute('disabled') || node.getAttribute('aria-disabled') === 'true') return;
        this.#request(!this.open, 'trigger-press', event);
        return;
      }
      const closes = slot === 'close' || node.hasAttribute('data-sp-drawer-close') || (node.classList.contains('close') && node.getRootNode() === this.renderRoot);
      if (closes && this.open) {
        if (node.hasAttribute('disabled') || node.getAttribute('aria-disabled') === 'true') return;
        this.#request(false, 'close-press', event);
        return;
      }
    }
  };

  /**
   * ui-sdk hands a key press to the drawer only when the target sits inside `ui-drawer-content` by DOM
   * ancestry (`target.closest`). Slotted content lives in this element's light DOM, so Tab (the focus
   * wrap) and Escape pressed there would be ignored. Forward them to the content, which sees itself as
   * the target and reads the real focused element, and mirror its verdict on the original event. A
   * non-modal drawer also tests focus by containment, so its Escape is handled here instead.
   */
  #onKeydown = (event: KeyboardEvent) => {
    if (!this.open || event.defaultPrevented || (event.key !== 'Tab' && event.key !== 'Escape')) return;
    const origin = event.composedPath()[0];
    // Keys from the shadow tree (the close button) already reach the content, and nested drawers forward their own.
    if (!(origin instanceof Node) || origin.getRootNode() === this.renderRoot) return;
    // Only a drawer between the origin and this one counts. A drawer around this one is on the path too, and is
    // not the one that owns the key.
    const path = event.composedPath();
    if (path.slice(0, path.indexOf(this)).some(n => n instanceof HTMLElement && n.localName === 'sp-drawer')) return;
    // Tab leaves a non-modal drawer. From its last stop ui-sdk would send focus to whatever follows the trigger in
    // light DOM order, which is the slotted body, so the browser's own order is left alone.
    if (event.key === 'Tab' && this.nonModal) return;
    // A non-modal dialog closes on Escape only while focus is inside it, tested by DOM containment, which
    // slotted content never passes. Apply the same rule here, with the same `persistent` refusal.
    if (event.key === 'Escape' && this.nonModal) {
      event.preventDefault();
      if (this.persistent) this.dispatchEvent(new CustomEvent<DrawerDismissAttemptDetail>('sp-dismiss-attempt', { detail: { reason: 'escape-key' }, bubbles: true, composed: true }));
      else this.#request(false, 'escape-key', event);
      return;
    }
    const content = this.renderRoot.querySelector<HTMLElement>('ui-drawer-content');
    if (!content) return;
    const forwarded = new KeyboardEvent('keydown', {
      key: event.key, code: event.code, shiftKey: event.shiftKey, ctrlKey: event.ctrlKey, altKey: event.altKey, metaKey: event.metaKey,
      bubbles: false, composed: false, cancelable: true,
    });
    content.dispatchEvent(forwarded);
    if (forwarded.defaultPrevented) event.preventDefault();
  };

  /** Fires the cancelable `sp-open-change`, then applies the change unless it was vetoed. */
  #request(open: boolean, reason: string, source?: Event): boolean {
    if (open === this.open) return true;
    const announced = new CustomEvent<DrawerOpenChangeDetail>('sp-open-change', {
      detail: { open, reason, source: sourceOf(source) },
      bubbles: true,
      composed: true,
      cancelable: true,
    });
    if (!this.dispatchEvent(announced)) return false;
    this.open = open;
    return true;
  }

  #onOpenChange = (event: Event) => {
    // The ui-sdk event does not bubble; this stops it from also reaching an outer ui-sdk listener.
    event.stopPropagation();
    const { value, reason, source } = (event as OpenChangeEvent).detail;
    // Our own property writes and api calls come back as `imperative`. They are not a person's choice.
    if (reason === 'imperative' || typeof value !== 'boolean') return;
    if (value === this.open) return;
    const announced = new CustomEvent<DrawerOpenChangeDetail>('sp-open-change', {
      detail: { open: value, reason, source },
      bubbles: true,
      composed: true,
      cancelable: true,
    });
    if (!this.dispatchEvent(announced)) { event.preventDefault(); return; }
    this.open = value;
  };

  #onDismissAttempt = (event: Event) => {
    event.stopPropagation();
    const reason = (event as CustomEvent<{ reason?: string }>).detail?.reason ?? '';
    this.dispatchEvent(new CustomEvent<DrawerDismissAttemptDetail>('sp-dismiss-attempt', { detail: { reason }, bubbles: true, composed: true }));
  };

  #onComplete = () => {
    if (this.open) return;
    // ui-sdk returns focus to its own trigger part; with a slotted trigger it falls back to the element
    // that was focused before. Cover the case where focus was dropped on the document.
    const active = document.activeElement;
    const lost = !active || active === document.body;
    if (lost && !this.nonModal) {
      const target = this.#returnTo?.isConnected ? this.#returnTo : this.#triggers[0];
      target?.focus({ preventScroll: true });
    }
    this.#returnTo = null;
  };

  override render() {
    const modal = this.nonModal ? 'false' : nothing;
    return html`
      <slot name="trigger" @slotchange=${() => this.#syncTrigger()}></slot>
      <ui-drawer part="base" side=${this.side} modal=${modal} dismissible=${this.persistent ? 'false' : nothing}
        default-open=${this.open ? '' : nothing}
        @openchange=${this.#onOpenChange} @dismissattempt=${this.#onDismissAttempt} @openchangecomplete=${this.#onComplete}>
        <ui-drawer-backdrop part="backdrop" hidden></ui-drawer-backdrop>
        <ui-drawer-viewport part="viewport">
          <ui-drawer-content class="sheet" part="panel" hidden aria-label=${this._hasTitle ? nothing : this.label || nothing}>
            <div class="grip" part="grip" aria-hidden="true"></div>
            <div class="header" part="header">
              <div class="heading">
                <ui-drawer-title part="title" ?hidden=${!this._hasTitle}><slot name="title"></slot></ui-drawer-title>
                ${this._hasDescription ? html`<ui-drawer-description part="description"><slot name="description"></slot></ui-drawer-description>` : nothing}
              </div>
              ${this._hasClose
                ? html`<slot name="close"></slot>`
                : html`<button class="close" part="close" type="button" aria-label=${this.closeLabel.trim() || 'Close'}>${CLOSE_ICON}</button>`}
            </div>
            <div class="body" part="body"><slot name="body"><slot></slot></slot></div>
            <div class="footer" part="footer" ?hidden=${!this._hasFooter}><slot name="footer"></slot></div>
          </ui-drawer-content>
        </ui-drawer-viewport>
      </ui-drawer>
    `;
  }
}

function sourceOf(event: Event | undefined): string | undefined {
  if (!event) return undefined;
  const pointer = event as PointerEvent;
  if (typeof pointer.pointerType === 'string' && pointer.pointerType) return pointer.pointerType === 'mouse' ? 'mouse' : pointer.pointerType;
  return pointer.detail === 0 ? 'keyboard' : 'mouse';
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-drawer': SpDrawer;
  }
}
