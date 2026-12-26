import { SpDatePicker } from './sp-date-picker.js';
import { SpDatePickerPreset } from './sp-date-picker-preset.js';
for (const [name, element] of [['sp-date-picker', SpDatePicker], ['sp-date-picker-preset', SpDatePickerPreset]] as const)
  if (!customElements.get(name)) customElements.define(name, element);
export { SpDatePicker, SpDatePickerPreset };
export type { DatePickerPreset, DatePickerSize, DatePickerAppearance } from './sp-date-picker.js';
export type { CalendarMode, CalendarWeekdayFormat, DateMatcher, DateMatchers } from '../calendar/calendar-parts.js';
