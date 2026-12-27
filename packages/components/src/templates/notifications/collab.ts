import { icon as drawIcon } from '../../icons/icon.js';
import { arrowBendUpLeftBold, bellBold, caretDownBold, chatCircleBold, checkBold, checkCircleBold, checksBold, pencilSimpleBold, plusBold, smileyBold, trashBold, trayBold, uploadSimpleBold, userPlusBold, xBold } from '../../icons/phosphor.js';

/**
 * Helpers the collaboration templates share (Notifications, Comments, Activity feed): time parsing,
 * localized relative and day labels, a JSON attribute converter and a small inline icon set.
 */

/** A point in time: a Date, epoch milliseconds, an ISO string, or an offset from now such as `-5m`, `-2h`, `-3d`. */
export type TimeInput = Date | number | string;

const OFFSET = /^(-?\d+(?:\.\d+)?)\s*(s|m|h|d|w)$/;
const UNIT_MS: Record<string, number> = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000, w: 604_800_000 };

/** Epoch milliseconds for a time value. Offsets such as `-5m` are relative to `now`. */
export function toTime(value: TimeInput | undefined, now: number): number {
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    const offset = OFFSET.exec(value.trim());
    if (offset) return now + Number(offset[1]) * UNIT_MS[offset[2]];
    const parsed = Date.parse(value);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return now;
}

const STEPS: [Intl.RelativeTimeFormatUnit, number][] = [['second', 60], ['minute', 60], ['hour', 24], ['day', 7], ['week', 4.35], ['month', 12], ['year', Infinity]];

/** "now", "5 minutes ago", "yesterday", "3 weeks ago", localized through Intl.RelativeTimeFormat. */
export function relativeTime(time: number, now: number, locale?: string, style: Intl.RelativeTimeFormatStyle = 'long'): string {
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style });
  let delta = (time - now) / 1000;
  if (Math.abs(delta) < 45) return rtf.format(0, 'second');
  for (const [unit, size] of STEPS) {
    if (Math.abs(delta) < size) return rtf.format(Math.round(delta), unit);
    delta /= size;
  }
  return rtf.format(Math.round(delta), 'year');
}

/** The full date and time, for a `title` and the `datetime` attribute's human form. */
export const fullTime = (time: number, locale?: string) =>
  new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(time);

/** The time of day, for rows already grouped under a day heading. */
export const clockTime = (time: number, locale?: string) =>
  new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }).format(time);

const startOfDay = (time: number) => { const d = new Date(time); d.setHours(0, 0, 0, 0); return d.getTime(); };

/** A stable key for the local calendar day of a time. */
export const dayKey = (time: number) => String(startOfDay(time));

/** "Today", "Yesterday", or a weekday and date such as "Monday, March 3", localized through Intl. */
export function dayLabel(time: number, now: number, locale?: string): string {
  const days = Math.round((startOfDay(time) - startOfDay(now)) / 86_400_000);
  if (days === 0 || days === -1) {
    const text = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(days, 'day');
    return text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
  }
  const sameYear = new Date(time).getFullYear() === new Date(now).getFullYear();
  return new Intl.DateTimeFormat(locale, { weekday: 'long', month: 'long', day: 'numeric', year: sameYear ? undefined : 'numeric' }).format(time);
}

/** A property converter that reads a JSON attribute, so plain HTML can carry the data. */
export const jsonArray = {
  fromAttribute(value: string | null) {
    if (!value) return [];
    try { const parsed = JSON.parse(value); return Array.isArray(parsed) ? parsed : []; } catch { return []; }
  },
  toAttribute(value: unknown) { return JSON.stringify(value ?? []); },
};

/** A property converter that reads a JSON object attribute. */
export const jsonObject = {
  fromAttribute(value: string | null) {
    if (!value) return undefined;
    try { const parsed = JSON.parse(value); return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : undefined; } catch { return undefined; }
  },
  toAttribute(value: unknown) { return value == null ? null : JSON.stringify(value); },
};

/** Whether the person prefers reduced motion. */
export const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export type CollabIcon = 'bell' | 'check' | 'check-all' | 'reply' | 'smile' | 'comment' | 'edit' | 'create' | 'delete' | 'status' | 'member' | 'upload' | 'chevron' | 'inbox' | 'x';

const PATHS: Record<CollabIcon, string> = {
  bell: bellBold,
  check: checkBold,
  'check-all': checksBold,
  reply: arrowBendUpLeftBold,
  smile: smileyBold,
  comment: chatCircleBold,
  edit: pencilSimpleBold,
  create: plusBold,
  delete: trashBold,
  status: checkCircleBold,
  member: userPlusBold,
  upload: uploadSimpleBold,
  chevron: caretDownBold,
  inbox: trayBold,
  x: xBold,
};

/** A decorative icon. It is hidden from assistive technology; name the control that holds it. */
export const icon = (name: CollabIcon) => drawIcon(PATHS[name], 'icon');
