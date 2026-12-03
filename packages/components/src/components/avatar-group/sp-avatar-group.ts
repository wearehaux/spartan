import { LitElement, html, nothing } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { avatarGroupStyles } from './sp-avatar-group.styles.js';
import type { AvatarShape, AvatarSize, AvatarStatus, SpAvatar } from '../avatar/sp-avatar.js';
import '../avatar/define.js';

export type AvatarGroupSize = AvatarSize;
export type AvatarGroupShape = AvatarShape;
export type AvatarGroupSpacing = 'tight' | 'default' | 'loose';
export type AvatarGroupStackOrder = 'last-on-top' | 'first-on-top';

/** One person for the `items` property. It maps onto the props of sp-avatar. */
export interface AvatarGroupItem {
  name: string;
  src?: string;
  alt?: string;
  status?: AvatarStatus;
  statusLabel?: string;
}

/** Detail of `sp-avatar-group-overflow`: how many people are hidden, and who they are. */
export interface AvatarGroupOverflowDetail {
  count: number;
  items: AvatarGroupItem[];
}

const STATUS_TEXT: Record<AvatarStatus, string> = { online: 'Online', away: 'Away', busy: 'Busy', offline: 'Offline' };

const describe = (name: string, alt: string | undefined, status: AvatarStatus | undefined, statusLabel: string | undefined) => {
  const base = (alt ?? '').trim() || name.trim();
  if (!base) return '';
  return status ? `${base} (${statusLabel || STATUS_TEXT[status]})` : base;
};

/**
 * A row of overlapping avatars for the people attached to something: collaborators on a document,
 * assignees, team members, viewers. Fill it with slotted `sp-avatar` elements, or pass `items`.
 *
 * `max` is the number of avatars shown. When more exist, the rest are hidden and an overflow avatar shows
 * `+N`. The group sets `size` on the slotted `sp-avatar` elements that still have the default size or a
 * size it applied before, and leaves an explicit different size alone. It hides the extras with the
 * `hidden` attribute and keeps counting when children are added or removed.
 *
 * Avatars are images, so the group renders a visually hidden summary ("Ada, Grace and 3 more") and hides
 * the visual stack from assistive technology. When a slotted child is not a plain `sp-avatar` (for
 * example an avatar wrapped in a link), the stack stays exposed and the summary is omitted so that nothing
 * is announced twice. Set `label` so the group has an accessible name.
 *
 * @slot - `sp-avatar` elements. Extra children beyond `max` are hidden.
 * @slot overflow - Replaces the default `+N` avatar. Shown only while some avatars are hidden.
 * @csspart group - The role="group" container.
 * @csspart stack - The row that holds the avatars.
 * @csspart avatar - Each sp-avatar rendered from `items`.
 * @csspart overflow - The wrapper around the overflow avatar or button.
 * @csspart overflow-avatar - The default `+N` sp-avatar.
 * @csspart overflow-button - The button, rendered when `interactive-overflow` is set.
 * @csspart summary - The visually hidden text summary.
 * @fires sp-avatar-group-overflow - The interactive overflow button was activated. Detail: `{ count, items }`.
 * @cssprop --avatar-group-ring-color - Ring color. Defaults to the default surface color; set it when the
 *   group sits on another surface.
 */
export class SpAvatarGroup extends LitElement {
  static override styles = avatarGroupStyles;

  static override properties = {
    size: { reflect: true },
    spacing: { reflect: true },
    stackOrder: { attribute: 'stack-order', reflect: true },
    max: { type: Number },
    items: { attribute: false },
    shape: { reflect: true },
    label: {},
    summary: {},
    overflowLabel: { attribute: 'overflow-label' },
    interactiveOverflow: { attribute: 'interactive-overflow', type: Boolean, reflect: true },
  };

  /** Avatar size: sm 32, md 40, lg 48, xl 64 px. Applied to slotted avatars that did not choose another size. */
  declare size: AvatarGroupSize;
  /** How much avatars overlap: `tight` 40 percent of the size, `default` 25 percent, `loose` 10 percent. */
  declare spacing: AvatarGroupSpacing;
  /** Which avatar sits on top where two overlap. `last-on-top` is the natural paint order. */
  declare stackOrder: AvatarGroupStackOrder;
  /** Number of avatars to show. `0` shows all. The overflow avatar is extra, not counted. */
  declare max: number;
  /** People to render from data instead of (or before) slotted avatars. */
  declare items: AvatarGroupItem[];
  /** Shape of avatars rendered from `items` and of the overflow avatar. Slotted avatars keep their own `shape`. */
  declare shape: AvatarGroupShape;
  /** Accessible name of the group, for example "Collaborators". */
  declare label: string;
  /** Replaces the generated summary text. Use it to localize. */
  declare summary: string;
  /** Accessible name of the overflow avatar and button. `{count}` is replaced with the hidden number. */
  declare overflowLabel: string;
  /** Renders the overflow avatar as a button that fires `sp-avatar-group-overflow`. */
  declare interactiveOverflow: boolean;

  #observer: MutationObserver | undefined;
  readonly #hiddenByGroup = new WeakSet<Element>();
  readonly #appliedSize = new WeakMap<Element, string>();
  #shownItems: AvatarGroupItem[] = [];
  #hiddenItems: AvatarGroupItem[] = [];
  #labels: string[] = [];
  #overflowCount = 0;
  #plain = true;
  #total = 0;
  #signature = '';

  constructor() {
    super();
    this.size = 'md';
    this.spacing = 'default';
    this.stackOrder = 'last-on-top';
    this.max = 0;
    this.items = [];
    this.shape = 'circle';
    this.label = '';
    this.summary = '';
    this.overflowLabel = 'and {count} more';
    this.interactiveOverflow = false;
  }

  /** Read-only: how many people are currently hidden behind the overflow avatar. */
  get overflowCount() {
    return this.#overflowCount;
  }

  override connectedCallback() {
    super.connectedCallback();
    // Names, alt text and status of slotted avatars feed the summary; `hidden` is the author's own switch.
    this.#observer = new MutationObserver(this.#onMutation);
    this.#observer.observe(this, { attributes: true, subtree: true, attributeFilter: ['name', 'alt', 'status', 'status-label', 'hidden'] });
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#observer?.disconnect();
    this.#observer = undefined;
  }

  protected override willUpdate() {
    this.#sync();
  }

  protected override render() {
    const overflow = this.#overflowCount;
    const plain = this.#plain;
    return html`<div class="group" part="group" role="group" aria-label=${ifDefined(this.label || undefined)}>
      ${plain ? html`<span class="sr" part="summary">${this.#summaryText()}</span>` : nothing}
      <div class="stack" part="stack" aria-hidden=${ifDefined(plain ? 'true' : undefined)}>
        ${this.#shownItems.map((item, index) => this.#renderItem(item, index))}
        <slot @slotchange=${this.#onSlotChange}></slot>
      </div>
      ${overflow > 0 ? this.#renderOverflow(overflow) : nothing}
    </div>`;
  }

  #renderItem(item: AvatarGroupItem, index: number) {
    return html`<sp-avatar
      class="avatar item"
      part="avatar"
      size=${this.size}
      shape=${this.shape}
      name=${item.name}
      src=${ifDefined(item.src)}
      alt=${ifDefined(item.alt)}
      status=${ifDefined(item.status)}
      status-label=${ifDefined(item.statusLabel)}
      style=${`--_ag-z:${this.#zIndex(index)}`}
    ></sp-avatar>`;
  }

  #renderOverflow(count: number) {
    const name = this.overflowLabel.replace('{count}', String(count));
    const text = count > 99 ? '99+' : `+${count}`;
    // The visible text is decorative: the button or the avatar carries the accessible name. With the stack
    // hidden from assistive technology, the summary already says "and N more", so the avatar is hidden too.
    const hideAvatar = this.#plain || this.interactiveOverflow;
    const content = html`<slot name="overflow"
      ><sp-avatar
        class="avatar"
        part="overflow-avatar"
        size=${this.size}
        shape=${this.shape}
        alt=${name}
        aria-hidden=${ifDefined(hideAvatar ? 'true' : undefined)}
        ><span class="overflow-text">${text}</span></sp-avatar
      ></slot
    >`;
    return html`<span class="overflow" part="overflow" style=${`--_ag-z:${this.#zIndex(this.#total - 1)}`}
      >${this.interactiveOverflow
        ? html`<button class="overflow-button" part="overflow-button" type="button" data-shape=${this.shape} aria-label=${name} @click=${this.#onOverflowClick}>${content}</button>`
        : content}</span
    >`;
  }

  // Index 0 is the first avatar. With `last-on-top` later avatars paint above earlier ones, which is also the
  // natural DOM order; `first-on-top` reverses it without changing where anything sits.
  #zIndex(index: number) {
    return this.stackOrder === 'first-on-top' ? this.#total - index : index + 1;
  }

  /** Children that belong to the default slot. The overflow slot and other named slots are excluded. */
  #managed(): Element[] {
    return Array.from(this.children).filter(el => el.slot === '');
  }

  /**
   * Applies size, hides the extras beyond `max`, and records what the summary and the overflow need.
   * Returns true when something the render depends on changed. Safe to call from `willUpdate`.
   */
  #sync(): boolean {
    const max = Math.max(0, Math.floor(Number(this.max)) || 0);
    const items = Array.isArray(this.items) ? this.items : [];
    this.#shownItems = max ? items.slice(0, max) : items;
    this.#hiddenItems = max ? items.slice(max) : [];
    const room = max ? Math.max(0, max - this.#shownItems.length) : Number.POSITIVE_INFINITY;

    const managed = this.#managed();
    const visible: Element[] = [];
    const hidden: Element[] = [];
    for (const el of managed) {
      // Something the author hid on purpose is neither shown nor counted.
      if (el.hasAttribute('hidden') && !this.#hiddenByGroup.has(el)) continue;
      if (visible.length < room) {
        visible.push(el);
        if (this.#hiddenByGroup.delete(el)) el.removeAttribute('hidden');
      } else {
        hidden.push(el);
        if (!this.#hiddenByGroup.has(el)) {
          this.#hiddenByGroup.add(el);
          el.setAttribute('hidden', '');
        }
      }
    }

    this.#applySize(managed);
    this.#overflowCount = this.#hiddenItems.length + hidden.length;
    this.#total = this.#shownItems.length + visible.length + (this.#overflowCount > 0 ? 1 : 0);
    this.#plain = visible.every(el => el.localName === 'sp-avatar');

    visible.forEach((el, i) => (el as HTMLElement).style.setProperty('--_ag-z', String(this.#zIndex(this.#shownItems.length + i))));
    hidden.forEach(el => (el as HTMLElement).style.removeProperty('--_ag-z'));

    this.#labels = [
      ...this.#shownItems.map(item => describe(item.name, item.alt, item.status, item.statusLabel)),
      ...visible.map(el => this.#labelOf(el)),
    ].filter(Boolean);
    this.#hiddenItems = [...this.#hiddenItems, ...hidden.map(el => this.#itemOf(el))];

    const signature = [this.#plain, this.#overflowCount, this.#total, this.stackOrder, ...this.#labels].join('\u0001');
    const changed = signature !== this.#signature;
    this.#signature = signature;
    return changed;
  }

  // sp-avatar reflects its default size="md" after its first render, so an explicit "md" cannot be told
  // apart from the default. An avatar is inheritable when it has no size, the default size, or the size
  // this group applied earlier. Any other size is the author's choice and stays.
  #applySize(managed: Element[]) {
    for (const el of managed) {
      if (el.localName !== 'sp-avatar') continue;
      const current = el.getAttribute('size');
      const applied = this.#appliedSize.get(el);
      const inheritable = current === null || current === applied || (applied === undefined && current === 'md');
      if (!inheritable) continue;
      this.#appliedSize.set(el, this.size);
      if (current !== this.size) el.setAttribute('size', this.size);
    }
  }

  #labelOf(el: Element) {
    if (el.localName === 'sp-avatar') {
      const avatar = el as SpAvatar;
      return describe(avatar.name ?? '', avatar.alt, avatar.status, avatar.statusLabel);
    }
    return (el.getAttribute('aria-label') || el.textContent || '').trim();
  }

  #itemOf(el: Element): AvatarGroupItem {
    if (el.localName === 'sp-avatar') {
      const avatar = el as SpAvatar;
      const item: AvatarGroupItem = { name: avatar.name ?? '' };
      if (avatar.src) item.src = avatar.src;
      if (avatar.alt) item.alt = avatar.alt;
      if (avatar.status) item.status = avatar.status;
      if (avatar.statusLabel) item.statusLabel = avatar.statusLabel;
      return item;
    }
    return { name: this.#labelOf(el) };
  }

  /** "Ada, Grace and 3 more", or "Ada, Grace and Alan" when nothing is hidden. */
  #summaryText() {
    if (this.summary) return this.summary;
    const labels = this.#labels;
    const count = this.#overflowCount;
    // The interactive overflow button is its own tab stop with the text "and N more", so the summary stops
    // before it and the two read as one sentence.
    if (count > 0 && !this.interactiveOverflow) {
      const more = this.overflowLabel.replace('{count}', String(count));
      return labels.length ? `${labels.join(', ')} ${more}` : more;
    }
    if (count > 0 || labels.length < 2) return labels.join(', ');
    return `${labels.slice(0, -1).join(', ')} and ${labels[labels.length - 1]}`;
  }

  #settle() {
    if (this.#sync()) this.requestUpdate();
  }

  #onSlotChange = () => this.#settle();

  #onMutation = () => this.#settle();

  #onOverflowClick = () => {
    this.dispatchEvent(
      new CustomEvent<AvatarGroupOverflowDetail>('sp-avatar-group-overflow', {
        detail: { count: this.#overflowCount, items: this.#hiddenItems.map(item => ({ ...item })) },
        bubbles: true,
        composed: true,
      }),
    );
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-avatar-group': SpAvatarGroup;
  }
  interface HTMLElementEventMap {
    'sp-avatar-group-overflow': CustomEvent<AvatarGroupOverflowDetail>;
  }
}
