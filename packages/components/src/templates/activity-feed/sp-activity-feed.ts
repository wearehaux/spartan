import { LitElement, html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import '../../components/avatar/define.js';
import '../../components/button/define.js';
import '../../components/segmented-control/define.js';
import { activityFeedStyles } from './sp-activity-feed.styles.js';
import { clockTime, dayKey, dayLabel, fullTime, icon, jsonArray, toTime, type TimeInput } from '../notifications/collab.js';

export type ActivityFeedVariant = 'default' | 'compact';
export type ActivityFilter = 'all' | 'comment' | 'change';
export type ActivityIcon = 'comment' | 'edit' | 'create' | 'delete' | 'status' | 'member' | 'upload';

/** One event in the feed. */
export interface ActivityItem {
  /** Unique and stable. */
  id: string;
  /** A Date, epoch milliseconds, an ISO string, or an offset from now such as `-5m`, `-1d`. */
  time: TimeInput;
  /** The sentence. Wrap entities in double asterisks to bold them: `**Maya Chen** moved **Q3 roadmap** to **Done**`. */
  text: string;
  /** Shown as the marker in the default variant. Without it, `icon` is the marker. */
  actor?: { name: string; avatar?: string };
  /** The marker glyph, and the fallback when there is no actor. Defaults from `kind`. */
  icon?: ActivityIcon;
  /** Which filter lists it. Defaults to `comment` for the comment icon and `change` otherwise. */
  kind?: Exclude<ActivityFilter, 'all'>;
  /** A secondary line, such as a quoted comment. */
  detail?: string;
}

export interface ActivityFeedFilterDetail { filter: ActivityFilter }

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'comment', label: 'Comments' },
  { value: 'change', label: 'Changes' },
];
const kindOf = (item: ActivityItem) => item.kind ?? (item.icon === 'comment' ? 'comment' : 'change');
const iconOf = (item: ActivityItem): ActivityIcon => item.icon ?? (kindOf(item) === 'comment' ? 'comment' : 'edit');

/** Splits `**bold**` markers into strong elements. Everything else stays text, so nothing is parsed as HTML. */
function sentence(text: string): (string | TemplateResult)[] {
  return text.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? html`<strong>${part}</strong>` : part));
}
const plain = (text: string) => text.replace(/\*\*(.+?)\*\*/g, '$1');

/**
 * A vertical timeline of events grouped by day ("Today", "Yesterday", then dates through Intl), each with an
 * avatar or icon marker, a sentence with bold entities and a time, joined by a connector line. `filters`
 * adds an All / Comments / Changes segmented control. `has-more` shows Load more.
 *
 * The element never fetches. Load more fires `sp-activity-feed-load-more` and sets `loading`; the app calls
 * `appendItems(items)` with the older page (or sets `items`). `push(item)` inserts a live event at the top.
 *
 * @fires sp-activity-feed-load-more - Load more was pressed. The element sets `loading` until `appendItems()` or `items` changes.
 * @fires sp-activity-feed-filter-change - A person chose a filter. `detail` is `{ filter }`.
 * @slot empty - Replaces the empty state text.
 * @csspart feed - The feed root.
 * @csspart filters - The segmented filter control.
 * @csspart group - One day.
 * @csspart day - A day heading.
 * @csspart event - One event row.
 * @csspart marker - The avatar or icon marker of an event.
 * @csspart more - The Load more button.
 */
export class SpActivityFeed extends LitElement {
  static override styles = activityFeedStyles;

  static override properties = {
    items: { converter: jsonArray },
    variant: { reflect: true },
    filters: { type: Boolean, reflect: true },
    filter: { reflect: true },
    hasMore: { type: Boolean, reflect: true, attribute: 'has-more' },
    loading: { type: Boolean, reflect: true },
    label: { reflect: true },
    animated: { type: Boolean, reflect: true, attribute: 'animate' },
    locale: { reflect: true },
    now: { type: Number },
    headingLevel: { type: Number, attribute: 'heading-level' },
    _announcement: { state: true },
  };

  /** The events, newest first. Day groups follow this order. */
  declare items: ActivityItem[];
  /** `compact` uses small icon markers and single-line rows. */
  declare variant: ActivityFeedVariant;
  /** Shows the All / Comments / Changes filter. */
  declare filters: boolean;
  /** The active filter. */
  declare filter: ActivityFilter;
  /** Shows Load more under the list. */
  declare hasMore: boolean;
  /** Load more shows its loading state. */
  declare loading: boolean;
  /** Accessible name of the feed. */
  declare label: string;
  /** Attribute `animate`. Events stagger in on first render. Off by default so pages load still. */
  declare animated: boolean;
  /** BCP 47 locale for day and time labels. */
  declare locale: string | undefined;
  /** Fixed "now" in epoch milliseconds, for tests and screenshots. */
  declare now: number | undefined;
  /** The `aria-level` of the day headings. */
  declare headingLevel: number;
  declare _announcement: string;

  #arrived = new Set<string>();
  #appended = new Map<string, number>();
  #played = false;
  #pointerAt = -Infinity;
  #tick: ReturnType<typeof setInterval> | undefined;

  constructor() {
    super();
    this.items = [];
    this.variant = 'default';
    this.filters = false;
    this.filter = 'all';
    this.hasMore = false;
    this.loading = false;
    this.label = 'Activity';
    this.animated = false;
    this.headingLevel = 3;
    this._announcement = '';
  }

  override connectedCallback() {
    super.connectedCallback();
    this.#tick = setInterval(() => { if (this.now === undefined) this.requestUpdate(); }, 60_000);
  }

  override disconnectedCallback() {
    clearInterval(this.#tick);
    super.disconnectedCallback();
  }

  /** Inserts a live event at the top with an enter animation and a polite announcement. */
  push(item: ActivityItem) {
    this.#arrived.add(item.id);
    this.items = [item, ...this.items.filter(existing => existing.id !== item.id)];
    this.#announce(plain(item.text));
  }

  /** Adds an older page at the bottom, fading it in, and ends the loading state. */
  appendItems(items: ActivityItem[]) {
    const known = new Set(this.items.map(item => item.id));
    const fresh = items.filter(item => !known.has(item.id));
    fresh.forEach((item, index) => this.#appended.set(item.id, Math.min(index, 5)));
    this.items = [...this.items, ...fresh];
    this.loading = false;
    this.#announce(fresh.length ? `${fresh.length} older ${fresh.length === 1 ? 'event' : 'events'} loaded.` : 'No older events.');
  }

  /** Replays the entrance stagger. */
  play() {
    this.#played = false;
    this.#playEntrance(true);
  }

  #announce(text: string) {
    this._announcement = '';
    requestAnimationFrame(() => { this._announcement = text; });
  }

  #playEntrance(force = false) {
    if ((!this.animated && !force) || this.#played) return;
    this.#played = true;
    this.toggleAttribute('data-entering', true);
    setTimeout(() => this.removeAttribute('data-entering'), 650);
  }

  #loadMore() {
    if (this.loading) return;
    this.loading = true;
    this.dispatchEvent(new CustomEvent('sp-activity-feed-load-more', { bubbles: true, composed: true }));
  }

  #onFilter = (event: Event) => {
    const value = (event.target as HTMLElement & { value: string }).value as ActivityFilter;
    if (!value || value === this.filter) return;
    // A pointer choice cross-fades the list; a keyboard choice swaps it at once.
    const pointer = performance.now() - this.#pointerAt < 600;
    this.toggleAttribute('data-filtering', pointer);
    if (pointer) setTimeout(() => this.removeAttribute('data-filtering'), 250);
    this.filter = value;
    this.dispatchEvent(new CustomEvent<ActivityFeedFilterDetail>('sp-activity-feed-filter-change', { detail: { filter: value }, bubbles: true, composed: true }));
  };

  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('items')) {
      if (!Array.isArray(this.items)) this.items = [];
      // New data from the app ends a pending load.
      if (changed.get('items') !== undefined && this.loading && !this.#appended.size) this.loading = false;
    }
  }

  protected override firstUpdated() { this.#playEntrance(); }

  protected override updated() {
    if (this.#arrived.size || this.#appended.size) setTimeout(() => { this.#arrived.clear(); this.#appended.clear(); }, 650);
  }

  #event(item: ActivityItem, index: number, now: number) {
    const time = toTime(item.time, now);
    const compact = this.variant === 'compact';
    const appended = this.#appended.get(item.id);
    const avatar = item.actor && !compact;
    return html`<li class="event" part="event" data-id=${item.id} data-kind=${kindOf(item)} ?data-arrived=${this.#arrived.has(item.id)}
      ?data-appended=${appended !== undefined} style=${`--_i:${appended ?? Math.min(index, 7)}`}>
      <div class="inner"><span class="marker" part="marker" ?data-avatar=${avatar}>${avatar
        ? html`<sp-avatar size="sm" name=${item.actor!.name} src=${item.actor!.avatar ?? ''} aria-hidden="true"></sp-avatar>`
        : html`<span class="glyph" data-icon=${iconOf(item)}>${icon(iconOf(item))}</span>`}</span>
      <div class="content">
        <p class="sentence">${sentence(item.text)}</p>
        ${item.detail && !compact ? html`<p class="detail">${item.detail}</p>` : nothing}
      </div>
      <time class="time" datetime=${new Date(time).toISOString()} title=${fullTime(time, this.locale)}>${clockTime(time, this.locale)}</time></div>
    </li>`;
  }

  override render() {
    const now = this.now ?? Date.now();
    const visible = this.filter === 'all' ? this.items : this.items.filter(item => kindOf(item) === this.filter);
    const groups: { key: string; label: string; items: ActivityItem[] }[] = [];
    for (const item of visible) {
      const time = toTime(item.time, now);
      const key = dayKey(time);
      let group = groups.at(-1);
      if (!group || group.key !== key) groups.push(group = { key, label: dayLabel(time, now, this.locale), items: [] });
      group.items.push(item);
    }
    const level = Math.min(6, Math.max(1, Math.floor(this.headingLevel) || 3));
    let index = 0;
    return html`<section class="feed" part="feed" aria-label=${this.label}>
      ${this.filters ? html`<sp-segmented-control class="filters" part="filters" size="sm" aria-label=${`Filter ${this.label.toLowerCase()}`}
        .items=${FILTERS} value=${this.filter} @pointerdown=${() => { this.#pointerAt = performance.now(); }} @change=${this.#onFilter}></sp-segmented-control>` : nothing}
      <div class="groups">
        ${groups.length
          ? repeat(groups, group => group.key, group => html`<section class="group" part="group" aria-labelledby=${`day-${group.key}`}>
              <span class="day" part="day" id=${`day-${group.key}`} role="heading" aria-level=${level}>${group.label}</span>
              <ol class="events" role="list">${repeat(group.items, item => item.id, item => this.#event(item, index++, now))}</ol>
            </section>`)
          : html`<div class="empty" part="empty"><span class="empty-icon">${icon('status')}</span>
              <slot name="empty"><p class="empty-title">No activity yet</p><p class="empty-text">${this.filter === 'all' ? 'Changes and comments on this project show up here.' : 'Nothing matches this filter.'}</p></slot></div>`}
      </div>
      ${this.hasMore ? html`<div class="more-row"><sp-button class="more hit" part="more" size="sm" variant="secondary" ?loading=${this.loading} @click=${() => this.#loadMore()}>Load more</sp-button></div>` : nothing}
      <div class="sr" role="status" aria-live="polite">${this._announcement}</div>
    </section>`;
  }
}

declare global {
  interface HTMLElementTagNameMap { 'sp-activity-feed': SpActivityFeed }
}
