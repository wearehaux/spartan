import { LitElement, html, nothing, type PropertyValues } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { repeat } from 'lit/directives/repeat.js';
import '../../components/avatar/define.js';
import '../../components/badge/define.js';
import '../../components/button/define.js';
import '../../components/icon-button/define.js';
import '../../components/popover/define.js';
import '../../components/tabs/define.js';
import { notificationsStyles } from './sp-notifications.styles.js';
import { fullTime, icon, jsonArray, relativeTime, toTime, type TimeInput } from './collab.js';

export type NotificationsVariant = 'inline' | 'popover';
export type NotificationsTab = 'all' | 'mentions' | 'unread';
export type NotificationKind = 'comment' | 'mention' | 'invite' | 'assign' | 'update';
export type NotificationResponse = 'accepted' | 'declined';

/** The person behind a notification. */
export interface NotificationActor {
  name: string;
  /** Image URL. Initials show without it. */
  avatar?: string;
}

/** One notification. Give a list through `items`, or as a JSON `items` attribute. */
export interface NotificationItem {
  /** Unique and stable, reported in every event. */
  id: string;
  actor: NotificationActor;
  /** The verb phrase after the actor, for example `commented on` or `invited you to`. */
  action: string;
  /** What the action is about. With `href` it renders as a link and opening it marks the item read. */
  target?: { label: string; href?: string };
  /** A short excerpt shown under the sentence, such as the comment text. */
  excerpt?: string;
  /** A Date, epoch milliseconds, an ISO string, or an offset from now such as `-5m`. */
  time: TimeInput;
  read?: boolean;
  /** Lists the item under Mentions. A `mention` kind counts too. */
  mention?: boolean;
  /** `invite` shows Accept and Decline until `response` is set. */
  kind?: NotificationKind;
  response?: NotificationResponse;
}

export interface NotificationsReadDetail { ids: string[]; all: boolean }
export interface NotificationsRespondDetail { id: string; response: NotificationResponse; item: NotificationItem }
export interface NotificationsOpenDetail { id: string; item: NotificationItem; event: MouseEvent }
export interface NotificationsTabChangeDetail { tab: NotificationsTab }

const TABS: { value: NotificationsTab; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'mentions', label: 'Mentions' },
  { value: 'unread', label: 'Unread' },
];
const EMPTY: Record<NotificationsTab, [string, string]> = {
  all: ['You are all caught up', 'New activity on your projects shows up here.'],
  mentions: ['No mentions yet', 'When someone @mentions you, it shows up here.'],
  unread: ['Nothing unread', 'You have read every notification.'],
};

const isMention = (item: NotificationItem) => !!item.mention || item.kind === 'mention';

/**
 * A notifications inbox: All, Mentions and Unread tabs over a list of activity, each row with an avatar, a
 * sentence (actor, action, target link), a relative time and an unread dot. Invites carry Accept and Decline.
 * `variant="popover"` puts the same panel behind a bell icon button with an unread count.
 *
 * The element never fetches. It owns read and response state optimistically: marking read and responding
 * update `items` and fire a cancelable event first, so the app can veto or persist the change. `push(item)`
 * inserts a live arrival at the top, ticks the count and announces it politely.
 *
 * @fires sp-notifications-read - Items were marked read. `detail` is `{ ids, all }`. Cancelable.
 * @fires sp-notifications-respond - An invite was accepted or declined. `detail` is `{ id, response, item }`. Cancelable.
 * @fires sp-notifications-open - A target link was activated. `detail` is `{ id, item, event }`. Cancel it to stop navigation.
 * @fires sp-notifications-tab-change - A person chose a tab. `detail` is `{ tab }`.
 * @slot empty - Replaces the empty state text.
 * @slot footer - Content under the list, such as a "View all" link.
 * @csspart panel - The inbox surface.
 * @csspart header - Title row with the Mark all read action.
 * @csspart list - The list of notifications.
 * @csspart item - One notification row.
 * @csspart dot - The unread dot of a row.
 * @csspart trigger - The bell icon button, in the popover variant.
 * @csspart count - The unread count badge on the bell.
 */
export class SpNotifications extends LitElement {
  static override styles = notificationsStyles;

  static override properties = {
    items: { converter: jsonArray },
    variant: { reflect: true },
    tab: { reflect: true },
    label: { reflect: true },
    animated: { type: Boolean, reflect: true, attribute: 'animate' },
    open: { type: Boolean, reflect: true },
    locale: { reflect: true },
    now: { type: Number },
    headingLevel: { type: Number, attribute: 'heading-level' },
    _announcement: { state: true },
  };

  /** The notifications, newest first. */
  declare items: NotificationItem[];
  /** `inline` renders the panel in place; `popover` renders a bell button that opens it. */
  declare variant: NotificationsVariant;
  /** The selected tab. */
  declare tab: NotificationsTab;
  /** The panel title and the bell's accessible name. */
  declare label: string;
  /** Attribute `animate`. Plays the entrance (rows stagger in) when the element first renders. Off by default so pages load still. */
  declare animated: boolean;
  /** Popover variant: whether the panel is open. */
  declare open: boolean;
  /** BCP 47 locale for relative times. Defaults to the browser's. */
  declare locale: string | undefined;
  /** Fixed "now" in epoch milliseconds, for tests and screenshots. Times otherwise refresh every minute. */
  declare now: number | undefined;
  /** The `aria-level` of the panel title. */
  declare headingLevel: number;
  declare _announcement: string;

  #arrived = new Set<string>();
  #justRead = new Set<string>();
  #played = false;
  #tick: ReturnType<typeof setInterval> | undefined;
  #countFrom = -1;
  #countChanged = false;

  constructor() {
    super();
    this.items = [];
    this.variant = 'inline';
    this.tab = 'all';
    this.label = 'Notifications';
    this.animated = false;
    this.open = false;
    this.headingLevel = 2;
    this._announcement = '';
  }

  /** Unread notifications, across every tab. */
  get unreadCount() { return this.items.filter(item => !item.read).length; }

  override connectedCallback() {
    super.connectedCallback();
    this.#tick = setInterval(() => { if (this.now === undefined) this.requestUpdate(); }, 60_000);
  }

  override disconnectedCallback() {
    clearInterval(this.#tick);
    super.disconnectedCallback();
  }

  /** Inserts a live arrival at the top with an enter animation and a polite announcement. */
  push(item: NotificationItem) {
    this.#arrived.add(item.id);
    this.items = [item, ...this.items.filter(existing => existing.id !== item.id)];
    const target = item.target ? ` ${item.target.label}` : '';
    this.#announce(`New notification: ${item.actor.name} ${item.action}${target}.`);
  }

  /** Marks one notification read. Fires `sp-notifications-read`; returns false when it was canceled. */
  markRead(id: string) { return this.#markRead([id], false); }

  /** Marks every notification read. Fires `sp-notifications-read`; returns false when it was canceled. */
  markAllRead() {
    const ids = this.items.filter(item => !item.read).map(item => item.id);
    const done = this.#markRead(ids, true);
    if (done && ids.length) this.#announce('All notifications marked as read.');
    return done;
  }

  /** Replays the entrance stagger. */
  play() {
    this.#played = false;
    this.requestUpdate();
    this.#playEntrance(true);
  }

  #markRead(ids: string[], all: boolean) {
    if (!ids.length) return true;
    const ok = this.dispatchEvent(new CustomEvent<NotificationsReadDetail>('sp-notifications-read', { detail: { ids, all }, bubbles: true, composed: true, cancelable: true }));
    if (!ok) return false;
    const set = new Set(ids);
    for (const id of ids) this.#justRead.add(id);
    this.items = this.items.map(item => (set.has(item.id) ? { ...item, read: true } : item));
    return true;
  }

  #respond(item: NotificationItem, response: NotificationResponse) {
    const ok = this.dispatchEvent(new CustomEvent<NotificationsRespondDetail>('sp-notifications-respond', { detail: { id: item.id, response, item }, bubbles: true, composed: true, cancelable: true }));
    if (!ok) return;
    this.items = this.items.map(existing => (existing.id === item.id ? { ...existing, response, read: true } : existing));
    this.#announce(response === 'accepted' ? `Accepted. ${item.target?.label ?? ''}`.trim() : `Declined. ${item.target?.label ?? ''}`.trim());
    // The buttons are gone; keep focus in the row instead of dropping it to the page.
    void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLElement>(`[data-id="${CSS.escape(item.id)}"] .status`)?.focus());
  }

  #open(item: NotificationItem, event: MouseEvent) {
    const ok = this.dispatchEvent(new CustomEvent<NotificationsOpenDetail>('sp-notifications-open', { detail: { id: item.id, item, event }, bubbles: true, composed: true, cancelable: true }));
    if (!ok) event.preventDefault();
    if (!item.read) this.#markRead([item.id], false);
  }

  #onTab = (event: CustomEvent<{ value: string }>) => {
    event.stopPropagation();
    this.tab = event.detail.value as NotificationsTab;
    this.#justRead.clear();
    this.dispatchEvent(new CustomEvent<NotificationsTabChangeDetail>('sp-notifications-tab-change', { detail: { tab: this.tab }, bubbles: true, composed: true }));
  };

  #announce(text: string) {
    // Clearing first makes a repeated message speak again.
    this._announcement = '';
    requestAnimationFrame(() => { this._announcement = text; });
  }

  #playEntrance(force = false) {
    if ((!this.animated && !force) || this.#played) return;
    this.#played = true;
    this.toggleAttribute('data-entering', true);
    setTimeout(() => this.removeAttribute('data-entering'), 600);
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('items') && !Array.isArray(this.items)) this.items = [];
  }

  protected override firstUpdated() {
    this.#playEntrance();
  }

  protected override updated() {
    // An arrival animates once; later renders leave it in place.
    if (this.#arrived.size) requestAnimationFrame(() => setTimeout(() => this.#arrived.clear(), 450));
  }

  #visible(): NotificationItem[] {
    if (this.tab === 'unread') return this.items.filter(item => !item.read || this.#justRead.has(item.id));
    if (this.tab === 'mentions') return this.items.filter(isMention);
    return this.items;
  }

  #row(item: NotificationItem, index: number, now: number) {
    const time = toTime(item.time, now);
    const iso = new Date(time).toISOString();
    const invite = item.kind === 'invite';
    const sentence = html`<strong class="actor">${item.actor.name}</strong> ${item.action}${item.target
      ? html` ${item.target.href
        ? html`<a class="target" part="target" href=${item.target.href} @click=${(e: MouseEvent) => this.#open(item, e)}>${item.target.label}</a>`
        : html`<span class="target">${item.target.label}</span>`}`
      : nothing}`;
    return html`<li class="item" part="item" data-id=${item.id} ?data-unread=${!item.read} ?data-arrived=${this.#arrived.has(item.id)} style=${`--_i:${Math.min(index, 5)}`}>
      <div class="row">
        <sp-avatar class="avatar" size="md" name=${item.actor.name} src=${item.actor.avatar ?? ''} aria-hidden="true"></sp-avatar>
        <div class="body">
          <p class="sentence">${sentence}</p>
          ${item.excerpt ? html`<p class="excerpt">${item.excerpt}</p>` : nothing}
          <time class="time" datetime=${iso} title=${fullTime(time, this.locale)}>${relativeTime(time, now, this.locale)}</time>
          ${invite && !item.response
            ? html`<div class="actions">
                <sp-button class="hit" size="sm" @click=${() => this.#respond(item, 'accepted')}>Accept</sp-button>
                <sp-button class="hit" size="sm" variant="secondary" @click=${() => this.#respond(item, 'declined')}>Decline</sp-button>
              </div>`
            : item.response
              ? html`<p class="status" tabindex="-1" data-response=${item.response}>${icon(item.response === 'accepted' ? 'check' : 'x')}${item.response === 'accepted' ? 'Accepted' : 'Declined'}</p>`
              : nothing}
        </div>
        <div class="mark">
          <span class="dot" part="dot" aria-hidden="true"></span>
          ${item.read ? html`<span class="sr">Read</span>` : html`<button type="button" class="mark-read" aria-label=${`Mark as read: ${item.actor.name} ${item.action}${item.target ? ' ' + item.target.label : ''}`} @click=${() => this.markRead(item.id)}></button>`}
        </div>
      </div>
    </li>`;
  }

  #panel() {
    const now = this.now ?? Date.now();
    const unread = this.unreadCount;
    const visible = this.#visible();
    const [emptyTitle, emptyText] = EMPTY[this.tab] ?? EMPTY.all;
    const level = Math.min(6, Math.max(1, Math.floor(this.headingLevel) || 2));
    return html`<section class="panel" part="panel" aria-labelledby="title">
      <header class="header" part="header">
        <div class="heading">
          <span id="title" class="title" role="heading" aria-level=${level}>${this.label}</span>
          ${unread ? html`<sp-badge class="new" size="sm" variant="soft" tone="info">${unread} new</sp-badge>` : nothing}
        </div>
        <sp-button class="hit mark-all" size="sm" variant="ghost" ?disabled=${!unread} @click=${() => this.markAllRead()}>
          <span slot="start" class="start-icon">${icon('check-all')}</span>Mark all read
        </sp-button>
      </header>
      <sp-tabs class="tabs" size="sm" label=${`Filter ${this.label.toLowerCase()}`} .items=${TABS} value=${this.tab} @sp-change=${this.#onTab}>
        <span slot="tab-unread" class="tab-label">Unread${unread ? html`<span class="tab-count">${unread}</span>` : nothing}</span>
        <div slot=${`panel-${this.tab}`} class="tab-panel">
          ${visible.length
            ? html`<ul class="list" part="list" role="list">${repeat(visible, item => item.id, (item, index) => this.#row(item, index, now))}</ul>`
            : html`<div class="empty" part="empty">
                <span class="empty-icon">${icon('inbox')}</span>
                <slot name="empty"><p class="empty-title">${emptyTitle}</p><p class="empty-text">${emptyText}</p></slot>
              </div>`}
        </div>
      </sp-tabs>
      <slot name="footer"></slot>
      <div class="sr" role="status" aria-live="polite">${this._announcement}</div>
    </section>`;
  }

  #count(unread: number) {
    if (this.#countFrom >= 0 && this.#countFrom !== unread) this.#countChanged = true;
    this.#countFrom = unread;
    if (!unread) return nothing;
    const text = unread > 99 ? '99+' : String(unread);
    const ticking = this.#countChanged;
    return html`<sp-badge class="count" part="count" size="sm" variant="solid" tone="danger" aria-hidden="true">
      ${keyed(text, html`<span class="tick" ?data-tick=${ticking}>${text}</span>`)}
    </sp-badge>`;
  }

  override render() {
    if (this.variant !== 'popover') return this.#panel();
    const unread = this.unreadCount;
    return html`<span class="bell">
      <sp-popover class="popover" modal placement="bottom-end" label=${this.label} ?open=${this.open} @sp-open-change=${(e: CustomEvent<{ open: boolean }>) => { this.open = e.detail.open; }}>
        <sp-icon-button class="trigger" part="trigger" variant="ghost" label=${unread ? `${this.label}, ${unread} unread` : this.label}>${icon('bell')}</sp-icon-button>
        <div slot="content" class="popover-content">${this.#panel()}</div>
      </sp-popover>
      ${this.#count(unread)}
    </span>`;
  }
}

declare global {
  interface HTMLElementTagNameMap { 'sp-notifications': SpNotifications }
}
