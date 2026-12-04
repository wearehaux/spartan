import { LitElement, html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { SpButton } from '../button/sp-button.js';
import { inBrowser } from '../shared/ui-sdk.js';
import { SpDropdownMenuCarrier } from './carrier.js';
import { dropdownMenuStyles } from './menu.styles.js';
import {
  readCarriers,
  readData,
  type DropdownMenuEntry,
  type DropdownMenuSize,
  type MenuOverlay,
  type ResolvedMenu,
  type ResolvedNode,
  type ResolvedRow,
} from './menu-model.js';

if (inBrowser) void import('@ui-sdk/web/menu');

export type { DropdownMenuEntry, DropdownMenuSize } from './menu-model.js';

/** Why the menu asks to open or close, as ui-sdk reports it. */
export type DropdownMenuOpenChangeReason =
  | 'trigger-press'
  | 'item-press'
  | 'escape-key'
  | 'outside-press'
  | 'focus-out'
  | 'tab'
  | 'back'
  | 'shortcut'
  | (string & {});

export interface DropdownMenuOpenChangeDetail {
  /** The state the menu is asking to move to. */
  open: boolean;
  /** What asked for it. A script that sets `open` or calls `show()` fires no event. */
  reason: DropdownMenuOpenChangeReason;
  /** The DOM event behind the request, when there is one. */
  event?: Event;
}

type OpenChange = CustomEvent<{ value: boolean; reason: string; event?: Event }>;
type UiMenu = HTMLElement & { open: boolean; api: { open(options?: { focus?: 'first' | 'last' | 'popup' | 'none' }): Promise<unknown>; close(options?: { reason?: string; focus?: boolean | 'unless-moved' }): boolean } };

/** A direct child that is part of the menu description, not the trigger. */
const CARRIER = /^sp-dropdown-menu-(?!trigger$)/;
/** What ui-sdk writes on the wrapper that is not the control: it would make the wrapper a second, invalid tab stop. */
const STRIPPED = ['aria-expanded', 'aria-haspopup', 'aria-controls', 'type', 'role', 'tabindex'];
const CONTROL = 'button, a[href], [role="button"], input, select, textarea, [tabindex]';

/** The deepest element that holds focus, looking through open shadow roots. */
const deepActive = () => {
  let el: Element | null = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el;
};

/**
 * The trigger of a dropdown menu: a native button with the shared action recipe, which never submits a
 * form. It is the default trigger, and any other button, `sp-button` or `sp-icon-button` works in its
 * place as the first child of `sp-dropdown-menu`.
 *
 * @csspart button - The native button element.
 */
export class SpDropdownMenuTrigger extends SpButton {
  constructor() { super(); this.variant = 'secondary'; }
  /** The menu this trigger belongs to. */
  get menu() { return this.closest<SpDropdownMenu>('sp-dropdown-menu'); }
  get unavailable() { return this.isBlocked; }
  /** The native button inside. */
  get control() { return this.shadowRoot?.querySelector('button') ?? null; }
  // The base action would submit or reset the closest form for type="submit" or "reset". A menu trigger
  // only opens the menu.
  protected override handleClick(e: Event) { if (this.isBlocked || this.menu?.disabled) { e.preventDefault(); e.stopImmediatePropagation(); } }
  protected override updated() { const b = this.control; if (b) b.disabled = this.isDisabled || !!this.menu?.disabled; }
}

/**
 * A menu of actions and local choices, built on ui-sdk Menu. The whole `ui-menu` tree renders in this
 * element's shadow root so ui-sdk binds its parts: the trigger, the popup, every row, the checkbox and
 * radio rows, groups, labels, separators and nested sub menus. ui-sdk owns the top layer, placement with
 * flip and shift, arrow keys, typeahead, sub menu hover intent, dismissal and focus.
 *
 * Describe the rows one of two ways. Provide `items`, a typed tree, or write child elements:
 * `sp-dropdown-menu-content` with `sp-dropdown-menu-item`, `-checkbox-item`, `-radio-group`, `-radio-item`,
 * `-group`, `-label`, `-separator` and `-sub` (with `-sub-trigger` and `-sub-content`) inside. The children
 * are carriers: they draw nothing, and this element reads them, so their attributes and content stay the
 * API. `items` wins when both are present.
 *
 * The first child that is not a carrier is the trigger. It is slotted, so it stays your element: usually
 * `sp-dropdown-menu-trigger`, an `sp-button` or a native `button`. The menu puts `aria-haspopup="menu"`,
 * `aria-expanded` and `aria-controls` on its real control, and focus returns to it on close.
 *
 * `open` opens or closes without firing an event, like a native input. A person's action fires the
 * cancelable, bubbling `sp-open-change`; call `preventDefault()` to veto it. Choosing a row fires
 * `sp-select` on the row (or on the menu, for `items` data) before it takes effect; cancel it to keep the
 * state and the popup unchanged. A checkbox or radio change then fires `sp-change`.
 *
 * @fires sp-open-change - A person opened or closed the menu. `detail` is `{ open, reason, event }`. Cancelable.
 * @fires sp-select - A person chose a row. Bubbles, composed, cancelable. `detail` is `{ value, originalEvent }`.
 * @fires sp-change - A person changed a checkbox row (`{ checked }`) or a radio group (`{ value }`).
 * @slot - The trigger, then the carrier children.
 * @csspart trigger - Wrapper around the trigger slot, which is also the anchor.
 * @csspart content - The popup surface.
 * @csspart submenu - A sub menu popup.
 * @csspart header - Context above the rows.
 * @csspart footer - Context below the rows.
 * @csspart item - A row.
 * @csspart content-area - The text block of a row.
 * @csspart label - A row label or group heading.
 * @csspart description - A row description.
 * @csspart shortcut - A row shortcut hint.
 * @csspart indicator - The check or chevron of a row.
 * @csspart group - A group of rows.
 * @csspart separator - A divider.
 */
export class SpDropdownMenu extends LitElement {
  static override styles = dropdownMenuStyles;

  static override properties = {
    open: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    items: { attribute: false },
    size: { reflect: true },
    side: { reflect: true },
    align: { reflect: true },
    label: {},
    loop: { type: Boolean, attribute: false },
  };

  /** Whether the popup is showing. Setting it from script fires no event. */
  declare open: boolean;
  /** Closes the menu and disables its trigger. */
  declare disabled: boolean;
  /** The rows as data. Takes precedence over child elements. A plain string is an action whose label and value match. */
  declare items: readonly DropdownMenuEntry[] | undefined;
  /** Popup width, used when no `sp-dropdown-menu-content` sets one. */
  declare size: DropdownMenuSize;
  /** Preferred side, used when no `sp-dropdown-menu-content` sets one. It flips when there is no room. */
  declare side: 'bottom' | 'top';
  /** Alignment with the trigger, used when no `sp-dropdown-menu-content` sets one. */
  declare align: 'start' | 'end';
  /** Accessible name of the popup. Falls back to the trigger text. */
  declare label: string;
  /** Arrow keys wrap at the ends. */
  declare loop: boolean;

  #menu: ResolvedMenu = { items: [], header: [], footer: [] };
  #byKey = new Map<string, ResolvedNode>();
  #overlay: MenuOverlay = new Map();
  #dirty = true;
  #observer: MutationObserver | undefined;
  #version = 0;
  #pendingEdge: 'first' | 'last' | undefined;
  #restoring = false;
  #tabbed = 0;

  constructor() {
    super();
    this.open = false;
    this.disabled = false;
    this.items = undefined;
    this.size = 'small';
    this.side = 'bottom';
    this.align = 'start';
    this.label = '';
    this.loop = true;
  }

  get #ui() { return this.renderRoot?.querySelector<UiMenu>('ui-menu') ?? null; }
  get #popup() { return this.renderRoot?.querySelector<HTMLElement>('ui-menu-content') ?? null; }
  get #box() { return this.renderRoot?.querySelector<HTMLElement>('.trigger') ?? null; }

  /** The `sp-dropdown-menu-content` carrier, when the rows come from child elements. */
  get content() { return this.querySelector<SpDropdownMenuCarrier>(':scope > sp-dropdown-menu-content'); }
  /** The slotted trigger element. */
  get trigger(): HTMLElement | undefined { return [...this.children].find((el): el is HTMLElement => el instanceof HTMLElement && !CARRIER.test(el.localName) && !el.hasAttribute('slot')); }
  /** The element that really takes focus and presses: the inner button of an `sp-button`, or the slotted element itself. */
  get anchor(): HTMLElement | null {
    const el = this.trigger;
    if (!el) return null;
    const inner = el.shadowRoot?.querySelector<HTMLElement>('button, a[href], [role="button"]');
    if (inner) return inner;
    if (el.matches(CONTROL)) return el;
    return el.querySelector<HTMLElement>(CONTROL) ?? el;
  }
  /** The text that names the menu when nothing else does: the trigger's own text. */
  get triggerText() { return this.trigger?.textContent?.replace(/\s+/g, ' ').trim() || this.anchor?.getAttribute('aria-label') || 'Actions'; }
  /** The row that holds keyboard focus, as its carrier element when there is one. */
  get activeItem(): Element | null {
    const key = this.#active()?.dataset.key;
    const node = key ? this.#byKey.get(key) : undefined;
    return (node?.kind === 'submenu' ? node.trigger.source : (node as { source?: Element } | undefined)?.source) || null;
  }
  /** Whether a popup carrier is showing. A sub menu popup is open while its sub menu is. */
  isPopupOpen(carrier: Element) {
    if (!this.open) return false;
    if (carrier === this.content) return true;
    return carrier.parentElement?.localName === 'sp-dropdown-menu-sub' && (carrier.parentElement as SpDropdownMenuSub).open;
  }
  /** True when the menu cannot open: disabled itself, or its trigger is disabled, loading or aria-disabled. */
  get blocked() {
    const t = this.trigger as (HTMLElement & { unavailable?: boolean; loading?: boolean }) | undefined;
    return this.disabled || !!t?.hasAttribute('disabled') || t?.getAttribute('aria-disabled') === 'true' || !!t?.unavailable || !!t?.loading;
  }

  /** Opens the menu and focuses its first or last row, like a key press on the trigger. Fires no event. */
  async show(edge: 'first' | 'last' = 'first') {
    if (this.blocked || !this.isConnected || !this.#hasMenu()) return;
    const version = ++this.#version;
    this.#pendingEdge = edge;
    this.open = true;
    await this.updateComplete;
    if (version !== this.#version) return;
  }

  /** Closes the menu without firing an event. Focus returns to the trigger unless `restoreFocus` is false. */
  hide(restoreFocus = true) {
    this.#version++;
    this.#pendingEdge = undefined;
    const wasOpen = this.open;
    this.open = false;
    if (wasOpen && restoreFocus && this.isConnected) this.#restoreFocus(true);
  }

  /** Same as `hide`: closes the menu and every sub menu. */
  closeAll(restoreFocus = true) { this.hide(restoreFocus); }

  /** Activates a row like a press would. Used by the row carriers. */
  activateRow(carrier: Element) {
    if (!this.open) return;
    const key = [...this.#byKey.values()].find(n => 'source' in n && n.source === carrier)?.key;
    const row = key && this.renderRoot.querySelector<HTMLElement>(`[data-key="${key}"]`);
    if (row && !row.hasAttribute('data-disabled')) row.click();
  }

  /** Opens a sub menu. Does nothing unless the menu and the sub menu's parent are open. */
  showSub(sub: Element, edge: 'first' | 'last' = 'first') {
    const ui = this.#uiSub(sub);
    if (!ui || !this.open || this.#subDisabled(sub) || !ui.parentElement?.closest('ui-menu-sub-content, ui-menu-content')?.matches(':popover-open')) return;
    void ui.api.open({ focus: edge });
  }

  /** Closes a sub menu and every sub menu inside it. */
  hideSub(sub: Element, restoreFocus = true) {
    this.#uiSub(sub)?.api.close({ reason: 'imperative', focus: restoreFocus });
  }

  #subDisabled(sub: Element) { return sub.hasAttribute('disabled') || !!sub.querySelector(':scope > sp-dropdown-menu-sub-trigger[disabled]'); }

  #uiSub(sub: Element) {
    const key = [...this.#byKey.values()].find(n => n.kind === 'submenu' && n.source === sub)?.key;
    return (key ? this.renderRoot?.querySelector<UiMenu>(`ui-menu-sub[data-key="${key}"]`) : null) ?? null;
  }

  #hasMenu() { return !!this.content || !!this.items?.length; }

  /** The row that holds focus, falling back to the highlighted row while focus is elsewhere in the popup. */
  #active() { return this.shadowRoot?.activeElement?.closest<HTMLElement>('[data-key]') ?? this.renderRoot?.querySelector<HTMLElement>('[data-highlighted][data-key]') ?? null; }

  override connectedCallback() {
    super.connectedCallback();
    this.#dirty = true;
    this.#observer ??= new MutationObserver(records => {
      if (!records.some(r => this.#relevant(r))) return;
      this.#dirty = true;
      this.requestUpdate();
    });
    this.#observer.observe(this, { childList: true, subtree: true, characterData: true, attributes: true });
    document.addEventListener('keydown', this.#onKeydown, true);
    document.addEventListener('focusin', this.#onFocusIn);
  }

  override disconnectedCallback() {
    this.#observer?.disconnect();
    document.removeEventListener('keydown', this.#onKeydown, true);
    document.removeEventListener('focusin', this.#onFocusIn);
    this.#version++;
    this.open = false;
    super.disconnectedCallback();
  }

  /** Content and trigger text change what the menu draws; a trigger attribute change only matters when it disables it. */
  #relevant(record: MutationRecord) {
    const node = record.target instanceof Element ? record.target : record.target.parentElement;
    if (!node) return true;
    if (record.type === 'attributes') {
      if (node.closest('sp-dropdown-menu-content')) return true;
      return node.parentElement === this && (record.attributeName === 'disabled' || record.attributeName === 'aria-disabled' || record.attributeName === 'loading');
    }
    return true;
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('items')) this.#overlay = new Map();
    if (this.#dirty || changed.has('items')) this.#build();
    if (this.blocked && this.open) { this.#version++; this.open = false; }
  }

  #build() {
    this.#dirty = false;
    const carrier = readCarriers(this.content ?? undefined);
    const data = this.items?.length ? readData(this.items, this.#overlay) : undefined;
    this.#menu = { ...carrier, items: data ?? carrier?.items ?? [], header: carrier?.header ?? [], footer: carrier?.footer ?? [] };
    this.#byKey = new Map();
    const walk = (nodes: ResolvedNode[]) => { for (const n of nodes) { this.#byKey.set(n.key, n); if ('items' in n) walk(n.items); } };
    walk(this.#menu.items);
  }

  protected override firstUpdated() {
    const box = this.#box;
    if (box) this.#boxObserver.observe(box, { attributes: true, attributeFilter: STRIPPED });
  }

  // ui-sdk writes the trigger attributes on its own wrapper, which is not the control. Put the disclosure
  // semantics on the control and take them off the wrapper, where they would be invalid.
  #boxObserver = new MutationObserver(() => this.#syncTrigger());

  #setAttr(el: Element, name: string, value: string) { if (el.getAttribute(name) !== value) el.setAttribute(name, value); }

  #syncTrigger = () => {
    const box = this.#box;
    if (box) for (const name of STRIPPED) if (box.hasAttribute(name)) box.removeAttribute(name);
    const control = this.anchor;
    if (!control) return;
    this.#setAttr(control, 'aria-haspopup', 'menu');
    this.#setAttr(control, 'aria-expanded', String(this.open));
  };

  protected override updated(changed: PropertyValues<this>) {
    const ui = this.#ui;
    if (ui && ui.open !== this.open) {
      const edge = this.#pendingEdge;
      this.#pendingEdge = undefined;
      if (this.open && edge) void ui.api.open({ focus: edge });
      else ui.open = this.open;
    }
    this.#syncTrigger();
    const trigger = this.trigger as (HTMLElement & { updateComplete?: Promise<unknown>; requestUpdate?: () => void }) | undefined;
    if (changed.has('disabled')) trigger?.requestUpdate?.();
    void trigger?.updateComplete?.then(this.#syncTrigger);
    this.#syncChecked();
    if (!this.open) this.#clearSubs();
    else this.#settleOpenFocus();
  }

  /** ui-sdk has no mixed state. Keep `aria-checked="mixed"` on rows that are indeterminate. */
  #syncChecked() {
    for (const row of this.renderRoot.querySelectorAll<HTMLElement>('[data-mixed]')) this.#setAttr(row, 'aria-checked', 'mixed');
  }

  #clearSubs() {
    for (const sub of this.querySelectorAll('sp-dropdown-menu-sub[open]')) sub.removeAttribute('open');
  }

  // ui-sdk puts focus on the popup when a pointer opens it. The first row takes it instead, and a row that
  // disappeared, hid or became inert while the menu was open hands it back the same way.
  #repairFocus() {
    const popup = this.#popup;
    if (!this.open || !popup?.matches(':popover-open')) return;
    const active = this.shadowRoot?.activeElement;
    if (active && active !== popup) return;
    const first = [...popup.querySelectorAll<HTMLElement>('[role^="menuitem"]')].find(el => !el.closest('[hidden]'));
    (first ?? popup).focus({ preventScroll: true });
  }

  #repairQueued = false;
  // ui-sdk gives new rows their roles a frame after they render, so look for the first row after two frames.
  #settleOpenFocus() {
    if (this.#repairQueued) return;
    this.#repairQueued = true;
    requestAnimationFrame(() => requestAnimationFrame(() => { this.#repairQueued = false; this.#repairFocus(); }));
  }

  // ---- events ----

  #restoreFocus(force = false) {
    if (this.#restoring) return;
    const control = this.anchor;
    if (!control) return;
    this.#restoring = true;
    const settle = () => {
      const active = deepActive();
      const inside = !!active && this.renderRoot.contains(active);
      if (!this.open && (force || !active || active === document.body || inside)) control.focus({ preventScroll: true });
    };
    requestAnimationFrame(() => { settle(); requestAnimationFrame(() => { settle(); this.#restoring = false; }); });
  }

  #onOpenChange = (event: Event) => {
    if (event.target !== event.currentTarget) return;
    const { value, reason, event: cause } = (event as OpenChange).detail;
    if (reason === 'imperative') { this.open = value; return; }
    // ui-sdk opens on pointerdown, before the click that a listener on the trigger may cancel. Hold the open
    // back until that click arrives, so a canceled click keeps the menu closed.
    if (value && reason === 'trigger-press' && cause?.type === 'pointerdown') { event.preventDefault(); this.#vetoedAt = performance.now(); return; }
    this.#announceOpen(value, reason, cause, event);
  };

  #vetoedAt = -Infinity;

  #onTriggerClick = (event: MouseEvent) => {
    if (performance.now() - this.#vetoedAt > 800) return;
    this.#vetoedAt = -Infinity;
    if (event.defaultPrevented || this.blocked || this.open) return;
    const announced = new CustomEvent<DropdownMenuOpenChangeDetail>('sp-open-change', { detail: { open: true, reason: 'trigger-press', event }, bubbles: true, composed: true, cancelable: true });
    if (!this.dispatchEvent(announced)) return;
    void this.show('first');
  };

  #announceOpen(value: boolean, reason: string, cause: Event | undefined, event: Event) {
    const announced = new CustomEvent<DropdownMenuOpenChangeDetail>('sp-open-change', { detail: { open: value, reason, event: cause }, bubbles: true, composed: true, cancelable: true });
    if (!this.dispatchEvent(announced)) { event.preventDefault(); return; }
    this.open = value;
    if (value) this.#settleOpenFocus();
    if (!value && reason !== 'outside-press' && reason !== 'focus-out' && reason !== 'window-blur') {
      // Focus is inside the popup that is about to hide, so move it to the trigger now, then settle again after the frame.
      this.anchor?.focus({ preventScroll: true });
      this.#restoreFocus(true);
    }
  }

  #onSubOpenChange(node: Extract<ResolvedNode, { kind: 'submenu' }>, event: Event) {
    const { value } = (event as OpenChange).detail;
    node.source?.toggleAttribute('open', value);
  }

  // Focus that lands outside the menu closes it, and the destination keeps focus.
  #onFocusIn = (event: FocusEvent) => {
    if (!this.open || event.composedPath().includes(this)) return;
    const announced = new CustomEvent<DropdownMenuOpenChangeDetail>('sp-open-change', { detail: { open: false, reason: 'focus-out', event }, bubbles: true, composed: true, cancelable: true });
    if (!this.dispatchEvent(announced)) return;
    this.#version++;
    this.open = false;
  };

  // Tab leaves the menu from where its trigger sits in the page, not from the popup.
  #onKeydown = (event: KeyboardEvent) => {
    if (event.key !== 'Tab' || !this.open || event.defaultPrevented) return;
    const active = deepActive();
    if (!active || !this.renderRoot.contains(active)) return;
    this.#tabbed = event.timeStamp;
    this.#version++;
    this.open = false;
    this.anchor?.focus({ preventScroll: true });
  };

  #announce(node: ResolvedRow | { source?: Element; value?: string }, originalEvent: Event | undefined) {
    const e = new CustomEvent('sp-select', { bubbles: true, composed: true, cancelable: true, detail: { value: node.value ?? '', originalEvent } });
    return (node.source ?? this).dispatchEvent(e);
  }

  // The carrier is the truth at the moment of the press: a row disabled or hidden a moment ago, before the
  // menu rendered again, must not activate.
  #unavailable(node: { source?: Element; disabled?: boolean }) {
    return !!node.disabled || !!node.source?.hasAttribute('disabled') || !!node.source?.closest('[hidden],[inert]');
  }

  #onSelect(node: ResolvedRow, event: Event) {
    if (this.#unavailable(node)) { event.preventDefault(); return; }
    if (!this.#announce(node, ((event as CustomEvent).detail as { event?: Event } | undefined)?.event ?? event)) event.preventDefault();
  }

  #onCheckedChange(node: Extract<ResolvedNode, { kind: 'checkbox' }>, event: Event) {
    const detail = (event as CustomEvent<{ value: boolean; event?: Event }>).detail;
    if (this.#unavailable(node) || !this.#announce(node, detail.event)) { event.preventDefault(); return; }
    const checked = detail.value;
    const source = node.source as (Element & { checked: boolean; indeterminate: boolean }) | undefined;
    if (source) { source.checked = checked; source.indeterminate = false; }
    else this.#overlay.set(node.key, { checked, indeterminate: false });
    (source ?? this).dispatchEvent(new CustomEvent('sp-change', { bubbles: true, composed: true, detail: { checked } }));
    this.#dirty = true;
    this.requestUpdate();
  }

  #onValueChange(group: Extract<ResolvedNode, { kind: 'radio-group' }>, event: Event) {
    const detail = (event as CustomEvent<{ value: string; event?: Event }>).detail;
    const row = group.items.find((n): n is Extract<ResolvedNode, { kind: 'radio' }> => n.kind === 'radio' && n.value === detail.value);
    if (row && (this.#unavailable(row) || !this.#announce(row, detail.event))) { event.preventDefault(); return; }
    const value = detail.value;
    const source = group.source as (Element & { value: string }) | undefined;
    if (source) source.value = value;
    else this.#overlay.set(group.key, { value });
    (source ?? this).dispatchEvent(new CustomEvent('sp-change', { bubbles: true, composed: true, detail: { value } }));
    this.#dirty = true;
    this.requestUpdate();
  }

  // ---- rendering ----

  #gap() {
    const gap = parseFloat(getComputedStyle(this).getPropertyValue('--sp-dropdown-menu-popup-gap'));
    return Number.isFinite(gap) ? gap : 4;
  }

  #rowBody(row: ResolvedRow): TemplateResult {
    const text = row.body.length ? row.body : row.text;
    const description = row.descriptionNodes.length ? row.descriptionNodes : row.description;
    return html`${row.inset ? html`<span class="mark" data-inset aria-hidden="true"></span>` : nothing}${row.start.length ? html`<span class="icon" aria-hidden="true">${row.start}</span>` : nothing}<span class="copy" part="content-area"><span class="text" part="label">${text}</span><span class="description" part="description">${description}</span></span>${row.shortcut ? html`<span class="shortcut" part="shortcut" aria-hidden="true">${row.shortcut}</span>` : nothing}`;
  }

  #rowAttrs(row: ResolvedRow) {
    return { value: row.value || row.key, label: row.text, name: row.text, description: row.description };
  }

  #renderRow(node: Extract<ResolvedNode, { kind: 'item' | 'checkbox' | 'radio' }>): TemplateResult {
    const sourceId = node.source?.id || undefined;
    const common = html`${this.#rowBody(node)}${node.kind === 'item' ? nothing : html`<span class="mark" part="indicator" aria-hidden="true"></span>`}`;
    const attrs = this.#rowAttrs(node);
    const closes = node.stayOpen ? 'false' : 'true';
    switch (node.kind) {
      case 'checkbox':
        return html`<ui-menu-checkbox-item class="item" part="item" data-key=${node.key} data-source=${ifDefined(sourceId)} data-variant=${node.variant} ?data-mixed=${node.indeterminate} value=${node.value || node.key} label=${attrs.label} aria-label=${attrs.name} aria-description=${ifDefined(attrs.description || undefined)} ?disabled=${node.disabled} checked=${String(node.checked)} close-on-select=${closes} @checkedchange=${(e: Event) => this.#onCheckedChange(node, e)}>${common}</ui-menu-checkbox-item>`;
      case 'radio':
        return html`<ui-menu-radio-item class="item" part="item" data-key=${node.key} data-source=${ifDefined(sourceId)} data-variant=${node.variant} value=${node.value || node.key} label=${attrs.label} aria-label=${attrs.name} aria-description=${ifDefined(attrs.description || undefined)} ?disabled=${node.disabled} close-on-select=${closes}>${common}</ui-menu-radio-item>`;
      default:
        return html`<ui-menu-item class="item" part="item" data-key=${node.key} data-source=${ifDefined(sourceId)} data-variant=${node.variant} value=${attrs.value} label=${attrs.label} aria-label=${attrs.name} aria-description=${ifDefined(attrs.description || undefined)} ?disabled=${node.disabled} close-on-select=${closes} @select=${(e: Event) => this.#onSelect(node, e)}>${common}</ui-menu-item>`;
    }
  }

  #renderNodes(nodes: ResolvedNode[], gap: number): TemplateResult[] {
    return nodes.map((node): TemplateResult => {
      switch (node.kind) {
        case 'item':
        case 'checkbox':
        case 'radio':
          return this.#renderRow(node);
        case 'label':
          return html`<div class="label" part="label" role="presentation">${node.text}</div>`;
        case 'separator':
          return html`<ui-menu-separator part="separator"></ui-menu-separator>`;
        case 'group':
          return html`<ui-menu-group part="group" aria-label=${ifDefined(node.labelled ? undefined : node.label || undefined)}>${node.labelled ? html`<ui-menu-group-label class="group-label" part="label">${node.label}</ui-menu-group-label>` : nothing}${this.#renderNodes(node.items, gap)}</ui-menu-group>`;
        case 'radio-group':
          return html`<ui-menu-radio-group part="group" name=${node.key} value=${ifDefined(node.value || undefined)} aria-label=${ifDefined(node.labelled ? undefined : node.label || undefined)} @valuechange=${(e: Event) => this.#onValueChange(node, e)}>${node.labelled ? html`<ui-menu-group-label class="group-label" part="label">${node.label}</ui-menu-group-label>` : nothing}${this.#renderNodes(node.items, gap)}</ui-menu-radio-group>`;
        case 'submenu': {
          const t = node.trigger;
          return html`<ui-menu-sub data-key=${node.key} @openchange=${(e: Event) => this.#onSubOpenChange(node, e)}>
            <ui-menu-sub-trigger class="item" part="item" data-key=${node.key} data-source=${ifDefined(t.source?.id || undefined)} data-variant=${t.variant} label=${t.text} aria-label=${t.text} aria-description=${ifDefined(t.description || undefined)} ?disabled=${node.disabled}>${this.#rowBody(t)}<span class="arrow" part="indicator" aria-hidden="true"></span></ui-menu-sub-trigger>
            <ui-menu-sub-content part="submenu" data-source=${ifDefined(node.contentSource?.id || undefined)} data-size=${node.size} side-offset=${gap} collision-padding=${gap}>${this.#renderNodes(node.items, gap)}</ui-menu-sub-content>
          </ui-menu-sub>`;
        }
      }
    });
  }

  override render() {
    const menu = this.#menu;
    const gap = this.#gap();
    const side = menu.side ?? this.side;
    const align = menu.align ?? this.align;
    const size = menu.size ?? this.size;
    const loop = menu.loop ?? this.loop;
    const name = menu.label || this.label || this.triggerText;
    return html`<ui-menu modal="false" loop=${String(loop)} @openchange=${this.#onOpenChange}>
      <ui-menu-trigger ?disabled=${this.blocked}><span class="trigger" part="trigger" @click=${this.#onTriggerClick}><slot></slot></span></ui-menu-trigger>
      <ui-menu-content part="content" data-source=${ifDefined(this.content?.id || undefined)} side=${side} align=${align} side-offset=${gap} collision-padding=${gap} final-focus="none" data-size=${size} aria-label=${name}>
        ${menu.header.length ? html`<div class="section" part="header">${menu.header}</div>` : nothing}
        ${this.#renderNodes(menu.items, gap)}
        ${menu.footer.length ? html`<div class="section" part="footer">${menu.footer}</div>` : nothing}
      </ui-menu-content>
    </ui-menu>`;
  }
}

/**
 * Carries a sub menu: an `sp-dropdown-menu-sub-trigger` row and the `sp-dropdown-menu-sub-content` it
 * opens. It draws nothing. `open` shows the live state and opens the sub menu when set while its parent is
 * open. Setting it fires no event.
 *
 * @attr open - Whether the sub menu is showing.
 * @attr disabled - The row stays discoverable but cannot open the sub menu.
 */
export class SpDropdownMenuSub extends SpDropdownMenuCarrier {
  get open() { return this.flag('open'); }
  set open(next: boolean) { this.setFlag('open', next); }
  get disabled() { return this.flag('disabled'); }
  set disabled(next: boolean) { this.setFlag('disabled', next); }
  /** The row that opens this sub menu. */
  get trigger() { return this.querySelector(':scope > sp-dropdown-menu-sub-trigger'); }
  /** The popup carrier of this sub menu. */
  get content() { return this.querySelector(':scope > sp-dropdown-menu-sub-content'); }
  /** Opens the sub menu and focuses its first or last row. Does nothing unless its parent popup is open. */
  async show(edge: 'first' | 'last' = 'first') { this.owner?.showSub(this, edge); }
  /** Closes this sub menu and every sub menu inside it. */
  hide(restoreFocus = true) { this.owner?.hideSub(this, restoreFocus); }
  /** Closes the whole menu. */
  closeAll(restoreFocus = true) { this.owner?.closeAll(restoreFocus); }
}
