import { LitElement, html, nothing, type PropertyValues } from 'lit';
import { inBrowser } from '../shared/ui-sdk.js';
import { MonthTurn, formatValue, parseValue, renderCalendarBody, unavailableFromAttribute, type CalendarMode, type CalendarWeekdayFormat, type DateMatchers, type UiDetail } from './calendar-parts.js';
import { calendarStyles } from './sp-calendar.styles.js';

if (inBrowser) void import('@ui-sdk/web/calendar');

/** The ui-sdk Calendar root, with the parts of its API this component uses. */
type UiCalendar = HTMLElement & { value: unknown; month: string; unavailable: unknown; api?: { focus(date?: string): void } };

export interface CalendarMonthChangeDetail {
  /** The first month shown, like `2026-10`. */
  month: string;
  /** Why it turned: `previous-press`, `next-press`, `list-navigation` (a key), `item-press` (a day of another month). */
  reason: string;
}

/**
 * A month grid for picking one date or a range, on ui-sdk Calendar. The whole `ui-calendar` tree renders in
 * this element's shadow root, so ui-sdk owns the APG date grid: one Tab stop, arrow keys by day and week,
 * Home and End, Page Up and Page Down by month (with Shift by year), Enter and Space to pick, and Escape
 * to drop an unfinished range. Left and Right follow the page direction.
 *
 * Values are plain ISO dates. In `single` mode `value` is one date, like `2026-10-16`. In `range` mode it is
 * `start,end`, like `2026-10-12,2026-10-16`; a range changes once both ends are picked. An empty string is no
 * selection. Setting `value` or `month` from script fires no event, like a native input.
 *
 * `min` and `max` bound the dates that can be picked and focused. `unavailable` marks dates that stay
 * focusable but cannot be picked: the attribute takes comma-separated dates, and the property takes any
 * ui-sdk matcher such as `{ weekday: [0, 6] }`. Month and weekday names follow `locale` (else the page
 * `lang`), and the first weekday follows the locale unless `week-starts-on` sets it. `months="2"` shows two
 * months side by side.
 *
 * @fires change - A person picked a date or finished a range. Bubbles and composes. Read `value`.
 * @fires sp-month-change - The visible month changed through the person. `detail` is `{ month, reason }`.
 * @csspart calendar - The ui-calendar root.
 * @csspart header - The row with Previous, the heading and Next.
 * @csspart previous - The Previous month button.
 * @csspart next - The Next month button.
 * @csspart heading - The visible month name, a level 2 heading that labels the grid.
 * @csspart months - The wrapper of the month grids.
 * @csspart grid - One month grid.
 * @csspart weekdays - The weekday header row.
 * @csspart weekday - A weekday header.
 * @csspart weeks - The week rows.
 * @csspart day - A day cell.
 */
export class SpCalendar extends LitElement {
  static override styles = calendarStyles;

  static override properties = {
    mode: { reflect: true },
    value: {},
    month: {},
    min: { reflect: true },
    max: { reflect: true },
    unavailable: { converter: unavailableFromAttribute },
    weekStartsOn: { type: Number, attribute: 'week-starts-on' },
    weekdayFormat: { attribute: 'weekday-format' },
    locale: {},
    months: { type: Number, reflect: true },
    today: {},
    fixedWeeks: { type: Boolean, attribute: 'fixed-weeks' },
    disabled: { type: Boolean, reflect: true },
    readOnly: { type: Boolean, reflect: true, attribute: 'readonly' },
    ariaLabel: { attribute: 'aria-label' },
    previousLabel: { attribute: 'previous-label' },
    nextLabel: { attribute: 'next-label' },
  };

  /** `single` (default) picks one date; `range` picks a start and an end. */
  declare mode: CalendarMode;
  /** The selection: an ISO date, or `start,end` in range mode. Empty for none. */
  declare value: string;
  /** The first month shown, like `2026-10`. Defaults to the selected month, else today's. */
  declare month: string;
  /** The earliest date that can be picked or focused, as an ISO date. */
  declare min: string | undefined;
  /** The latest date that can be picked or focused, as an ISO date. */
  declare max: string | undefined;
  /** Dates that stay focusable but cannot be picked. */
  declare unavailable: DateMatchers | undefined;
  /** The first column, 0 for Sunday. Defaults to the locale's first day. */
  declare weekStartsOn: number | undefined;
  /** How weekday headers are written: `narrow`, `short` (default) or `long`. */
  declare weekdayFormat: CalendarWeekdayFormat;
  /** Language of month names, weekday names and day labels. Defaults to the page `lang`. */
  declare locale: string | undefined;
  /** How many months show side by side: 1 or 2. */
  declare months: number;
  /** Today's date, for the marker and the starting month. Defaults to today on the client. */
  declare today: string | undefined;
  /** Always shows six weeks, so the height stays the same from month to month. */
  declare fixedWeeks: boolean;
  declare disabled: boolean;
  /** Dates can be focused and explored but not picked. */
  declare readOnly: boolean;
  declare ariaLabel: string | null;
  /** Accessible name of the Previous button, for translation. */
  declare previousLabel: string;
  /** Accessible name of the Next button, for translation. */
  declare nextLabel: string;

  #turn = new MonthTurn(() => this.renderRoot);
  #uiValueKey = '';
  #uiValue: string | [string, string] | null = null;

  constructor() {
    super();
    this.mode = 'single';
    this.value = '';
    this.month = '';
    this.min = undefined;
    this.max = undefined;
    this.unavailable = undefined;
    this.weekStartsOn = undefined;
    this.weekdayFormat = 'short';
    this.locale = undefined;
    this.months = 1;
    this.today = undefined;
    this.fixedWeeks = false;
    this.disabled = false;
    this.readOnly = false;
    this.ariaLabel = null;
    this.previousLabel = 'Previous month';
    this.nextLabel = 'Next month';
  }

  get #ui() { return this.renderRoot?.querySelector<UiCalendar>('ui-calendar') ?? null; }

  /** Moves focus to the date with the Tab stop, or to `date`, turning the months to show it. */
  override focus(options?: FocusOptions) { this.focusDate(undefined, options); }
  focusDate(date?: string, options?: FocusOptions) {
    const ui = this.#ui;
    if (date && ui?.api) { ui.api.focus(date); return; }
    this.renderRoot?.querySelector<HTMLElement>('.day[tabindex="0"]')?.focus(options);
  }

  /** The value as ui-sdk reads it, kept as the same object while the string stays the same. */
  get #valueForUi() {
    const key = `${this.mode}|${this.value}`;
    if (key !== this.#uiValueKey) { this.#uiValueKey = key; this.#uiValue = parseValue(this.mode, this.value); }
    return this.#uiValue;
  }

  protected override updated(changed: PropertyValues<this>) {
    const ui = this.#ui;
    if (!ui) return;
    if (changed.has('month') && /^\d{4}-\d{2}$/.test(this.month ?? '') && ui.month !== this.month) ui.month = this.month;
    if (changed.has('unavailable')) ui.unavailable = this.unavailable ?? [];
  }

  protected override async getUpdateComplete() {
    let done = await super.getUpdateComplete();
    if (inBrowser) {
      await customElements.whenDefined('ui-calendar');
      done = await super.getUpdateComplete();
    }
    return done;
  }

  #onValueChange = (event: Event) => {
    const { value, reason } = (event as CustomEvent<UiDetail>).detail;
    if (reason === 'imperative') return;
    const next = formatValue(value);
    if (next === this.value) return;
    this.value = next;
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  };

  #onMonthChange = (event: Event) => {
    const detail = (event as CustomEvent<UiDetail<string>>).detail;
    if (detail.reason === 'imperative') return;
    const announced = new CustomEvent<CalendarMonthChangeDetail>('sp-month-change', { detail: { month: detail.value, reason: detail.reason }, bubbles: true, composed: true, cancelable: true });
    if (!this.dispatchEvent(announced)) { event.preventDefault(); return; }
    this.month = detail.value;
    this.#turn.handle(detail);
  };

  override render() {
    const parsed = this.#valueForUi;
    const start = Array.isArray(parsed) ? parsed[0] : parsed;
    const months = Math.max(1, Math.min(2, Math.floor(this.months) || 1));
    return html`<ui-calendar class="calendar" part="calendar" mode=${this.mode === 'range' ? 'range' : 'single'} .value=${parsed}
        default-month=${/^\d{4}-\d{2}$/.test(this.month ?? '') ? this.month : start ? start.slice(0, 7) : nothing}
        min=${this.min || nothing} max=${this.max || nothing} today=${this.today || nothing} locale=${this.locale || nothing}
        week-starts-on=${this.weekStartsOn ?? nothing} weekday-format=${this.weekdayFormat || 'short'} months=${months}
        ?fixed-weeks=${this.fixedWeeks} ?disabled=${this.disabled} ?read-only=${this.readOnly} aria-label=${this.ariaLabel || nothing}
        @valuechange=${this.#onValueChange} @monthchange=${this.#onMonthChange}>
      ${renderCalendarBody(months, { previous: this.previousLabel, next: this.nextLabel })}
    </ui-calendar>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-calendar': SpCalendar;
  }
}
