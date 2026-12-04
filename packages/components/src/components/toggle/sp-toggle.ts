import { LitElement, html, nothing, type PropertyValues } from 'lit';
import { toggleStyles } from './sp-toggle.styles.js';
import { inBrowser } from '../shared/ui-sdk.js';

if (inBrowser) void import('@ui-sdk/web/toggle');

export type ToggleVariant = 'ghost' | 'outline';
export type ToggleSize = 'sm' | 'md' | 'lg';

/** The ui-sdk toggle that owns press, keyboard and `aria-pressed` state. */
type ToggleElement = HTMLElement & { pressed: boolean };
type PressedChange = CustomEvent<{ value: boolean; reason: string; event?: Event }>;

/** True for a node that renders something: an element, or text with a visible character. */
const hasContent = (nodes: Node[]) => nodes.some(node => node.nodeType === Node.ELEMENT_NODE || !!node.textContent?.trim());

/**
 * A two-state pressed button, not a switch. It renders a native `<button>` with `aria-pressed`, wrapped in
 * ui-sdk's `<ui-toggle>`, in its shadow root, so Enter and Space toggle it and the control keeps a button's
 * role and focus behavior. It is form associated: it submits `name=value` while pressed and nothing otherwise.
 *
 * State is controlled by the host. `pressed` reads and sets it, and setting it fires no event, like a native
 * input's `checked`. A user press updates `pressed`, then fires one `input` and one `change` event (both bubble
 * and are composed); read the new state from `event.target.pressed`. As with a native checkbox, a click
 * listener further up the tree can still call `preventDefault()` on the originating click to cancel the press:
 * the state rolls back and no event fires. A form reset restores the initial `pressed` state.
 *
 * An icon-only toggle (`icon-only`) shows just the `start` slot as a square. An icon has no text, so it needs a
 * `label`; without one the control falls back to default-slot text, and warns when it has no name at all.
 * Keep the name the same in both states: `aria-pressed` announces the state.
 *
 * Size names follow the Button tiers: `sm` is Small, `md` is Base, `lg` is one spacing step larger. Density modes
 * scale each. The Style collection owns the corner radius, and layout follows the inherited `dir`. Controls
 * smaller than 44 px keep a 44 px hit area.
 *
 * @slot - Label text. Hidden in icon-only mode.
 * @slot start - Icon before the label, or the only visible content in icon-only mode.
 * @csspart button - The native button element.
 * @csspart icon - The icon wrapper.
 * @csspart label - The label wrapper.
 * @fires input - A user press changed `pressed`. Bubbles and is composed.
 * @fires change - A user press changed `pressed`, after `input`. Bubbles and is composed.
 */
export class SpToggle extends LitElement {
  static override styles = toggleStyles;
  static formAssociated = true;
  static override shadowRootOptions: ShadowRootInit = { ...LitElement.shadowRootOptions, delegatesFocus: true };
  static override properties = {
    pressed: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    name: { reflect: true },
    value: { reflect: true },
    variant: { reflect: true },
    size: { reflect: true },
    iconOnly: { type: Boolean, attribute: 'icon-only', reflect: true },
    label: { reflect: true },
  };

  /** Whether the toggle is on. Submits `value` while true. */
  declare pressed: boolean;
  /** Prevents interaction and removes the control from the tab order. */
  declare disabled: boolean;
  /** Form field name. The field is submitted only while pressed. */
  declare name: string;
  /** Form value submitted while pressed. */
  declare value: string;
  /** `ghost` is flat until hovered; `outline` keeps a visible boundary. */
  declare variant: ToggleVariant;
  /** Control height, padding, type and icon size. Density modes scale each. */
  declare size: ToggleSize;
  /** Shows only the `start` slot, as a square. Requires `label`. */
  declare iconOnly: boolean;
  /** Accessible name. Required in icon-only mode; otherwise it overrides the visible text as the name. */
  declare label: string;

  readonly #internals: ElementInternals;
  #default = false;
  #seen = false;
  #formDisabled = false;
  #warned = false;
  #observer: MutationObserver | undefined;

  constructor() {
    super();
    this.#internals = this.attachInternals();
    this.pressed = false;
    this.disabled = false;
    this.name = '';
    this.value = 'on';
    this.variant = 'ghost';
    this.size = 'md';
    this.iconOnly = false;
    this.label = '';
    // A light-DOM <label for> forwards its click to the host. Let it finish, then toggle.
    this.addEventListener('click', event => {
      if (event.composedPath()[0] === this) this.#activateAfterClick(event);
    });
  }

  /** The form this control is associated with, if any. */
  get form(): HTMLFormElement | null { return this.#internals.form; }

  get #disabled() { return this.disabled || this.#formDisabled; }
  get #toggle() { return this.renderRoot?.querySelector<ToggleElement>('ui-toggle') ?? null; }
  get #button() { return this.renderRoot?.querySelector<HTMLButtonElement>('button') ?? null; }

  /** Presses the control as a user would, including events. Does nothing while disabled. */
  override click() { if (!this.#disabled) this.#button?.click(); }

  formDisabledCallback(disabled: boolean) { this.#formDisabled = disabled; queueMicrotask(() => this.requestUpdate()); }
  formResetCallback() { this.pressed = this.#default; }
  formStateRestoreCallback(state: string | File | FormData | null) { if (typeof state === 'string') this.pressed = state === 'true'; }

  override connectedCallback() {
    super.connectedCallback();
    // Default-slot text names an icon-only toggle, so text edits must refresh the name.
    this.#observer ??= new MutationObserver(() => this.requestUpdate());
    this.#observer.observe(this, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['slot'] });
  }

  override disconnectedCallback() { this.#observer?.disconnect(); super.disconnectedCallback(); }

  protected override async getUpdateComplete(): Promise<boolean> {
    // Include a render queued by formDisabledCallback during the first render.
    let done = await super.getUpdateComplete(); while (this.isUpdatePending) done = await super.getUpdateComplete(); return done;
  }

  protected override willUpdate() {
    // The first value, from the attribute or a property set before connection, is what a form reset restores.
    if (!this.#seen) { this.#seen = true; this.#default = this.pressed; }
  }

  protected override updated(_changed: PropertyValues<this>) {
    const toggle = this.#toggle;
    if (toggle && toggle.pressed !== this.pressed) toggle.pressed = this.pressed;
    this.#internals.setFormValue(!this.#disabled && this.pressed ? String(this.value ?? 'on') : null, String(this.pressed));
    if (this.iconOnly && !this.#name() && !this.#warned) {
      this.#warned = true;
      console.warn('<sp-toggle icon-only> needs a `label` attribute so it has an accessible name.', this);
    }
  }

  /** The accessible name: `label`, else the default-slot text, which is also the visible text. */
  #name() {
    const label = (this.label ?? '').trim();
    if (label) return label;
    if (!this.iconOnly) return '';
    return [...this.childNodes].filter(node => !(node instanceof Element && node.hasAttribute('slot')))
      .map(node => node.textContent ?? '').join(' ').replace(/\s+/g, ' ').trim();
  }

  /** A user activation: update state, then announce it with one input/change pair. */
  #commit(next: boolean, cause?: Event) {
    if (this.#disabled) return;
    const old = this.pressed;
    this.pressed = next;
    const announce = () => {
      this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    };
    if (!cause) { announce(); return; }
    // Like a native control, a click changes state at once, but a listener further up the tree can still
    // cancel it. ui-sdk has already canceled the click itself, so only a later preventDefault() call counts.
    // Roll back silently then; otherwise announce. The state settles when the click reaches the window, so
    // events fire before click() returns; the timer covers a click whose propagation was stopped.
    let canceled = false, settled = false;
    const preventDefault = cause.preventDefault;
    cause.preventDefault = () => { canceled = true; preventDefault.call(cause); };
    const settle = () => {
      if (settled) return; settled = true;
      window.removeEventListener('click', settle);
      if (!canceled) { announce(); return; }
      this.pressed = old;
    };
    window.addEventListener('click', settle);
    setTimeout(settle, 0);
  }

  #activateAfterClick(event: Event) {
    setTimeout(() => { if (!event.defaultPrevented && !this.#disabled && this.isConnected) this.#commit(!this.pressed); }, 0);
  }

  // The toggle stays controlled by the host, which owns the form value.
  #onPressedChange = (event: Event) => {
    const { value, event: cause } = (event as PressedChange).detail;
    event.preventDefault();
    if (this.#disabled) return;
    this.#commit(value === true, cause?.type === 'click' ? cause : undefined);
  };

  #onSlotChange(event: Event) {
    const slot = event.target as HTMLSlotElement;
    slot.parentElement!.classList.toggle('has-content', hasContent(slot.assignedNodes({ flatten: true })));
    this.requestUpdate();
  }

  override render() {
    const name = this.#name();
    const disabled = this.#disabled;
    return html`<ui-toggle .pressed=${this.pressed} ?disabled=${disabled} @pressedchange=${this.#onPressedChange}><button part="button" type="button" aria-label=${name || nothing} ?disabled=${disabled}>
      <span class="icon" part="icon" aria-hidden="true"><slot name="start" @slotchange=${this.#onSlotChange}></slot></span>
      <span class="label" part="label"><slot @slotchange=${this.#onSlotChange}></slot></span>
    </button></ui-toggle>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-toggle': SpToggle;
  }
}
