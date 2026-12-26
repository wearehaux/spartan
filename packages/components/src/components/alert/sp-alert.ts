import { LitElement, html, nothing, svg } from 'lit';
import { alertStyles } from './sp-alert.styles.js';

export type AlertTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';
export type AlertVariant = 'soft' | 'outline' | 'solid';
/** `auto` picks `alert` for the danger tone and `status` for every other tone. */
export type AlertRole = 'auto' | 'alert' | 'status' | 'none';

const glyphs = {
  info: svg`<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>`,
  success: svg`<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.8 2.8L16 9.8"/>`,
  warning: svg`<path d="M12 4 3.5 19h17L12 4Z"/><path d="M12 10v4"/><path d="M12 16.5h.01"/>`,
  danger: svg`<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5"/><path d="M12 16h.01"/>`,
} as const;

const toneNames = { info: 'Information', success: 'Success', warning: 'Warning', danger: 'Error' } as const;

// True once the page has loaded and painted. Alerts that are part of the first page render rest in place;
// an alert added or reopened after that plays a short enter so the change is noticed.
let pageSettled = false;
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const settle = () => requestAnimationFrame(() => requestAnimationFrame(() => { pageSettled = true; }));
  if (document.readyState === 'complete') settle();
  else window.addEventListener('load', settle, { once: true });
}

/**
 * An inline message that keeps a status in view: an optional icon, a title, a description, actions,
 * and an optional dismiss button. Use it for page or section level notices; it is not a toast.
 *
 * `tone` carries the meaning and `variant` the treatment (soft tint, outline, or solid fill). The
 * tone is never signalled by color alone: every tone but `neutral` shows a default glyph that is
 * announced with a text name, and the title and description carry the message.
 *
 * Announcement: the inner container gets `role="alert"` for the danger tone and `role="status"`
 * for the others, so only urgent notices interrupt a screen reader. Override with `alertRole`.
 * Live regions announce content that changes after the element is in the page.
 *
 * Motion: an alert that is part of the first page render appears at rest. One added to the page after it
 * loaded, or reopened by setting `open`, fades in with a short downward settle. Reduced motion keeps the
 * fade only. Dismissing hides it at once.
 *
 * Layout adapts to content: the actions sit at the end of the row, and wrap below the text when the
 * alert is narrow or the text is long. Spacing, type, radius and colors come from generated Spartan
 * tokens, so Style, Appearance, Contrast, Hue, Density and a nested or inherited `dir` all apply.
 *
 * @slot icon - Replaces the default tone glyph. Mark a slotted `<svg>` `aria-hidden`.
 * @slot title - Short heading. Hidden when empty.
 * @slot - Description. Hidden when empty.
 * @slot actions - Buttons or links at the end of the alert, or below the text when narrow. Hidden when empty.
 * @fires dismiss - Fired when the dismiss button is activated. Bubbles, is composed, and is cancelable: call `preventDefault()` to keep the alert open. Otherwise `open` becomes false and the alert is hidden. The `detail` is empty.
 * @csspart base - The container that carries the live-region role.
 * @csspart icon - The wrapper around the icon slot.
 * @csspart content - The wrapper around title and description.
 * @csspart title - The wrapper around the title slot.
 * @csspart description - The wrapper around the default slot.
 * @csspart actions - The wrapper around the actions slot.
 * @csspart dismiss - The dismiss button.
 */
export class SpAlert extends LitElement {
  static override styles = alertStyles;

  static override properties = {
    tone: { reflect: true },
    variant: { reflect: true },
    dismissible: { type: Boolean, reflect: true },
    open: { type: Boolean, reflect: true },
    alertRole: { attribute: 'alert-role', reflect: true },
    noIcon: { type: Boolean, attribute: 'no-icon', reflect: true },
    toneLabel: { attribute: 'tone-label' },
    dismissLabel: { attribute: 'dismiss-label' },
    _hasIcon: { state: true },
    _hasTitle: { state: true },
    _hasDescription: { state: true },
    _hasActions: { state: true },
  };

  /** Meaning of the alert. `neutral` has no default glyph; the others show one. */
  declare tone: AlertTone;
  /** Treatment: a tinted surface, a bordered transparent surface, or a filled surface. */
  declare variant: AlertVariant;
  /** Shows a dismiss button. Activating it fires `dismiss` and then closes the alert. */
  declare dismissible: boolean;
  /** Whether the alert is shown. Defaults to true, so hide it with the property (`.open=${false}`) or by removing the `open` attribute after it connects; an absent attribute at parse time cannot be told apart from the default. */
  declare open: boolean;
  /** Live-region role of the container. `auto` is `alert` for danger and `status` otherwise; `none` removes the role. */
  declare alertRole: AlertRole;
  /** Hides the default tone glyph. A slotted `icon` is still shown. */
  declare noIcon: boolean;
  /** Text name of the default glyph for assistive technology. Defaults to the tone name in English. */
  declare toneLabel: string;
  /** Accessible name of the dismiss button. Defaults to "Dismiss". */
  declare dismissLabel: string;

  declare _hasIcon: boolean;
  declare _hasTitle: boolean;
  declare _hasDescription: boolean;
  declare _hasActions: boolean;

  #enter = false;

  constructor() {
    super();
    this.tone = 'neutral';
    this.variant = 'soft';
    this.dismissible = false;
    this.open = true;
    this.alertRole = 'auto';
    this.noIcon = false;
    this.toneLabel = '';
    this.dismissLabel = 'Dismiss';
    this._hasIcon = false;
    this._hasTitle = false;
    this._hasDescription = false;
    this._hasActions = false;
  }

  override connectedCallback() {
    super.connectedCallback();
    if (pageSettled && this.open) this.#enter = true;
  }

  protected override willUpdate(changed: Map<PropertyKey, unknown>) {
    // Reopened after the first render: play the enter again.
    if (changed.has('open') && this.open && changed.get('open') === false && this.hasUpdated) this.#enter = true;
  }

  protected override updated() {
    if (!this.#enter) return;
    this.#enter = false;
    const base = this.renderRoot.querySelector<HTMLElement>('.base');
    if (!base) return;
    base.toggleAttribute('data-entering', true);
    const done = () => base.removeAttribute('data-entering');
    base.addEventListener('animationend', done, { once: true });
    base.addEventListener('animationcancel', done, { once: true });
  }

  get #role(): string | typeof nothing {
    if (this.alertRole === 'none') return nothing;
    if (this.alertRole === 'alert' || this.alertRole === 'status') return this.alertRole;
    return this.tone === 'danger' ? 'alert' : 'status';
  }

  get #glyph() {
    if (this.noIcon || this.tone === 'neutral') return nothing;
    const label = this.toneLabel.trim() || toneNames[this.tone as keyof typeof toneNames] || '';
    return html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" role=${label ? 'img' : nothing} aria-label=${label || nothing} aria-hidden=${label ? nothing : 'true'}>${glyphs[this.tone as keyof typeof glyphs]}</svg>`;
  }

  override render() {
    const glyph = this.#glyph;
    const showIcon = this._hasIcon || glyph !== nothing;
    return html`<div class="base" part="base" role=${this.#role} ?hidden=${!this.open}>
      <span class=${showIcon ? 'icon has-content' : 'icon'} part="icon"><slot name="icon" @slotchange=${this.#iconChange}>${glyph}</slot></span>
      <div class="main">
        <div class="content" part="content">
          <div class=${this._hasTitle ? 'title has-content' : 'title'} part="title"><slot name="title" @slotchange=${this.#titleChange}></slot></div>
          <div class=${this._hasDescription ? 'description has-content' : 'description'} part="description"><slot @slotchange=${this.#descriptionChange}></slot></div>
        </div>
        <div class=${this._hasActions ? 'actions has-content' : 'actions'} part="actions"><slot name="actions" @slotchange=${this.#actionsChange}></slot></div>
      </div>
      ${this.dismissible
        ? html`<button class="dismiss" part="dismiss" type="button" aria-label=${this.dismissLabel.trim() || 'Dismiss'} @click=${this.#dismiss}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
          </button>`
        : nothing}
    </div>`;
  }

  #iconChange = (event: Event) => {
    this._hasIcon = (event.target as HTMLSlotElement).assignedNodes().length > 0;
  };

  #titleChange = (event: Event) => {
    this._hasTitle = hasContent(event.target as HTMLSlotElement);
  };

  #descriptionChange = (event: Event) => {
    this._hasDescription = hasContent(event.target as HTMLSlotElement);
  };

  #actionsChange = (event: Event) => {
    this._hasActions = hasContent(event.target as HTMLSlotElement);
  };

  #dismiss = () => {
    const proceed = this.dispatchEvent(new CustomEvent('dismiss', { bubbles: true, composed: true, cancelable: true }));
    if (proceed) this.open = false;
  };
}

// Whitespace-only text between tags does not count as content.
function hasContent(slot: HTMLSlotElement): boolean {
  return slot.assignedNodes().some(node => node.nodeType !== Node.TEXT_NODE || (node.textContent ?? '').trim() !== '');
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-alert': SpAlert;
  }
}
