import { LitElement, html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import '../../components/avatar/define.js';
import '../../components/badge/define.js';
import '../../components/button/define.js';
import '../../components/icon-button/define.js';
import '../../components/kbd/define.js';
import '../../components/popover/define.js';
import '../../components/textarea/define.js';
import type { SpTextarea } from '../../components/textarea/sp-textarea.js';
import { commentsStyles } from './sp-comments.styles.js';
import { fullTime, icon, jsonArray, jsonObject, relativeTime, toTime, type TimeInput } from '../notifications/collab.js';

/** A person who writes comments or can be mentioned. */
export interface CommentPerson {
  /** Stable id, reported in `mentions`. Defaults to the name. */
  id?: string;
  name: string;
  /** Image URL. Initials show without it. */
  avatar?: string;
  /** A second line in the mention list, such as a role or email. */
  description?: string;
}

/** One reaction on a comment. */
export interface CommentReaction {
  emoji: string;
  count: number;
  /** Whether the current person reacted with it. */
  reacted?: boolean;
  /** Spoken name of the emoji, for example `Thumbs up`. */
  label?: string;
}

/** One comment. Replies nest one level; replies of replies are flattened into the same level. */
export interface CommentItem {
  id: string;
  author: CommentPerson;
  /** Plain text. `@Name` of a known person renders as a mention. Line breaks are kept. */
  body: string;
  /** A Date, epoch milliseconds, an ISO string, or an offset from now such as `-5m`. */
  time: TimeInput;
  edited?: boolean;
  deleted?: boolean;
  reactions?: CommentReaction[];
  replies?: CommentItem[];
}

export interface CommentsSubmitDetail { body: string; mentions: string[]; parentId: string | null }
export interface CommentsReactDetail { id: string; emoji: string; reacted: boolean }
export interface CommentsReplyDetail { id: string; comment: CommentItem }
export interface CommentsToggleDetail { expanded: boolean }

const REACTIONS: [string, string][] = [['👍', 'Thumbs up'], ['🎉', 'Celebrate'], ['❤️', 'Heart'], ['👀', 'Eyes'], ['🚀', 'Rocket'], ['😄', 'Smile']];
const REACTION_LABEL = new Map(REACTIONS);
const MENTION_QUERY = /(^|\s)@([\p{L}\p{N}._'-]*(?: [\p{L}\p{N}._'-]*)?)$/u;
const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const personId = (person: CommentPerson) => person.id ?? person.name;

/** Total comments including replies. */
const countAll = (items: CommentItem[]): number => items.reduce((sum, item) => sum + 1 + (item.replies?.length ?? 0), 0);

/**
 * A comment thread: avatars, author, relative time, body, reactions and replies one level deep, with a composer
 * below. Typing `@` in the composer opens a list of `people`; arrow keys choose, Enter or Tab inserts, Escape
 * closes. Cmd+Enter (Ctrl+Enter elsewhere) sends.
 *
 * The element never stores what a person writes. Sending fires `sp-comments-submit`; the app saves the
 * comment and calls `add(comment, parentId)` (or sets `items`), and the new comment enters at the bottom.
 * Reactions toggle optimistically and fire a cancelable `sp-comments-react`.
 *
 * `resolved` collapses the thread behind a "Show N comments" expander and hides the composer.
 *
 * @fires sp-comments-submit - The composer was sent. `detail` is `{ body, mentions, parentId }`. Cancel it to keep the draft.
 * @fires sp-comments-react - A reaction was toggled. `detail` is `{ id, emoji, reacted }`. Cancelable.
 * @fires sp-comments-reply - Reply was pressed on a comment. `detail` is `{ id, comment }`. Cancelable.
 * @fires sp-comments-toggle - A resolved thread was expanded or collapsed. `detail` is `{ expanded }`.
 * @slot empty - Replaces the empty state text.
 * @csspart thread - The thread surface.
 * @csspart list - The list of comments.
 * @csspart comment - One comment.
 * @csspart reaction - A reaction toggle button.
 * @csspart composer - The composer row.
 * @csspart mentions - The mention listbox.
 * @csspart expander - The Show comments button of a resolved thread.
 */
export class SpComments extends LitElement {
  static override styles = commentsStyles;

  static override properties = {
    items: { converter: jsonArray },
    people: { converter: jsonArray },
    currentUser: { attribute: 'current-user', converter: jsonObject },
    resolved: { type: Boolean, reflect: true },
    resolvedBy: { attribute: 'resolved-by', reflect: true },
    expanded: { type: Boolean, reflect: true },
    label: { reflect: true },
    placeholder: {},
    animated: { type: Boolean, reflect: true, attribute: 'animate' },
    locale: { reflect: true },
    now: { type: Number },
    _replyTo: { state: true },
    _draft: { state: true },
    _query: { state: true },
    _active: { state: true },
    _announcement: { state: true },
  };

  /** The thread, oldest first. */
  declare items: CommentItem[];
  /** Everyone who can be mentioned. */
  declare people: CommentPerson[];
  /** The person writing, shown beside the composer. */
  declare currentUser: CommentPerson | undefined;
  /** Collapses the thread behind an expander and hides the composer. */
  declare resolved: boolean;
  /** Who resolved the thread, shown in the resolved bar. */
  declare resolvedBy: string;
  /** A resolved thread shows its comments. */
  declare expanded: boolean;
  /** Accessible name of the thread. */
  declare label: string;
  /** Composer placeholder. */
  declare placeholder: string;
  /** Attribute `animate`. Comments stagger in on first render. Off by default so pages load still. */
  declare animated: boolean;
  /** BCP 47 locale for relative times. */
  declare locale: string | undefined;
  /** Fixed "now" in epoch milliseconds, for tests and screenshots. */
  declare now: number | undefined;
  declare _replyTo: CommentItem | null;
  declare _draft: string;
  declare _query: string | null;
  declare _active: number;
  declare _announcement: string;

  #entering = new Set<string>();
  #played = false;
  #lastCount = -1;
  #tick: ReturnType<typeof setInterval> | undefined;

  constructor() {
    super();
    this.items = [];
    this.people = [];
    this.currentUser = undefined;
    this.resolved = false;
    this.resolvedBy = '';
    this.expanded = false;
    this.label = 'Comments';
    this.placeholder = 'Add a comment. Type @ to mention someone.';
    this.animated = false;
    this._replyTo = null;
    this._draft = '';
    this._query = null;
    this._active = 0;
    this._announcement = '';
  }

  /** Every comment, replies included. */
  get count() { return countAll(this.items); }

  override connectedCallback() {
    super.connectedCallback();
    this.#tick = setInterval(() => { if (this.now === undefined) this.requestUpdate(); }, 60_000);
  }

  override disconnectedCallback() {
    clearInterval(this.#tick);
    super.disconnectedCallback();
  }

  /** Appends a comment at the bottom, or as a reply to `parentId`, with an enter animation. */
  add(comment: CommentItem, parentId?: string | null) {
    this.#entering.add(comment.id);
    if (parentId) {
      this.items = this.items.map(item => (item.id === parentId || item.replies?.some(reply => reply.id === parentId)
        ? { ...item, replies: [...(item.replies ?? []), comment] }
        : item));
    } else {
      this.items = [...this.items, comment];
    }
    this.#announce(`New comment from ${comment.author.name}.`);
  }

  /** Merges changes into a comment, for example `{ body, edited: true }` or `{ deleted: true }`. */
  updateComment(id: string, patch: Partial<CommentItem>) {
    const apply = (item: CommentItem): CommentItem => (item.id === id ? { ...item, ...patch } : item.replies ? { ...item, replies: item.replies.map(apply) } : item);
    this.items = this.items.map(apply);
  }

  /** Starts a reply to a comment and focuses the composer. */
  replyTo(id: string) {
    const target = this.#find(id);
    if (!target) return;
    this._replyTo = target;
    void this.updateComplete.then(() => this.#textarea?.focus());
  }

  /** Moves focus to the composer. */
  override focus(options?: FocusOptions) { this.#textarea ? this.#textarea.focus(options) : super.focus(options); }

  /** Replays the entrance stagger. */
  play() {
    this.#played = false;
    this.#playEntrance(true);
  }

  get #textarea() { return this.renderRoot?.querySelector<SpTextarea>('sp-textarea') ?? null; }
  get #control() { return this.#textarea?.shadowRoot?.querySelector('textarea') ?? null; }

  #find(id: string): CommentItem | undefined {
    for (const item of this.items) {
      if (item.id === id) return item;
      const reply = item.replies?.find(r => r.id === id);
      if (reply) return reply;
    }
    return undefined;
  }

  #parentOf(id: string): string {
    for (const item of this.items) if (item.id === id || item.replies?.some(r => r.id === id)) return item.id;
    return id;
  }

  #announce(text: string) {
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
    if (changed.has('people') && !Array.isArray(this.people)) this.people = [];
    if (this._query === null) this.#lastCount = -1;
  }

  protected override firstUpdated() { this.#playEntrance(); }

  protected override updated(changed: PropertyValues<this>) {
    if (this.#entering.size) {
      const ids = [...this.#entering];
      const last = this.renderRoot.querySelector<HTMLElement>(`[data-id="${CSS.escape(ids.at(-1)!)}"]`);
      last?.scrollIntoView?.({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      setTimeout(() => { for (const id of ids) this.#entering.delete(id); }, 450);
    }
    if (changed.has('_query') || changed.has('_active')) this.#syncMentionA11y();
  }

  // ---- reactions ----

  #react(comment: CommentItem, emoji: string, button?: HTMLElement | null) {
    const current = comment.reactions?.find(r => r.emoji === emoji);
    const reacted = !current?.reacted;
    const ok = this.dispatchEvent(new CustomEvent<CommentsReactDetail>('sp-comments-react', { detail: { id: comment.id, emoji, reacted }, bubbles: true, composed: true, cancelable: true }));
    if (!ok) return;
    const reactions = [...(comment.reactions ?? [])];
    const index = reactions.findIndex(r => r.emoji === emoji);
    if (index < 0) reactions.push({ emoji, count: 1, reacted: true, label: REACTION_LABEL.get(emoji) });
    else {
      const next = { ...reactions[index], reacted, count: Math.max(0, reactions[index].count + (reacted ? 1 : -1)) };
      if (next.count) reactions[index] = next; else reactions.splice(index, 1);
    }
    this.updateComment(comment.id, { reactions });
    void this.updateComplete.then(() => {
      const target = button?.isConnected ? button : this.renderRoot.querySelector<HTMLElement>(`[data-id="${CSS.escape(comment.id)}"] .reaction[data-emoji="${CSS.escape(emoji)}"]`);
      if (!target) return;
      // Restart the pop even when toggled again mid-animation.
      target.removeAttribute('data-pop');
      void target.offsetWidth;
      target.setAttribute('data-pop', '');
    });
  }

  #reply(comment: CommentItem) {
    const ok = this.dispatchEvent(new CustomEvent<CommentsReplyDetail>('sp-comments-reply', { detail: { id: comment.id, comment }, bubbles: true, composed: true, cancelable: true }));
    if (ok) this.replyTo(comment.id);
  }

  #cancelReply() {
    this._replyTo = null;
    this.#textarea?.focus();
  }

  #toggle() {
    this.expanded = !this.expanded;
    this.dispatchEvent(new CustomEvent<CommentsToggleDetail>('sp-comments-toggle', { detail: { expanded: this.expanded }, bubbles: true, composed: true }));
  }

  // ---- composer and mentions ----

  get #matches(): CommentPerson[] {
    if (this._query === null) return [];
    const q = this._query.toLocaleLowerCase(this.locale);
    return this.people.filter(p => p.name.toLocaleLowerCase(this.locale).split(/\s+/).some(part => part.startsWith(q)) || p.name.toLocaleLowerCase(this.locale).startsWith(q)).slice(0, 6);
  }

  #onInput = () => {
    const control = this.#control;
    this._draft = this.#textarea?.value ?? '';
    if (!control) return;
    const before = this._draft.slice(0, control.selectionStart ?? this._draft.length);
    const match = MENTION_QUERY.exec(before);
    const query = match && this.people.length ? match[2] : null;
    if (query !== this._query) this._active = 0;
    this._query = query;
    const count = query === null ? -1 : this.#matches.length;
    // Speak when the list opens or its size changes, not on every keystroke.
    if (count !== this.#lastCount && (count > 0 || this.#lastCount > 0)) this.#announce(count ? `${count} ${count === 1 ? 'person' : 'people'} found. Use Up and Down to choose, Enter to insert.` : 'No people found.');
    this.#lastCount = count;
    if (count === 0) this._query = null;
  };

  #onKeydown = (event: KeyboardEvent) => {
    const matches = this.#matches;
    if (this._query !== null && matches.length) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        const step = event.key === 'ArrowDown' ? 1 : -1;
        this._active = (this._active + step + matches.length) % matches.length;
        return;
      }
      if ((event.key === 'Enter' && !event.metaKey && !event.ctrlKey && !event.shiftKey) || event.key === 'Tab') {
        event.preventDefault();
        this.#insert(matches[this._active] ?? matches[0]);
        return;
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        this._query = null;
        return;
      }
    }
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      this.#submit();
      return;
    }
    if (event.key === 'Escape' && this._replyTo) {
      event.preventDefault();
      this._replyTo = null;
    }
  };

  #insert(person: CommentPerson) {
    const textarea = this.#textarea, control = this.#control;
    if (!textarea || !control) return;
    const value = textarea.value;
    const caret = control.selectionStart ?? value.length;
    const before = value.slice(0, caret);
    const match = MENTION_QUERY.exec(before);
    const start = match ? caret - match[2].length - 1 : caret;
    const inserted = `@${person.name} `;
    // setRangeText keeps the edit in the native control and moves the caret after the inserted name.
    textarea.setRangeText(inserted, start, caret, 'end');
    this._draft = textarea.value;
    this._query = null;
    this.#announce(`Mentioned ${person.name}.`);
  }

  #syncMentionA11y() {
    const control = this.#control as (HTMLTextAreaElement & { ariaActiveDescendantElement?: Element | null; ariaControlsElements?: Element[] | null }) | null;
    if (!control) return;
    const open = this._query !== null && this.#matches.length > 0;
    const list = this.renderRoot.querySelector('[role="listbox"]');
    const option = this.renderRoot.querySelector('[role="option"][aria-selected="true"]');
    try {
      control.ariaActiveDescendantElement = open ? option : null;
      control.ariaControlsElements = open && list ? [list] : null;
    } catch { /* element reflection unsupported */ }
    if (open) control.setAttribute('aria-autocomplete', 'list'); else control.removeAttribute('aria-autocomplete');
    option?.scrollIntoView?.({ block: 'nearest' });
  }

  #mentionsIn(body: string): string[] {
    return this.people.filter(p => body.includes(`@${p.name}`)).map(personId);
  }

  #submit() {
    const body = (this.#textarea?.value ?? this._draft).trim();
    if (!body) return;
    const parentId = this._replyTo ? this.#parentOf(this._replyTo.id) : null;
    const ok = this.dispatchEvent(new CustomEvent<CommentsSubmitDetail>('sp-comments-submit', { detail: { body, mentions: this.#mentionsIn(body), parentId }, bubbles: true, composed: true, cancelable: true }));
    if (!ok) return;
    if (this.#textarea) this.#textarea.value = '';
    this._draft = '';
    this._query = null;
    this._replyTo = null;
  }

  // ---- rendering ----

  #body(text: string): (string | TemplateResult)[] {
    const names = [...new Set([...this.people.map(p => p.name), ...this.#authors()])].sort((a, b) => b.length - a.length);
    if (!names.length) return [text];
    const pattern = new RegExp(`@(${names.map(escapeRegExp).join('|')})`, 'gu');
    const out: (string | TemplateResult)[] = [];
    let last = 0;
    for (const match of text.matchAll(pattern)) {
      out.push(text.slice(last, match.index));
      out.push(html`<span class="mention">@${match[1]}</span>`);
      last = match.index! + match[0].length;
    }
    out.push(text.slice(last));
    return out;
  }

  #authors(): string[] {
    const names: string[] = [];
    for (const item of this.items) { names.push(item.author.name); for (const reply of item.replies ?? []) names.push(reply.author.name); }
    return names;
  }

  #comment(item: CommentItem, index: number, now: number, reply: boolean): TemplateResult {
    const time = toTime(item.time, now);
    const titleId = `author-${item.id}`;
    const reactions = item.reactions ?? [];
    return html`<li class="comment" part="comment" data-id=${item.id} ?data-reply=${reply} ?data-enter=${this.#entering.has(item.id)} style=${`--_i:${Math.min(index, 5)}`}>
      <div class="open"><article class="card" aria-labelledby=${titleId}>
        <sp-avatar class="avatar" size="sm" name=${item.author.name} src=${item.author.avatar ?? ''} aria-hidden="true"></sp-avatar>
        <div class="main">
          <header class="meta">
            <strong class="author" id=${titleId}>${item.author.name}</strong>
            <time class="time" datetime=${new Date(time).toISOString()} title=${fullTime(time, this.locale)}>${relativeTime(time, now, this.locale)}</time>
            ${item.edited && !item.deleted ? html`<span class="edited">(edited)</span>` : nothing}
          </header>
          ${item.deleted
            ? html`<p class="body deleted">This comment was deleted.</p>`
            : html`<p class="body">${this.#body(item.body)}</p>
              <div class="footer">
                ${reactions.length ? html`<ul class="reactions" role="list" aria-label="Reactions">${reactions.map(r => html`<li>
                  <button type="button" class="reaction" part="reaction" data-emoji=${r.emoji} aria-pressed=${r.reacted ? 'true' : 'false'}
                    aria-label=${`${r.label ?? REACTION_LABEL.get(r.emoji) ?? r.emoji}, ${r.count} ${r.count === 1 ? 'reaction' : 'reactions'}`}
                    @click=${(e: Event) => this.#react(item, r.emoji, e.currentTarget as HTMLElement)}
                    @animationend=${(e: Event) => (e.currentTarget as HTMLElement).removeAttribute('data-pop')}>
                    <span class="emoji" aria-hidden="true">${r.emoji}</span><span class="n" aria-hidden="true">${r.count}</span>
                  </button></li>`)}</ul>` : nothing}
                <sp-popover class="picker" modal placement="top-start" label="Add a reaction">
                  <sp-icon-button class="hit" size="sm" variant="ghost" label=${`Add a reaction to ${item.author.name}'s comment`}>${icon('smile')}</sp-icon-button>
                  <div slot="content" class="picker-grid" role="group" aria-label="Reactions">
                    ${REACTIONS.map(([emoji, label]) => html`<button type="button" class="pick" data-popover-close aria-label=${label} @click=${() => this.#react(this.#find(item.id) ?? item, emoji)}><span aria-hidden="true">${emoji}</span></button>`)}
                  </div>
                </sp-popover>
                <sp-button class="hit reply" size="sm" variant="ghost" @click=${() => this.#reply(item)}><span slot="start" class="start-icon">${icon('reply')}</span>Reply<span class="sr"> to ${item.author.name}</span></sp-button>
              </div>`}
        </div>
      </article></div>
      ${!reply && item.replies?.length
        ? html`<ol class="replies" role="list" aria-label=${`Replies to ${item.author.name}`}>${repeat(item.replies, r => r.id, (r, i) => this.#comment(r, index + i + 1, now, true))}</ol>`
        : nothing}
    </li>`;
  }

  #composer() {
    const matches = this.#matches;
    const open = this._query !== null && matches.length > 0;
    const me = this.currentUser;
    return html`<div class="composer" part="composer">
      ${me ? html`<sp-avatar class="avatar" size="sm" name=${me.name} src=${me.avatar ?? ''} aria-hidden="true"></sp-avatar>` : nothing}
      <div class="field">
        ${this._replyTo ? html`<div class="replying">
          <span>Replying to <strong>${this._replyTo.author.name}</strong></span>
          <sp-icon-button class="hit" size="xs" variant="ghost" label="Cancel reply" @click=${() => this.#cancelReply()}>${icon('x')}</sp-icon-button>
        </div>` : nothing}
        <div class="input-wrap">
        <sp-textarea class="input" rows="2" autogrow resize="none"
          aria-label=${this._replyTo ? `Reply to ${this._replyTo.author.name}` : 'Add a comment'}
          placeholder=${this.placeholder} @input=${this.#onInput} @keydown=${this.#onKeydown}
          @click=${this.#onInput} @blur=${() => { this._query = null; }}></sp-textarea>
        ${open ? html`<div class="mentions" part="mentions">
          <div role="listbox" id="mention-list" aria-label="Mention someone">
            ${matches.map((person, i) => html`<div role="option" id=${`mention-${i}`} class="option" aria-selected=${i === this._active ? 'true' : 'false'}
              @pointerdown=${(e: Event) => e.preventDefault()} @click=${() => this.#insert(person)} @pointermove=${() => { this._active = i; }}>
              <sp-avatar size="sm" name=${person.name} src=${person.avatar ?? ''} aria-hidden="true"></sp-avatar>
              <span class="option-text"><span class="option-name">${person.name}</span>${person.description ? html`<span class="option-description">${person.description}</span>` : nothing}</span>
            </div>`)}
          </div>
        </div>` : nothing}
        </div>
        <div class="composer-actions">
          <span class="hint"><sp-kbd keys="mod+enter" size="sm"></sp-kbd> to send</span>
          <sp-button class="hit send" size="sm" ?disabled=${!this._draft.trim()} @click=${() => this.#submit()}>${this._replyTo ? 'Reply' : 'Comment'}</sp-button>
        </div>
      </div>
    </div>`;
  }

  override render() {
    const now = this.now ?? Date.now();
    const total = this.count;
    const collapsed = this.resolved && !this.expanded;
    const list = this.items.length
      ? html`<ol class="list" part="list" role="list">${repeat(this.items, item => item.id, (item, index) => this.#comment(item, index, now, false))}</ol>`
      : html`<div class="empty" part="empty">
          <span class="empty-icon">${icon('comment')}</span>
          <slot name="empty"><p class="empty-title">No comments yet</p><p class="empty-text">Start the conversation. Type @ to bring someone in.</p></slot>
        </div>`;
    return html`<section class="thread" part="thread" aria-label=${this.label}>
      ${this.resolved ? html`<div class="resolved-bar">
        <span class="resolved-label"><span class="resolved-icon">${icon('status')}</span>Resolved${this.resolvedBy ? html` by <strong>${this.resolvedBy}</strong>` : nothing}</span>
        ${total ? html`<button type="button" class="expander" part="expander" aria-expanded=${this.expanded ? 'true' : 'false'} aria-controls="region" @click=${() => this.#toggle()}>
          ${this.expanded ? 'Hide comments' : `Show ${total} ${total === 1 ? 'comment' : 'comments'}`}<span class="chevron">${icon('chevron')}</span>
        </button>` : nothing}
      </div>` : nothing}
      <div class="collapse" id="region" ?data-collapsed=${collapsed} ?inert=${collapsed}><div class="collapse-inner">${list}</div></div>
      ${this.resolved ? nothing : this.#composer()}
      <div class="sr" role="status" aria-live="polite">${this._announcement}</div>
    </section>`;
  }
}

declare global {
  interface HTMLElementTagNameMap { 'sp-comments': SpComments }
}
