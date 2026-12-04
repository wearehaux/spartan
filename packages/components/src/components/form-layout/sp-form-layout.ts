import { LitElement, html, type PropertyValues } from 'lit';
import { formLayoutStyles } from './sp-form-layout.styles.js';

export type FormLayoutDirtyDetail = { dirty: boolean };

/**
 * Settings-style form page: a column of `sp-form-section` elements and a footer action bar. With `save-bar`
 * the footer becomes a sticky bar that slides up once the form is edited and hides again after a reset or
 * when you set `dirty` back to false (for example after a successful save).
 *
 * Put the layout inside a `<form>` or a `<form>` inside the layout. Editing tracks the composed `input` and
 * `change` events that every Spartan control dispatches, and a form `reset` clears the dirty state.
 *
 * @slot - `sp-form-section` elements, or any content.
 * @slot status - Text for the footer, for example "You have unsaved changes". Announced politely.
 * @slot actions - Footer buttons, for example Cancel and Save.
 * @fires sp-dirty-change - When an edit or a reset changes `dirty`. `detail.dirty` holds the new value.
 * @csspart root - The layout column.
 * @csspart sections - The wrapper around the sections.
 * @csspart footer - The footer bar.
 * @csspart status - The status text.
 * @csspart actions - The action buttons.
 */
export class SpFormLayout extends LitElement {
  static override styles = formLayoutStyles;
  static override properties = {
    saveBar: { type: Boolean, attribute: 'save-bar', reflect: true },
    dirty: { type: Boolean, reflect: true },
    _ready: { state: true },
  };
  /** The footer is a sticky bar that appears only while `dirty`. */
  declare saveBar: boolean;
  /** Whether the form was edited since it loaded, was reset or was marked clean. Set it to false after saving. */
  declare dirty: boolean;
  declare protected _ready: boolean;
  #form: HTMLFormElement | null = null;
  #restoreFocus = false;

  constructor() {
    super();
    this.saveBar = false; this.dirty = false; this._ready = false;
    this.addEventListener('input', this.#onEdit);
    this.addEventListener('change', this.#onEdit);
    this.addEventListener('reset', this.#onReset);
  }

  override connectedCallback() {
    super.connectedCallback();
    // A reset on an ancestor form does not reach the layout, so listen there as well.
    this.#form = this.closest('form');
    this.#form?.addEventListener('reset', this.#onReset);
  }
  override disconnectedCallback() { this.#form?.removeEventListener('reset', this.#onReset); this.#form = null; super.disconnectedCallback(); }
  protected override firstUpdated() { requestAnimationFrame(() => requestAnimationFrame(() => { this._ready = true; })); }
  protected override willUpdate(changed: PropertyValues<this>) {
    // An inert footer cannot keep focus. When the bar hides with focus inside, move focus to the layout.
    if (changed.has('dirty') && !this.dirty && this.saveBar) { const active = this.#deepActive(); this.#restoreFocus = !!active && this.#inFooter(active); }
  }
  protected override updated() {
    if (!this.#restoreFocus) return;
    this.#restoreFocus = false; this.renderRoot.querySelector<HTMLElement>('.root')?.focus({ preventScroll: true });
  }

  #deepActive(): Element | null { let el = document.activeElement; while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement; return el; }
  #inFooter(el: Element) {
    const footer = [...this.children].filter(child => ['actions', 'status'].includes(child.getAttribute('slot') ?? ''));
    for (let node: Node | null = el; node; node = node.parentNode ?? (node instanceof ShadowRoot ? node.host : null)) if (footer.includes(node as Element)) return true;
    return false;
  }

  #onEdit = (event: Event) => {
    if (event.target === this || !(event.target instanceof Element) || this.#inFooter(event.target)) return;
    this.#setDirty(true);
  };
  #onReset = () => { queueMicrotask(() => this.#setDirty(false)); };
  #setDirty(dirty: boolean) {
    if (this.dirty === dirty) return;
    this.dirty = dirty;
    this.dispatchEvent(new CustomEvent<FormLayoutDirtyDetail>('sp-dirty-change', { detail: { dirty }, bubbles: true, composed: true }));
  }
  #hasSlot(name: string) { return [...this.children].some(el => el.getAttribute('slot') === name); }
  #onSlotChange = () => this.requestUpdate();

  override render() {
    const hasFooter = this.#hasSlot('actions') || this.#hasSlot('status');
    const open = !this.saveBar || this.dirty;
    return html`<div class="root" part="root" tabindex="-1" ?data-ready=${this._ready}>
      <div class="sections" part="sections"><slot @slotchange=${this.#onSlotChange}></slot></div>
      <div class="footer" part="footer" ?hidden=${!hasFooter} ?data-save-bar=${this.saveBar} ?data-open=${open} ?inert=${!open}>
        <div class="status" part="status" role="status"><slot name="status" @slotchange=${this.#onSlotChange}></slot></div>
        <div class="actions" part="actions"><slot name="actions" @slotchange=${this.#onSlotChange}></slot></div>
      </div>
    </div>`;
  }
}

declare global { interface HTMLElementTagNameMap { 'sp-form-layout': SpFormLayout; } }
