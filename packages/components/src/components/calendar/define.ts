import { SpCalendar } from './sp-calendar.js';
if (!customElements.get('sp-calendar')) customElements.define('sp-calendar', SpCalendar);
export { SpCalendar };
export type { CalendarMonthChangeDetail } from './sp-calendar.js';
export type { CalendarMode, CalendarWeekdayFormat, DateMatcher, DateMatchers } from './calendar-parts.js';
