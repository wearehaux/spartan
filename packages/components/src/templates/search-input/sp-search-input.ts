import { LitElement, html, nothing, svg, type PropertyValues, type TemplateResult } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { inBrowser } from '../../components/shared/ui-sdk.js';
import '../../components/kbd/define.js';
import '../../components/spinner/define.js';
import { searchInputStyles } from './sp-search-input.styles.js';

if (inBrowser) void import('@ui-sdk/web/autocomplete');

/** A scoped filter such as `in:Projects` or `status:Open`. */
export interface SearchFilter {
  key: string;
  value: string;
}
/** A filter the popup offers, with an optional display label for its value. */
export interface SearchFilterOption extends SearchFilter {
  label?: string;
}
/** A suggestion. A plain string is a suggestion whose value and label are that string. */
export interface SearchSuggestion {
  value: string;
  label?: string;
  description?: string;
}
export interface SearchInputSearchDetail { query: string; filters: SearchFilter[]; source: 'enter' | 'recent' | 'suggestion' }
export interface SearchInputFilterChangeDetail { filters: SearchFilter[]; added?: SearchFilter; removed?: SearchFilter }
export interface SearchInputQueryDetail { query: string }

/** The ui-sdk Autocomplete root, with the parts of its API this element uses. */
type UiAutocomplete = HTMLElement & {
  value: string;
  open: boolean;
  api?: { setValue(v: string, o?: { reason?: string }): boolean; clear(o?: { reason?: string }): boolean; setOpen(open: boolean): boolean; focus(): void };
};
type UiDetail<T = unknown> = { value: T; reason: string; event?: Event };

const glyph = (body: unknown, cls = 'glyph') => html`<svg class=${cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
const SEARCH = svg`<circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" />`;
const CLOCK = svg`<circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" />`;
const FILTER = svg`<path d="M4 6h16M7 12h10M10 18h4" />`;
const ARROW = svg`<path d="M7 17 17 7M9 7h8v8" />`;
const CLOSE = svg`<path d="M17 7 7 17M7 7l10 10" />`;

const same = (a: SearchFilter, b: SearchFilter) => a.key === b.key && a.value === b.value;
const token = (f: SearchFilter) => `${f.key}:${f.value}`;
const toSuggestion = (s: SearchSuggestion | string): SearchSuggestion => (typeof s === 'string' ? { value: s } : s);

/** Marks the part of `text` that matches `query`. */
function mark(text: string, query: string): TemplateResult | string {
  const q = query.trim().toLowerCase();
  const at = q ? text.toLowerCase().indexOf(q) : -1;
  if (at < 0) return text;
  return html`${text.slice(0, at)}<mark>${text.slice(at, at + q.length)}</mark>${text.slice(at + q.length)}`;
}

/**
 * A search field: a leading search icon, scoped filter chips (`in:Projects`, `status:Open`), the text input,
 * a `/` shortcut hint that focuses the field from anywhere on the page, a clear button and a loading state.
 * Focusing the field opens a popup with Recent searches and the filters it can add; typing narrows it to the
 * matching filters and Suggestions. The arrow keys move a highlight while focus stays in the input; Enter
 * runs the search, or chooses the highlighted entry. Choosing a filter adds it as a chip; Backspace in an
 * empty input removes the last chip, and each chip has a remove button.
 *
 * Built on ui-sdk Autocomplete rather than `sp-combobox`: a search's value is free text that Enter submits,
 * and choosing a suggestion must run the search, while Combobox holds a value chosen from its options and
 * puts every choice in its value. The field, chips, popup and options render in one shadow root, because
 * ui-sdk parts bind to their owner through DOM ancestry. ui-sdk owns the combobox role, highlight,
 * `aria-activedescendant`, positioning and dismissal.
 *
 * Data: `recent` (strings), `suggestions` (strings or `{ value, label, description }`), `filterOptions`
 * (`{ key, value, label }`) and `filters` (the applied ones). Each takes a property or JSON in its attribute.
 * The element never fetches: listen for `sp-search-input-query`, set `loading`, then replace `suggestions`.
 *
 * Motion. The popup enters from the field (fade, overlay scale and a short nudge; base duration, emphasized)
 * and leaves faster (fast, standard). A new chip fades and scales in (fast, emphasized); a removed chip leaves
 * at once so focus never waits. The search icon and the spinner swap with the icon-swap recipe (deep scale
 * and blur), and the clear button appears the same way. Highlight and filtering never animate. Reduced
 * motion keeps only the fades.
 *
 * @fires sp-search-input-search - A search ran: Enter, or a recent search or suggestion was chosen. `detail: { query, filters, source }`.
 * @fires sp-search-input-filter-change - A filter chip was added or removed. `detail: { filters, added?, removed? }`.
 * @fires sp-search-input-query - The typed text changed. `detail: { query }`.
 * @csspart field - The field frame.
 * @csspart icon - The leading icon box (search icon or spinner).
 * @csspart chips - The chip row.
 * @csspart chip - A filter chip.
 * @csspart chip-remove - A chip's remove button.
 * @csspart input - The text input.
 * @csspart shortcut - The shortcut hint (sp-kbd).
 * @csspart clear - The clear button.
 * @csspart content - The popup.
 * @csspart group-label - A group heading in the popup.
 * @csspart item - An entry in the popup.
 * @csspart footer - The popup's keyboard hint row.
 */
export class SpSearchInput extends LitElement {
  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true };
  static override styles = searchInputStyles;
  static override properties = {
    value: {},
    placeholder: {},
    label: {},
    recent: { type: Array },
    suggestions: { type: Array },
    filterOptions: { type: Array, attribute: 'filter-options' },
    filters: { type: Array },
    loading: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    shortcut: {},
    size: { reflect: true },
    _query: { state: true },
    _open: { state: true },
  };

  /** The typed text. Setting it fires no event. */
  declare value: string;
  declare placeholder: string;
  /** The accessible name of the input. */
  declare label: string;
  /** Recent searches, newest first. Shown while the input is empty. */
  declare recent: string[];
  /** Suggestions for the typed text. The element filters them by the text unless `loading`. */
  declare suggestions: (SearchSuggestion | string)[];
  /** Filters the popup offers. */
  declare filterOptions: SearchFilterOption[];
  /** The applied filters, shown as chips. */
  declare filters: SearchFilter[];
  /** Results are on their way: the icon becomes a spinner and the popup says so. */
  declare loading: boolean;
  declare disabled: boolean;
  /** The key that focuses the field from anywhere on the page. Empty turns it off. */
  declare shortcut: string;
  declare size: 'sm' | 'base';
  declare _query: string;
  declare _open: boolean;

  #onDocumentKey = (event: KeyboardEvent) => {
    const key = this.shortcut;
    if (!key || this.disabled || event.defaultPrevented || event.key !== key || event.metaKey || event.ctrlKey || event.altKey) return;
    const target = event.composedPath()[0];
    if (target instanceof HTMLElement && (target.isContentEditable || /^(input|textarea|select)$/i.test(target.localName) || target.closest('[role=textbox],[role=combobox]'))) return;
    event.preventDefault();
    this.focus();
  };

  constructor() {
    super();
    this.value = '';
    this.placeholder = 'Search';
    this.label = 'Search';
    this.recent = [];
    this.suggestions = [];
    this.filterOptions = [];
    this.filters = [];
    this.loading = false;
    this.disabled = false;
    this.shortcut = '/';
    this.size = 'base';
    this._query = '';
    this._open = false;
  }

  /** The text input, for integration that needs the native element. */
  get input() { return this.renderRoot?.querySelector<HTMLInputElement>('.control') ?? null; }
  get #root() { return this.renderRoot?.querySelector<UiAutocomplete>('.root') ?? null; }
  get #filters() { return Array.isArray(this.filters) ? this.filters : []; }

  override focus(options?: FocusOptions) { this.input?.focus(options); }
  /** Clears the text and every filter, firing the matching events. */
  clear() { this.#clearAll(); }

  override connectedCallback() {
    super.connectedCallback();
    document.addEventListener('keydown', this.#onDocumentKey);
    if (inBrowser) customElements.whenDefined('ui-autocomplete').then(() => this.requestUpdate());
  }
  override disconnectedCallback() {
    document.removeEventListener('keydown', this.#onDocumentKey);
    super.disconnectedCallback();
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('value')) this._query = this.value ?? '';
  }
  protected override updated() {
    const root = this.#root;
    if (root && customElements.get('ui-autocomplete') && root.value !== this._query) root.value = this._query;
  }
  protected override async getUpdateComplete() {
    let done = await super.getUpdateComplete();
    if (inBrowser) { await customElements.whenDefined('ui-autocomplete'); done = await super.getUpdateComplete(); }
    return done;
  }

  // ---- model -------------------------------------------------------------------------------------

  #visibleFilters() {
    const q = this._query.trim().toLowerCase();
    return (Array.isArray(this.filterOptions) ? this.filterOptions : [])
      .filter(o => !this.#filters.some(f => same(f, o)))
      .filter(o => !q || token(o).toLowerCase().includes(q) || (o.label ?? '').toLowerCase().includes(q));
  }
  #visibleSuggestions() {
    const q = this._query.trim().toLowerCase();
    if (!q) return [];
    const list = (Array.isArray(this.suggestions) ? this.suggestions : []).map(toSuggestion);
    return this.loading ? list : list.filter(s => (s.label ?? s.value).toLowerCase().includes(q) || (s.description ?? '').toLowerCase().includes(q));
  }
  #visibleRecent() { return this._query.trim() ? [] : (Array.isArray(this.recent) ? this.recent : []).slice(0, 5); }

  #setFilters(next: SearchFilter[], change: { added?: SearchFilter; removed?: SearchFilter }) {
    this.filters = next;
    this.dispatchEvent(new CustomEvent<SearchInputFilterChangeDetail>('sp-search-input-filter-change', { bubbles: true, composed: true, detail: { filters: [...next], ...change } }));
  }
  #addFilter(filter: SearchFilter) {
    if (this.#filters.some(f => same(f, filter))) return;
    const added = { key: filter.key, value: filter.value };
    this.#setFilters([...this.#filters, added], { added });
  }
  #removeFilter(filter: SearchFilter, refocus = true) {
    this.#setFilters(this.#filters.filter(f => !same(f, filter)), { removed: filter });
    if (refocus) this.updateComplete.then(() => this.input?.focus());
  }
  #search(query: string, source: SearchInputSearchDetail['source']) {
    this.dispatchEvent(new CustomEvent<SearchInputSearchDetail>('sp-search-input-search', { bubbles: true, composed: true, detail: { query: query.trim(), filters: [...this.#filters], source } }));
  }
  #setQuery(query: string) {
    this._query = query;
    this.value = query;
  }
  #clearAll() {
    const hadQuery = !!this._query;
    this.#setQuery('');
    this.#root?.api?.clear({ reason: 'imperative' });
    if (hadQuery) this.dispatchEvent(new CustomEvent<SearchInputQueryDetail>('sp-search-input-query', { bubbles: true, composed: true, detail: { query: '' } }));
    if (this.#filters.length) this.#setFilters([], {});
    this.updateComplete.then(() => this.input?.focus());
  }

  // ---- ui-sdk events -----------------------------------------------------------------------------

  #onValueChange = (event: Event) => {
    const { value, reason } = (event as CustomEvent<UiDetail<string>>).detail;
    const text = String(value ?? '');
    if (reason === 'item-press') {
      const chosen = this.#highlighted ?? '';
      const [kind, ...rest] = chosen.split('\u0001');
      if (kind === 'f') {
        // A filter becomes a chip; the typed text that found it is cleared.
        event.preventDefault();
        const [key, val] = rest;
        this.#addFilter({ key, value: val });
        this.#setQuery('');
        queueMicrotask(() => this.#root?.api?.setValue('', { reason: 'imperative' }));
        return;
      }
      this.#setQuery(text);
      this.#search(text, kind === 'r' ? 'recent' : 'suggestion');
      return;
    }
    if (reason === 'imperative' || reason === 'reset') return;
    this.#setQuery(text);
    this.dispatchEvent(new CustomEvent<SearchInputQueryDetail>('sp-search-input-query', { bubbles: true, composed: true, detail: { query: text } }));
  };
  #onSubmit = (event: Event) => {
    event.preventDefault();
    let text = String((event as CustomEvent<{ value: string }>).detail?.value ?? this._query);
    // Typed `key:value` words that name an offered filter become chips.
    const options = Array.isArray(this.filterOptions) ? this.filterOptions : [];
    const words = text.split(/\s+/).filter(Boolean);
    const rest: string[] = [];
    for (const word of words) {
      const match = options.find(o => token(o).toLowerCase() === word.toLowerCase());
      if (match) this.#addFilter(match);
      else rest.push(word);
    }
    if (rest.length !== words.length) {
      text = rest.join(' ');
      this.#setQuery(text);
    }
    this.#root?.api?.setOpen(false);
    this.#search(text, 'enter');
  };
  /** The value of the highlighted entry, from ui-sdk's highlight event: it tells which entry a choice came from. */
  #highlighted: string | null = null;
  #onHighlight = (event: Event) => { this.#highlighted = ((event as CustomEvent<{ value: string | null }>).detail?.value ?? null) as string | null; };
  #onOpenChange = (event: Event) => {
    const { value } = (event as CustomEvent<UiDetail<boolean>>).detail;
    if (value && this.disabled) { event.preventDefault(); return; }
    this._open = value;
  };
  #onKeyDown = (event: KeyboardEvent) => {
    const input = this.input;
    if (event.key === 'Backspace' && input && input.selectionStart === 0 && input.selectionEnd === 0 && this.#filters.length) {
      event.preventDefault();
      this.#removeFilter(this.#filters[this.#filters.length - 1], false);
    }
  };

  // ---- render ------------------------------------------------------------------------------------

  #item(kind: 'r' | 's' | 'f', value: string, label: string, body: TemplateResult, icon: unknown) {
    return html`<ui-autocomplete-item class="item" part="item" value=${kind + '\u0001' + value} label=${label}>
      <span class="item-icon" aria-hidden="true">${glyph(icon)}</span>${body}
    </ui-autocomplete-item>`;
  }

  override render() {
    const q = this._query;
    const recent = this.#visibleRecent();
    const filterOptions = this.#visibleFilters();
    const suggestions = this.#visibleSuggestions();
    const filters = this.#filters;
    const hasContent = !!q || filters.length > 0;
    const groups: TemplateResult[] = [];
    if (recent.length) groups.push(html`<ui-autocomplete-group class="group"><ui-autocomplete-group-label class="group-label" part="group-label">Recent searches</ui-autocomplete-group-label>
      ${repeat(recent, r => 'r' + r, r => this.#item('r', r, r, html`<span class="item-text">${r}</span>`, CLOCK))}</ui-autocomplete-group>`);
    if (filterOptions.length) groups.push(html`<ui-autocomplete-group class="group"><ui-autocomplete-group-label class="group-label" part="group-label">Filter by</ui-autocomplete-group-label>
      ${repeat(filterOptions, o => 'f' + token(o), o => this.#item('f', o.key + '\u0001' + o.value, token(o), html`<span class="item-text"><span class="filter-key">${mark(o.key + ':', q)}</span>${mark(o.label ?? o.value, q)}</span>`, FILTER))}</ui-autocomplete-group>`);
    if (suggestions.length) groups.push(html`<ui-autocomplete-group class="group"><ui-autocomplete-group-label class="group-label" part="group-label">Suggestions</ui-autocomplete-group-label>
      ${repeat(suggestions, s => 's' + s.value, s => this.#item('s', s.value, s.label ?? s.value, html`<span class="item-text">${mark(s.label ?? s.value, q)}${s.description ? html`<span class="item-description">${s.description}</span>` : nothing}</span>`, ARROW))}</ui-autocomplete-group>`);
    const showEmpty = !!q.trim() && !this.loading && !groups.length;
    return html`<ui-autocomplete class="root" open-on-focus filter="false" status=${this.loading ? 'loading' : 'idle'} ?disabled=${this.disabled} loop="false" modal="false"
        @valuechange=${this.#onValueChange} @highlight=${this.#onHighlight} @submit=${this.#onSubmit} @openchange=${this.#onOpenChange} @input=${stop} @change=${stop}>
      <div class="search" role="search" aria-label=${this.label || 'Search'}>
        <div class="field" part="field" data-size=${this.size} data-appearance="default" ?data-disabled=${this.disabled} ?data-loading=${this.loading} ?data-filled=${hasContent} @click=${this.#onFieldClick}>
          <span class="icon lead" part="icon">${glyph(SEARCH, 'glyph search-glyph')}<sp-spinner class="spinner" size="sm" label="" aria-hidden="true"></sp-spinner></span>
          <div class="chips" part="chips">
            ${repeat(filters, f => token(f), f => html`<span class="chip" part="chip"><span class="chip-text"><span class="filter-key">${f.key}:</span>${f.value}</span><button class="chip-remove" part="chip-remove" type="button" aria-label=${`Remove filter ${token(f)}`} ?disabled=${this.disabled} @click=${() => this.#removeFilter(f)}>${glyph(CLOSE)}</button></span>`)}
            <ui-autocomplete-input class="input-part"><input class="control" part="input" type="text" enterkeyhint="search" autocomplete="off" spellcheck="false" aria-label=${this.label || 'Search'} placeholder=${filters.length ? '' : this.placeholder} ?disabled=${this.disabled} @keydown=${this.#onKeyDown} /></ui-autocomplete-input>
          </div>
          <span class="trail">${this.shortcut ? html`<sp-kbd class="shortcut" part="shortcut" size="sm" aria-hidden="true">${this.shortcut}</sp-kbd>` : nothing}
          <button class="clear" part="clear" type="button" aria-label="Clear search" ?disabled=${this.disabled} tabindex=${hasContent ? '0' : '-1'} aria-hidden=${hasContent ? nothing : 'true'} @click=${this.#clearAll}>${glyph(CLOSE)}</button></span>
        </div>
      </div>
      <ui-autocomplete-content class="popup" part="content" anchor=".field" side="bottom" align="start" side-offset="4" collision-padding="4">
        ${this.loading ? html`<ui-autocomplete-status class="status"><sp-spinner size="sm" label=""></sp-spinner>Searching</ui-autocomplete-status>` : nothing}
        <div class="viewport"><ui-autocomplete-list class="list">${groups}</ui-autocomplete-list></div>
        ${showEmpty ? html`<div class="empty" role="status">No suggestions. Press Enter to search for “${q.trim()}”.</div>` : nothing}
        <div class="footer" part="footer" aria-hidden="true"><span><sp-kbd size="sm" keys="up"></sp-kbd><sp-kbd size="sm" keys="down"></sp-kbd> to move</span><span><sp-kbd size="sm" keys="enter"></sp-kbd> to search</span><span><sp-kbd size="sm" keys="esc"></sp-kbd> to close</span></div>
      </ui-autocomplete-content>
    </ui-autocomplete>`;
  }

  #onFieldClick = (event: MouseEvent) => {
    if (this.disabled) return;
    const target = event.composedPath()[0] as Element;
    if (target.closest?.('button, input')) return;
    this.input?.focus();
  };
}

/** ui-sdk fires `input` and `change` on its root: those stay inside. The search events report the text. */
const stop = (event: Event) => event.stopPropagation();

declare global {
  interface HTMLElementTagNameMap {
    'sp-search-input': SpSearchInput;
  }
}
