import { html, svg, type SVGTemplateResult } from 'lit';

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

const PATHS: Record<CollabIcon, SVGTemplateResult> = {
  bell: svg`<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>`,
  check: svg`<path d="M20 6 9 17l-5-5"/>`,
  'check-all': svg`<path d="M18 6 7 17l-5-5"/><path d="m22 10-7.5 7.5L13 16"/>`,
  reply: svg`<path d="M9 17 4 12l5-5"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/>`,
  smile: svg`<circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><path d="M9 9h.01M15 9h.01"/>`,
  comment: svg`<path d="M21 12a8 8 0 0 1-11.8 7L3 21l2-6.2A8 8 0 1 1 21 12z"/>`,
  edit: svg`<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>`,
  create: svg`<path d="M12 5v14M5 12h14"/>`,
  delete: svg`<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/>`,
  status: svg`<circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/>`,
  member: svg`<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0"/><path d="M19 8v6M16 11h6"/>`,
  upload: svg`<path d="M12 15V3"/><path d="m7 8 5-5 5 5"/><path d="M5 15v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4"/>`,
  chevron: svg`<path d="m6 9 6 6 6-6"/>`,
  inbox: svg`<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6z"/>`,
  x: svg`<path d="M18 6 6 18M6 6l12 12"/>`,
};

/** A decorative stroke icon. It is hidden from assistive technology; name the control that holds it. */
export const icon = (name: CollabIcon) =>
  html`<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${PATHS[name]}</svg>`;
