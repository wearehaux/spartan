import { html, nothing, svg } from 'lit';

/** How a calendar selects: one date, or a range from a start to an end. */
export type CalendarMode = 'single' | 'range';
export type CalendarWeekdayFormat = 'narrow' | 'short' | 'long';
/**
 * Dates that cannot be picked, as ui-sdk matchers: an ISO date, `{ from, to }`, `{ weekday: [0, 6] }`,
 * `{ before }`, `{ after }`, a predicate, or an array of these. Weekday 0 is Sunday.
 */
export type DateMatcher = string | { from: string; to: string } | { weekday: number[] } | { before: string } | { after: string } | ((date: string) => boolean);
export type DateMatchers = DateMatcher | DateMatcher[];

/** What the ui-sdk Calendar and Date Picker report in their change events. */
export type UiDetail<T = unknown> = { value: T; reason: string; event?: Event; source?: string };

const ISO = /^\d{4}-\d{2}-\d{2}$/;
/** Whether a string is a plain ISO date such as 2026-10-16. */
export const isIsoDate = (value: unknown): value is string => typeof value === 'string' && ISO.test(value);

/**
 * Parses the public string value. Single mode holds one ISO date. Range mode holds `start,end` (the
 * ui-sdk attribute form). Anything else reads as no selection.
 */
export function parseValue(mode: CalendarMode, value: string | null | undefined): string | [string, string] | null {
  const text = String(value ?? '').trim();
  if (mode === 'range') {
    const [start, end, extra] = text.split(',').map(part => part.trim());
    return extra === undefined && isIsoDate(start) && isIsoDate(end) && start <= end ? [start, end] : null;
  }
  return isIsoDate(text) ? text : null;
}

/** The public string form of a ui-sdk value. */
export function formatValue(value: unknown): string {
  if (Array.isArray(value)) return value.length === 2 && value.every(isIsoDate) ? `${value[0]},${value[1]}` : '';
  return isIsoDate(value) ? value : '';
}

/** Comma-separated dates from the `unavailable` attribute; a property may hold any matcher. */
export const unavailableFromAttribute = {
  fromAttribute: (text: string | null): DateMatchers | undefined => {
    const dates = (text ?? '').split(',').map(part => part.trim()).filter(isIsoDate);
    return dates.length ? dates : undefined;
  },
  toAttribute: () => null,
};

const chevronStart = svg`<path d="m14.5 6-6 6 6 6"/>`;
const chevronEnd = svg`<path d="m9.5 6 6 6-6 6"/>`;
export const glyph = (shapes: unknown, className = 'glyph') =>
  html`<svg class=${className} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes}</svg>`;
export const calendarGlyph = svg`<rect x="3.75" y="5.25" width="16.5" height="15" rx="2.25"/><path d="M3.75 9.75h16.5M8.25 3v4.5M15.75 3v4.5"/>`;

/** Names of the month buttons, so a page can translate them. */
export interface CalendarLabels {
  previous: string;
  next: string;
}

/**
 * The calendar anatomy shared by `sp-calendar` and the `sp-date-picker` popup: a header row with Previous,
 * the heading and Next, then one grid per visible month. Every part is a ui-sdk part, so it must render in
 * the same shadow root as its `ui-calendar` or `ui-date-picker` root.
 */
export function renderCalendarBody(months: number, labels: CalendarLabels) {
  const count = Math.max(1, Math.min(2, Math.floor(months) || 1));
  return html`
    <div class="header" part="header">
      <ui-calendar-previous class="nav-part"><button class="nav" part="previous" type="button" aria-label=${labels.previous}>${glyph(chevronStart)}</button></ui-calendar-previous>
      <ui-calendar-heading class="heading" part="heading"></ui-calendar-heading>
      <ui-calendar-next class="nav-part"><button class="nav" part="next" type="button" aria-label=${labels.next}>${glyph(chevronEnd)}</button></ui-calendar-next>
    </div>
    <div class="months" part="months">
      ${Array.from({ length: count }, (_, offset) => html`
        <ui-calendar-grid class="grid" part="grid" offset=${offset > 0 ? offset : nothing}>
          <ui-calendar-weekdays class="weekdays" part="weekdays"><template><ui-calendar-weekday class="weekday" part="weekday"></ui-calendar-weekday></template></ui-calendar-weekdays>
          <ui-calendar-weeks class="weeks" part="weeks"><template><ui-calendar-day class="day" part="day"></ui-calendar-day></template></ui-calendar-weeks>
        </ui-calendar-grid>`)}
    </div>`;
}

/**
 * Turns the visible month with a short directional slide when a pointer pressed Previous or Next. Keys
 * (arrows, Page Up and Page Down) turn instantly, as keyboard motion should never wait on an animation.
 * The slide is a CSS animation on the `.months` wrapper, so reduced motion and forced colors are handled
 * in the style sheet.
 */
export class MonthTurn {
  #root: () => ParentNode | null;
  constructor(root: () => ParentNode | null) { this.#root = root; }

  /** Call from a `monthchange` listener that did not cancel the change. */
  handle(detail: UiDetail<string>) {
    const pointer = MonthTurn.fromPointer(detail);
    if (!pointer || (detail.reason !== 'previous-press' && detail.reason !== 'next-press')) return;
    const months = this.#root()?.querySelector<HTMLElement>('.months');
    if (!months) return;
    const rtl = getComputedStyle(months).direction === 'rtl';
    // The new month comes in from the side it lives on: later months sit at the inline end.
    const fromEnd = detail.reason === 'next-press';
    months.removeAttribute('data-turn');
    void months.offsetWidth;
    months.setAttribute('data-turn', fromEnd !== rtl ? 'right' : 'left');
    months.addEventListener('animationend', () => months.removeAttribute('data-turn'), { once: true });
  }

  /** Whether a change came from a mouse, pen or touch press rather than a key. */
  static fromPointer(detail: UiDetail<unknown>) {
    const source = detail.source;
    if (source === 'mouse' || source === 'touch' || source === 'pen') return true;
    if (source === 'keyboard' || source === 'virtual') return false;
    const event = detail.event;
    // Chrome dispatches a keyboard activation as a click PointerEvent with an empty pointerType and detail 0.
    if (!(event instanceof MouseEvent)) return false;
    return event.detail > 0 || (typeof PointerEvent !== 'undefined' && event instanceof PointerEvent && !!event.pointerType);
  }
}
