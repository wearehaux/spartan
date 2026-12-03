import { LitElement, html, nothing, svg, type PropertyValues } from 'lit';
import { html as staticHtml, unsafeStatic } from 'lit/static-html.js';
import { dialogStyles } from './sp-dialog.styles.js';
import { inBrowser } from '../shared/ui-sdk.js';
import '../icon-button/define.js';

if (inBrowser) {
  void import('@ui-sdk/web/dialog');
  void import('@ui-sdk/web/alert-dialog');
}

export type DialogSize = 'sm' | 'md' | 'lg' | 'fullscreen';
/** What the dialog becomes at narrow widths: a full-width sheet at the bottom, or the whole screen. */
export type DialogNarrow = 'bottom' | 'fullscreen';
/** Why the dialog opens or closes. `action` is a footer control marked `data-dialog-close`. */
export type DialogOpenReason = 'escape' | 'backdrop' | 'close-button' | 'trigger' | 'action' | 'parent' | 'programmatic';

export type DialogOpenChangeDetail = {
  /** Whether the dialog is about to open (true) or close (false). */
  open: boolean;
  reason: DialogOpenReason;
  /** The value of the control that closed it (`data-dialog-close="value"`), or an empty string. */
  returnValue: string;
};
export type DialogOpenCompleteDetail = { open: boolean };
export type DialogDismissAttemptDetail = { reason: 'escape' | 'backdrop' };

type UiDialogApi = {
  isOpen(): boolean;
  setOpen(open: boolean, options?: { reason?: string; event?: Event }): boolean;
  close(options?: { reason?: string; event?: Event; returnValue?: string }): boolean;
};
type UiRoot = HTMLElement & { api?: UiDialogApi };

const closeGlyph = svg`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"></path></svg>`;

/** Narrow widths. The component mirrors it to the `data-narrow` attribute. */
const NARROW = '(width <= 40em)';

const REASONS: Record<string, DialogOpenReason> = {
  'escape-key': 'escape',
  back: 'escape',
  'outside-press': 'backdrop',
  swipe: 'backdrop',
  'trigger-press': 'trigger',
  shortcut: 'trigger',
  'parent-close': 'parent',
  action: 'action',
  imperative: 'programmatic',
};

/** The element that has focus, looking through open shadow roots. */
const deepActive = (): HTMLElement | null => {
  let el: Element | null = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el instanceof HTMLElement && el !== document.body ? el : null;
};

const FOCUSABLE = 'a[href],button,input:not([type="hidden"]),select,textarea,summary,[contenteditable]:not([contenteditable="false"]),[tabindex]';

/** Tab stops of a subtree in document order, through shadow roots and slots (slotted nodes in slot order). */
const tabStops = (root: Element): HTMLElement[] => {
  const out: HTMLElement[] = [];
  const walk = (el: Element) => {
    if (el.hasAttribute('inert') || (el as HTMLElement).hidden) return;
    if (el instanceof HTMLSlotElement) {
      const assigned = el.assignedElements();
      for (const child of assigned.length ? assigned : [...el.children]) walk(child);
      return;
    }
    const html = el as HTMLElement;
    if (el.matches(FOCUSABLE) && html.tabIndex >= 0 && !(html as HTMLInputElement).disabled && html.checkVisibility?.() !== false) out.push(html);
    for (const child of el.shadowRoot ? el.shadowRoot.children : el.children) walk(child);
  };
  for (const child of root.children) walk(child);
  return out;
};

/**
 * A modal dialog over the page, built on ui-sdk Dialog (and Alert Dialog when `alert` is set).
 *
 * The whole ui-sdk tree renders inside this element's shadow root, because ui-sdk parts bind to their
 * owner through DOM ancestry, which cannot cross shadow roots. ui-sdk puts the content in the browser's
 * top layer, makes the rest of the page inert, locks page scroll while modal, wraps Tab inside the
 * dialog and closes on Escape and on a press of the backdrop. A modal dialog is named by its title slot
 * (`aria-labelledby`) and described by its description slot (`aria-describedby`) while one is present.
 *
 * Triggers, the title, the description, the body, the footer actions and a custom close glyph all come
 * from slots. A trigger is any button in the `trigger` slot: pressing it opens the dialog and focus
 * returns to it on close. A control in any slot that has a `data-dialog-close` attribute closes the
 * dialog, and its value (`data-dialog-close="confirm"`) is the `returnValue`.
 *
 * At narrow widths (40em and below, mirrored to the `data-narrow` attribute) the dialog becomes a full-width sheet fixed to the bottom of the screen (or the whole
 * screen with `narrow="fullscreen"`). `size="fullscreen"` fills the screen at every width.
 *
 * Booleans default to off, so each opt-out has its own name: `non-modal`, `non-dismissible`,
 * `no-backdrop-close`, `hide-close`.
 *
 * Events:
 * - `sp-open-change` (bubbles, composed, **cancelable**): fires before the dialog opens or closes from a
 *   user action or `show()`/`close()`. `detail` is {@link DialogOpenChangeDetail}. Call `preventDefault()`
 *   to keep the current state. Setting `open` from script fires nothing.
 * - `sp-open-complete` (bubbles, composed): fires after opening or closing finished, including the
 *   animation. `detail` is {@link DialogOpenCompleteDetail}.
 * - `sp-dismiss-attempt` (bubbles, composed): fires when Escape or a backdrop press was refused because
 *   of `non-dismissible` or `no-backdrop-close`. `detail` is {@link DialogDismissAttemptDetail}.
 *
 * @slot trigger - A button that opens the dialog.
 * @slot title - The dialog title. Plain or inline content, since the part is a heading already.
 * @slot description - Supporting text under the title.
 * @slot - The body. It scrolls when it does not fit.
 * @slot footer - Action buttons, aligned to the end.
 * @slot close - Replaces the glyph in the built-in close button.
 * @csspart backdrop - The dimmed cover behind a modal dialog.
 * @csspart content - The dialog surface.
 * @csspart header - The wrapper around the title and description.
 * @csspart title - The title.
 * @csspart description - The description.
 * @csspart body - The scrolling body.
 * @csspart footer - The footer actions.
 * @csspart close - The built-in close button.
 */
export class SpDialog extends LitElement {
  static override styles = dialogStyles;

  static override properties = {
    open: { type: Boolean, reflect: true },
    nonModal: { type: Boolean, reflect: true, attribute: 'non-modal' },
    size: { reflect: true },
    narrow: { reflect: true },
    alert: { type: Boolean, reflect: true },
    nonDismissible: { type: Boolean, reflect: true, attribute: 'non-dismissible' },
    noBackdropClose: { type: Boolean, reflect: true, attribute: 'no-backdrop-close' },
    hideClose: { type: Boolean, reflect: true, attribute: 'hide-close' },
    closeLabel: { attribute: 'close-label' },
    label: { reflect: true },
    initialFocus: { attribute: 'initial-focus' },
    returnValue: { attribute: false },
    _has: { state: true },
  };

  /** Whether the dialog is open. Setting it from script fires no event. */
  declare open: boolean;
  /** Leaves the page usable beside the dialog: no inert page and no scroll lock. Tab can leave it. */
  declare nonModal: boolean;
  /** Width: `sm`, `md` (default) or `lg` up to the dialog maximum, or `fullscreen` at every width. */
  declare size: DialogSize;
  /** What a dialog becomes below the narrow breakpoint: `bottom` (default) or `fullscreen`. */
  declare narrow: DialogNarrow;
  /** Presents as `role="alertdialog"` for a question that needs an answer. Always modal; a backdrop press never closes it. Set before opening. */
  declare alert: boolean;
  /** Escape and a backdrop press cannot close it. A close button, a `data-dialog-close` control and `close()` still can. */
  declare nonDismissible: boolean;
  /** A backdrop press does not close it. Escape still does. */
  declare noBackdropClose: boolean;
  /** Hides the built-in close button. */
  declare hideClose: boolean;
  /** Accessible name of the built-in close button. */
  declare closeLabel: string;
  /** Accessible name when there is no title slot. A title slot names the dialog instead. */
  declare label: string;
  /** Where focus lands on open: `auto` (first focusable, default), `content`, `none`, or a CSS selector matched in the dialog's content and slotted elements. */
  declare initialFocus: string;
  /** The `data-dialog-close` value of the control that last closed it, or an empty string. */
  declare returnValue: string;
  declare _has: { title: boolean; description: boolean; footer: boolean };

  #opener: HTMLElement | null = null;
  #intent: 'close-button' | 'action' | null = null;

  constructor() {
    super();
    this.open = false;
    this.nonModal = false;
    this.size = 'md';
    this.narrow = 'bottom';
    this.alert = false;
    this.nonDismissible = false;
    this.noBackdropClose = false;
    this.hideClose = false;
    this.closeLabel = 'Close';
    this.label = '';
    this.initialFocus = 'auto';
    this.returnValue = '';
    this._has = { title: this.#slotted('title'), description: this.#slotted('description'), footer: this.#slotted('footer') };
    // A dialog inside another dialog's body does not share ui-sdk's stack (each owns its shadow root), so
    // a closing parent tells its open children to close with reason `parent`.
    this.addEventListener('sp-dialog-parent-close', () => { if (this.open) this.#root?.api?.setOpen(false, { reason: 'parent-close' }); });
  }

  #slotted(name: string) {
    return !!this.querySelector(`:scope > [slot="${name}"]`);
  }

  get #root(): UiRoot | null {
    return (this.renderRoot?.querySelector('.root') as UiRoot | null) ?? null;
  }

  /** Opens the dialog. Fires `sp-open-change` with reason `programmatic`. Returns false when cancelled. */
  show(): boolean {
    this.#opener ??= deepActive();
    const api = this.#root?.api;
    if (!api) { this.open = true; return true; }
    return api.setOpen(true, { reason: 'imperative' });
  }

  /** Closes the dialog with an optional `returnValue`. Fires `sp-open-change` with reason `programmatic`. Returns false when cancelled. */
  close(returnValue = ''): boolean {
    const api = this.#root?.api;
    if (!api) { this.open = false; return true; }
    return api.close({ reason: 'imperative', returnValue });
  }

  /** Opens it when closed and closes it when open. */
  toggle(): boolean {
    return this.open ? this.close() : this.show();
  }

  #mq?: MediaQueryList;
  #onNarrow = () => { this.toggleAttribute('data-narrow', !!this.#mq?.matches); };

  override connectedCallback() {
    super.connectedCallback();
    this.#syncSlots();
    this.renderRoot.addEventListener('keydown', this.#tabOut as EventListener, true);
    if (typeof matchMedia === 'function') {
      this.#mq = matchMedia(NARROW);
      this.#mq.addEventListener('change', this.#onNarrow);
      this.#onNarrow();
    }
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#mq?.removeEventListener('change', this.#onNarrow);
  }

  #syncSlots = () => {
    const next = { title: this.#slotted('title'), description: this.#slotted('description'), footer: this.#slotted('footer') };
    const prev = this._has;
    if (next.title !== prev.title || next.description !== prev.description || next.footer !== prev.footer) this._has = next;
  };

  protected override updated(changed: PropertyValues<this>) {
    if (changed.has('open') || changed.has('alert')) this.#syncTrigger();
  }

  #triggers(): HTMLElement[] {
    const slot = this.renderRoot?.querySelector<HTMLSlotElement>('slot[name="trigger"]');
    return (slot?.assignedElements({ flatten: true }) ?? []) as HTMLElement[];
  }

  // A trigger advertises the dialog and its state on the control that really takes focus: the native button
  // or link itself, or the button inside a component such as `sp-button`, since ARIA on a custom element host
  // does not reach the button inside it. A component renders its button later, so write again once it has.
  #syncTrigger = () => {
    for (const el of this.#triggers()) {
      const apply = () => {
        const control = el.localName === 'button' || el.localName === 'a' ? el : el.shadowRoot?.querySelector('button, a[href], [role="button"]');
        if (!control) return;
        control.setAttribute('aria-haspopup', 'dialog');
        control.setAttribute('aria-expanded', String(this.open));
      };
      apply();
      void (el as HTMLElement & { updateComplete?: Promise<unknown> }).updateComplete?.then(apply);
    }
  };

  #onTriggerClick = (event: Event) => {
    const trigger = this.#triggers().find(el => event.composedPath().includes(el));
    if (!trigger || (trigger as HTMLButtonElement).disabled || trigger.hasAttribute('disabled') || trigger.getAttribute('aria-disabled') === 'true') return;
    if (this.open) return;
    this.#opener = trigger;
    this.#root?.api?.setOpen(true, { reason: 'trigger-press', event });
  };

  // A control in the light DOM with `data-dialog-close` closes the dialog. Its attribute value is the return value.
  #onClick = (event: Event) => {
    const control = event.composedPath().find((el): el is HTMLElement => el instanceof HTMLElement && el.hasAttribute('data-dialog-close') && this.contains(el));
    if (!control || control.hasAttribute('disabled') || control.getAttribute('aria-disabled') === 'true') return;
    this.#intent = 'action';
    const closed = this.#root?.api?.close({ reason: 'close-press', event, returnValue: control.getAttribute('data-dialog-close') ?? '' });
    if (closed === undefined) this.open = false;
    this.#intent = null;
  };

  #onCloseButton = (event: Event) => {
    this.#intent = 'close-button';
    this.#root?.api?.close({ reason: 'close-press', event });
    this.#intent = null;
  };

  #onOpenChange = (event: Event) => {
    if (event.target !== event.currentTarget) return;
    const d = (event as CustomEvent<{ value: boolean; reason: string; returnValue?: string }>).detail;
    const reason: DialogOpenReason = d.reason === 'close-press' ? this.#intent ?? 'action' : REASONS[d.reason] ?? 'programmatic';
    const returnValue = d.value ? '' : d.returnValue ?? '';
    const sp = new CustomEvent<DialogOpenChangeDetail>('sp-open-change', { bubbles: true, composed: true, cancelable: true, detail: { open: d.value, reason, returnValue } });
    if (!this.dispatchEvent(sp)) {
      event.preventDefault();
      if (d.value) this.#opener = null;
      return;
    }
    if (d.value) this.#opener ??= deepActive();
    this.open = d.value;
    this.returnValue = returnValue;
    if (d.value) this.#focusInitial();
    else {
      for (const child of this.querySelectorAll<SpDialog>('sp-dialog[open]')) child.dispatchEvent(new CustomEvent('sp-dialog-parent-close'));
      // A child closed by its parent leaves focus to the parent, whose opener takes it.
      if (reason === 'parent') this.#opener = null;
      this.#restoreFocus();
    }
  };

  // ui-sdk decides what is inside a dialog with DOM containment, which a slotted element is not, so Escape
  // from slotted content is handled here, and so is wrapping Shift+Tab from the first tab stop. A nested
  // dialog is deeper in the event path, so its handler runs first and stops the event for its parents.
  #onKeydown = (event: KeyboardEvent) => {
    if (event.defaultPrevented || !this.open) return;
    if (event.key === 'Escape') {
      if (event.isComposing) return;
      event.preventDefault();
      event.stopPropagation();
      if (this.nonDismissible) this.dispatchEvent(new CustomEvent<DialogDismissAttemptDetail>('sp-dismiss-attempt', { bubbles: true, composed: true, detail: { reason: 'escape' } }));
      else this.#root?.api?.setOpen(false, { reason: 'escape-key', event });
      return;
    }
    if (event.key !== 'Tab' || (this.nonModal && !this.alert)) return;
    const content = event.currentTarget as HTMLElement;
    const stops = tabStops(content);
    if (!stops.length) return;
    const active = deepActive();
    if (event.shiftKey ? active === stops[0] || active === content : active === stops[stops.length - 1]) {
      event.preventDefault();
      stops[event.shiftKey ? stops.length - 1 : 0].focus({ preventScroll: true });
    }
  };

  // Tab leaves a non-modal dialog. From its last stop ui-sdk would send focus to whatever follows the trigger in
  // light DOM order, which is the slotted body. This capture listener on the shadow root runs before ui-sdk's
  // listener on the content, keeps the key from it, and lets the browser move on to the page.
  #tabOut = (event: KeyboardEvent) => {
    if (event.key !== 'Tab' || event.shiftKey || !this.open || !this.nonModal || this.alert) return;
    const content = this.#root?.querySelector<HTMLElement>('.content');
    if (!content || !event.composedPath().includes(content)) return;
    const stops = tabStops(content);
    if (stops.length && deepActive() === stops[stops.length - 1]) event.stopImmediatePropagation();
  };

  #onDismissAttempt = (event: Event) => {
    if (event.target !== event.currentTarget) return;
    const reason = (event as CustomEvent<{ reason: string }>).detail?.reason;
    if (reason !== 'escape-key' && reason !== 'outside-press') return;
    this.dispatchEvent(new CustomEvent<DialogDismissAttemptDetail>('sp-dismiss-attempt', { bubbles: true, composed: true, detail: { reason: reason === 'escape-key' ? 'escape' : 'backdrop' } }));
  };

  #onOpenComplete = (event: Event) => {
    if (event.target !== event.currentTarget) return;
    const open = (event as CustomEvent<{ value: boolean }>).detail.value;
    this.dispatchEvent(new CustomEvent<DialogOpenCompleteDetail>('sp-open-complete', { bubbles: true, composed: true, detail: { open } }));
  };

  // ui-sdk looks for focusable elements inside its own content, which does not include slotted ones for a
  // selector, and an alert dialog only knows its own Close parts. So a selector, and every alert dialog,
  // is resolved here once the content is shown. An alert dialog falls back to its first
  // `data-dialog-close` control (the safe answer comes first), then to the content itself.
  #focusInitial() {
    const selector = (this.initialFocus ?? 'auto').trim() || 'auto';
    const custom = selector !== 'auto' && selector !== 'content' && selector !== 'none';
    if (!custom && !(this.alert && selector === 'auto')) return;
    const until = performance.now() + 1000;
    const attempt = () => {
      const content = this.renderRoot.querySelector<HTMLElement>('.content');
      const target = (custom ? this.querySelector<HTMLElement>(selector) ?? this.renderRoot.querySelector<HTMLElement>(selector) : null)
        ?? this.querySelector<HTMLElement>('[data-dialog-close]') ?? content;
      target?.focus({ preventScroll: true });
      if (target && (deepActive() === target || document.activeElement === target)) return;
      if (this.open && performance.now() < until) requestAnimationFrame(attempt);
    };
    requestAnimationFrame(attempt);
  }

  // Focus goes back to the opener once the page is no longer inert. ui-sdk lifts the inert state after the
  // exit transition, and the opener sits inside it (the trigger slot is not a ui-sdk trigger), so retry on
  // each frame until it takes, for at most a second.
  #restoreFocus() {
    const opener = this.#opener;
    this.#opener = null;
    if (!opener) return;
    const until = performance.now() + 1000;
    const attempt = () => {
      if (!opener.isConnected || this.open) return;
      opener.focus();
      const active = deepActive();
      if (active === opener || document.activeElement === opener || (!!active && opener.contains(active))) return;
      if (performance.now() < until) requestAnimationFrame(attempt);
    };
    requestAnimationFrame(attempt);
  }

  override render() {
    const alert = this.alert;
    const root = unsafeStatic(alert ? 'ui-alert-dialog' : 'ui-dialog');
    const backdropTag = unsafeStatic(alert ? 'ui-alert-dialog-backdrop' : 'ui-dialog-backdrop');
    const contentTag = unsafeStatic(alert ? 'ui-alert-dialog-content' : 'ui-dialog-content');
    const titleTag = unsafeStatic(alert ? 'ui-alert-dialog-title' : 'ui-dialog-title');
    const descriptionTag = unsafeStatic(alert ? 'ui-alert-dialog-description' : 'ui-dialog-description');
    const modal = this.nonModal && !alert ? 'false' : 'true';
    const initial = (this.initialFocus ?? 'auto').trim() || 'auto';
    // A selector may point at a slotted element ui-sdk cannot see, so it is resolved here instead.
    const uiInitial = !alert && (initial === 'auto' || initial === 'content' || initial === 'none') ? initial : 'none';
    const has = this._has;
    const labelled = has.title ? nothing : (this.label || nothing);
    return staticHtml`
      <${root}
        class="root"
        modal=${modal}
        dismissible=${String(!this.nonDismissible)}
        close-on-outside-press=${String(!this.noBackdropClose && !alert && modal === 'true')}
        .open=${this.open}
        @openchange=${this.#onOpenChange}
        @openchangecomplete=${this.#onOpenComplete}
        @dismissattempt=${this.#onDismissAttempt}
      >
        <div class="trigger" @click=${this.#onTriggerClick}><slot name="trigger" @slotchange=${this.#syncTrigger}></slot></div>
        ${modal === 'true' ? staticHtml`<${backdropTag} class="backdrop" part="backdrop" hidden></${backdropTag}>` : nothing}
        <${contentTag} class="content" part="content" initial-focus=${uiInitial} aria-label=${labelled} hidden @click=${this.#onClick} @keydown=${this.#onKeydown}>
          <div class="header" part="header" ?hidden=${!has.title && !has.description}>
            ${has.title ? staticHtml`<${titleTag} class="title" part="title"><slot name="title" @slotchange=${this.#syncSlots}></slot></${titleTag}>` : html`<slot name="title" @slotchange=${this.#syncSlots}></slot>`}
            ${has.description ? staticHtml`<${descriptionTag} class="description" part="description"><slot name="description" @slotchange=${this.#syncSlots}></slot></${descriptionTag}>` : html`<slot name="description" @slotchange=${this.#syncSlots}></slot>`}
          </div>
          <div class="body" part="body"><slot></slot></div>
          <div class="footer" part="footer" ?hidden=${!has.footer}><slot name="footer" @slotchange=${this.#syncSlots}></slot></div>
          ${this.hideClose || alert ? nothing : html`<sp-icon-button class="close" part="close" variant="ghost" size="sm" label=${this.closeLabel || 'Close'} @click=${this.#onCloseButton}><slot name="close">${closeGlyph}</slot></sp-icon-button>`}
        </${contentTag}>
      </${root}>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-dialog': SpDialog;
  }
}
