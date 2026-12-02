import {
  createToaster as createCoreToaster,
  type Toast as CoreToast,
  type ToastActionDetails,
  type ToastDismissDetails,
  type ToastDismissReason,
  type ToastOptions as CoreOptions,
  type ToastType as CoreType,
  type Toaster as CoreToaster,
} from '@ui-sdk/core/toast';
import { createOverlays } from '@ui-sdk/core/overlays';
import { inBrowser } from '../shared/ui-sdk.js';

// The imperative toast API. `@ui-sdk/core/toast` and `@ui-sdk/core/overlays` touch no DOM when they load
// (checked by importing them in Node), so this module imports them statically and the package stays safe to
// import on a server. The element-defining entry, `@ui-sdk/web/toast`, is loaded in the browser only by
// `sp-toaster`. On a server every call here is a no-op that returns an empty id, so nothing is queued and no
// state leaks between requests.

/** What a toast is about. `neutral` has no icon; `loading` stays until it is updated or dismissed. */
export type ToastTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'loading';
/** Toast text is a string, or a DOM node for rich content. A node can only live in one place at a time. */
export type ToastContent = string | Node;
export type { ToastActionDetails, ToastDismissDetails, ToastDismissReason };

/** The default time a toast shows, in milliseconds. */
export const TOAST_DEFAULT_DURATION = 5000;
/**
 * The shortest time a toast that has an action stays up. A shorter `duration` is raised to this, so a person
 * has time to reach the button (WCAG 2.2.1 Timing Adjustable). Use `duration: Infinity` for a toast that
 * stays until it is dismissed. Hovering or focusing the stack also pauses every timer.
 */
export const TOAST_ACTION_MIN_DURATION = 10000;

export interface ToastAction {
  /** Button text. */
  label: ToastContent;
  /** Runs when the button is pressed. A returned Promise keeps the toast open and marks the button pending, then closes the toast when it resolves; a rejection keeps the toast. */
  onAction?: (event: Event | undefined, details: ToastActionDetails) => unknown;
  /** Whether pressing the button closes the toast. Defaults to true. */
  dismiss?: boolean;
}

export interface ToastOptions {
  /** Reuses a toast: a toast with this id that is still showing is updated instead of added again. */
  id?: string;
  title?: ToastContent;
  description?: ToastContent;
  /** Defaults to `neutral`. `danger` is announced assertively, every other tone politely. */
  tone?: ToastTone;
  /** Milliseconds the toast shows while nothing pauses it. `Infinity` keeps it until dismissed. Defaults to 5000, `Infinity` for `loading`, and at least `TOAST_ACTION_MIN_DURATION` when there is an action. */
  duration?: number;
  /** How screen readers announce it. Defaults to `assertive` for `danger` and `polite` otherwise. */
  priority?: 'polite' | 'assertive';
  /** A button that does something, such as Undo. */
  action?: ToastAction;
  /** Whether a person can dismiss it: swipe, Escape and the close button. Timers and `dismiss()` still close it. Defaults to true. */
  dismissible?: boolean;
  /** Forces the close button on or off. By default it shows on a toast that stays until dismissed. */
  closeButton?: boolean;
  /** Replaces the tone icon. Mark a slotted `<svg>` `aria-hidden`. */
  icon?: Node;
  /** Anything else you want to keep with the toast. */
  data?: unknown;
  /** Runs when the toast closes, with the reason. Call `details.cancel()` to keep it. */
  onDismiss?: (details: ToastDismissDetails) => void;
}

/** A message, or the options for a toast, or a function of the settled value that returns either. */
type PromiseMessage<Value> = ToastContent | ToastOptions | ((value: Value) => ToastContent | ToastOptions);

/** A toast as the queue holds it. `type` uses ui-sdk names: `default` is neutral and `error` is danger. */
export type ToastItem = CoreToast<ToastContent>;

/** The queue and the functions that add to it. `toast` is the shared one; `createToaster()` makes another. */
export interface Toaster {
  (message: ToastContent | ToastOptions, options?: ToastOptions): string;
  neutral(message: ToastContent | ToastOptions, options?: ToastOptions): string;
  info(message: ToastContent | ToastOptions, options?: ToastOptions): string;
  success(message: ToastContent | ToastOptions, options?: ToastOptions): string;
  warning(message: ToastContent | ToastOptions, options?: ToastOptions): string;
  danger(message: ToastContent | ToastOptions, options?: ToastOptions): string;
  /** Alias of `danger`. */
  error(message: ToastContent | ToastOptions, options?: ToastOptions): string;
  loading(message: ToastContent | ToastOptions, options?: ToastOptions): string;
  /** A loading toast for a Promise, then a success or danger toast when it settles. Without a `success` or `error` message the toast closes. A toast dismissed while loading stays closed. */
  promise<Value>(
    promise: Promise<Value> | (() => Promise<Value>),
    messages: { loading: ToastContent | ToastOptions; success?: PromiseMessage<Value>; error?: PromiseMessage<unknown> },
    options?: ToastOptions,
  ): string;
  /** Changes a showing toast and restarts its timer. Returns whether it was still there. */
  update(id: string, options: ToastContent | ToastOptions): boolean;
  /** Closes one toast, or every toast without an id. */
  dismiss(id?: string): void;
  /** The queued toasts, newest first. The same array until something changes. */
  toasts(): readonly ToastItem[];
  /** Calls `listener` when a toast is added, updated or closed. Returns a function that stops it. */
  subscribe(listener: () => void): () => void;
}

export interface ToasterOptions {
  /** Default duration in milliseconds. Defaults to 5000. */
  duration?: number;
}

/** What `sp-toaster` reads back from a toast it renders. */
export interface ToastExtras {
  icon?: Node;
  closeButton?: boolean;
  data?: unknown;
}
type StoredData = { sp: ToastExtras };

const typeOf: Record<ToastTone, CoreType> = { neutral: 'default', info: 'info', success: 'success', warning: 'warning', danger: 'error', loading: 'loading' };
/** The tone for a ui-sdk toast type. */
export const toneOf = (type: string): ToastTone => (type === 'error' ? 'danger' : type === 'default' ? 'neutral' : (type as ToastTone));

export interface ToastDismissInfo {
  id: string;
  tone: ToastTone;
  title: ToastContent | undefined;
  reason: ToastDismissReason;
  details: ToastDismissDetails;
}
type DismissListener = (info: ToastDismissInfo) => void;

const cores = new WeakMap<object, CoreToaster<ToastContent>>();
const listeners = new WeakMap<object, Set<DismissListener>>();
// A registry no `<ui-overlay-host>` renders, so an app that also uses ui-sdk's own host never shows our toasts twice.
const overlays = createOverlays();
let counter = 0;

/** The ui-sdk queue behind a toaster, for the `sp-toaster` element. */
export const coreOf = (toaster: Toaster): CoreToaster<ToastContent> | undefined => cores.get(toaster);

/** Subscribes to dismissals of a toaster's toasts. Internal: `sp-toaster` turns them into the cancelable `sp-toast-dismiss` event. */
export function onToastDismiss(toaster: Toaster, listener: DismissListener): () => void {
  let set = listeners.get(toaster);
  if (!set) listeners.set(toaster, (set = new Set()));
  set.add(listener);
  return () => set!.delete(listener);
}

const isOptions = (value: unknown): value is ToastOptions =>
  typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype;

function serverToaster(): Toaster {
  const fn = (() => '') as unknown as Toaster;
  for (const name of ['neutral', 'info', 'success', 'warning', 'danger', 'error', 'loading', 'promise'] as const) (fn as unknown as Record<string, unknown>)[name] = () => '';
  fn.update = () => false;
  fn.dismiss = () => {};
  fn.toasts = () => [];
  fn.subscribe = () => () => {};
  return fn;
}

/**
 * Creates a queue of toasts and the functions that add to it. Most apps use the shared `toast`. Create
 * another for a second `sp-toaster` that shows its own toasts, and give it to that element as `.toaster`.
 * On a server this returns a toaster whose calls do nothing.
 */
export function createToaster(options: ToasterOptions = {}): Toaster {
  if (!inBrowser) return serverToaster();
  const defaultDuration = options.duration ?? TOAST_DEFAULT_DURATION;
  const core = createCoreToaster<ToastContent>({ duration: defaultDuration, overlays });

  // Turns public options into ui-sdk options: the tone becomes a type, the extras travel in `data`, an
  // actionable toast gets a minimum duration, and dismissal reaches the element's cancelable event.
  function convert(input: ToastContent | ToastOptions, extra: ToastOptions | undefined, tone: ToastTone | undefined, forceId: string | undefined): { id: string; options: CoreOptions<ToastContent> } {
    const merged: ToastOptions = { ...(isOptions(input) ? input : { title: input }), ...extra };
    if (tone) merged.tone = tone;
    const id = merged.id ?? forceId ?? `sp-toast-${++counter}`;
    const previous = core.toasts().find(item => item.id === id);
    const { tone: wantedTone, icon, closeButton, data, onDismiss, ...rest } = merged;
    const out: CoreOptions<ToastContent> = { ...rest, id };
    if (wantedTone) out.type = typeOf[wantedTone];
    const type = out.type ?? previous?.type ?? 'default';
    const typeChanged = !!previous && type !== previous.type;
    const hasAction = (rest.action ?? previous?.action) !== undefined;
    const baseDuration = rest.duration ?? (typeChanged ? undefined : previous?.duration) ?? (type === 'loading' ? Infinity : defaultDuration);
    if (hasAction && Number.isFinite(baseDuration) && baseDuration < TOAST_ACTION_MIN_DURATION) out.duration = TOAST_ACTION_MIN_DURATION;
    const before = (previous?.data as StoredData | undefined)?.sp;
    const sp: ToastExtras = { ...before };
    if ('icon' in merged) sp.icon = icon;
    if ('closeButton' in merged) sp.closeButton = closeButton;
    if ('data' in merged) sp.data = data;
    out.data = { sp } satisfies StoredData;
    // An update that does not pass `onDismiss` keeps the one the toast was created with.
    if (onDismiss || !previous) {
      out.onDismiss = details => {
        onDismiss?.(details);
        if (details.canceled) return;
        const toast = core.toasts().find(item => item.id === id);
        const info: ToastDismissInfo = { id, tone: toneOf(toast?.type ?? type), title: toast?.title, reason: details.reason, details };
        for (const listener of listeners.get(api) ?? []) listener(info);
      };
    }
    return { id, options: out };
  }

  const typed = (tone?: ToastTone) => (message: ToastContent | ToastOptions, extra?: ToastOptions) => {
    return core(convert(message, extra, tone, undefined).options);
  };

  // A settled message is converted with its tone, so an action on it gets the minimum duration even though
  // the toast changes type from loading.
  const message = (value: PromiseMessage<never> | undefined, id: string, tone: ToastTone) => {
    if (value === undefined) return undefined;
    if (typeof value === 'function') return (result: unknown) => convert((value as (v: unknown) => ToastContent | ToastOptions)(result), undefined, tone, id).options;
    return convert(value, undefined, tone, id).options;
  };

  const api = Object.assign(
    ((messageOrOptions: ToastContent | ToastOptions, extra?: ToastOptions) => typed()(messageOrOptions, extra)) as Toaster,
    {
      neutral: typed('neutral'),
      info: typed('info'),
      success: typed('success'),
      warning: typed('warning'),
      danger: typed('danger'),
      error: typed('danger'),
      loading: typed('loading'),
      promise<Value>(promise: Promise<Value> | (() => Promise<Value>), messages: Parameters<Toaster['promise']>[1], extra?: ToastOptions) {
        const id = extra?.id ?? `sp-toast-${++counter}`;
        const { options: loading } = convert(messages.loading, extra, 'loading', id);
        const success = message(messages.success as PromiseMessage<never> | undefined, id, 'success');
        const failure = message(messages.error as PromiseMessage<never> | undefined, id, 'danger');
        // Each settled message is already converted, so it goes to ui-sdk as options; a missing one closes the toast.
        return core.promise(promise, { loading, success: success as never, error: failure as never });
      },
      update(id: string, options: ToastContent | ToastOptions) {
        if (!core.toasts().some(item => item.id === id)) return false;
        return core.update(id, convert(options, undefined, undefined, id).options);
      },
      dismiss: (id?: string) => core.dismiss(id),
      toasts: () => core.toasts() as readonly ToastItem[],
      subscribe: (listener: () => void) => core.subscribe(listener),
    },
  );
  cores.set(api, core);
  return api;
}

/**
 * Shows a toast from anywhere: `toast('Saved')`, `toast.success(...)`, `toast.promise(save(), { loading, success, error })`.
 * Needs one `<sp-toaster>` on the page to show it. On a server every call does nothing and returns `''`.
 */
export const toast: Toaster = createToaster();
