import { LitElement, html, type PropertyValues } from 'lit';
import { toasterStyles } from './sp-toaster.styles.js';
import { inBrowser } from '../shared/ui-sdk.js';
import { coreOf, onToastDismiss, toast as sharedToast, toneOf, type ToastContent, type ToastDismissReason, type ToastExtras, type ToastItem, type ToastTone, type Toaster } from './toast.js';

if (inBrowser) void import('@ui-sdk/web/toast');

/** Where the stack sits. `start` and `end` follow the writing direction. */
export type ToasterPlacement = 'top-start' | 'top-center' | 'top-end' | 'bottom-start' | 'bottom-center' | 'bottom-end';

export interface ToastDismissDetail {
  /** The id `toast()` returned. */
  id: string;
  tone: ToastTone;
  title: ToastContent | undefined;
  /** `timeout`, `close-press`, `swipe`, `escape-key`, `action` or `imperative`. */
  reason: ToastDismissReason;
}

type UiToastRegion = HTMLElement & { api?: { focus(): boolean } };

const placements: readonly ToasterPlacement[] = ['top-start', 'top-center', 'top-end', 'bottom-start', 'bottom-center', 'bottom-end'];
const toneNames: Record<ToastTone, string> = { neutral: '', info: 'Information', success: 'Success', warning: 'Warning', danger: 'Error', loading: 'Loading' };

// The tone icons share the alert glyphs. They are static markup inside the region's `<template>`, which ui-sdk
// clones once per toast, so nothing in here can be a Lit binding. Names are set in `renderToast`.
const glyph = (name: string, shapes: string) =>
  `<svg data-icon="${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" role="img">${shapes}</svg>`;
const template = `
  <ui-toast>
    <span class="media" data-slot="media" part="icon">
      ${glyph('info', '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>')}
      ${glyph('success', '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.8 2.8L16 9.8"/>')}
      ${glyph('warning', '<path d="M12 4 3.5 19h17L12 4Z"/><path d="M12 10v4"/><path d="M12 16.5h.01"/>')}
      ${glyph('danger', '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5"/><path d="M12 16h.01"/>')}
      <span class="ring" data-icon="loading" role="img"></span>
      <span data-slot="custom-icon"></span>
    </span>
    <div class="content" data-slot="stack" part="content">
      <ui-toast-title part="title"></ui-toast-title>
      <ui-toast-description part="description"></ui-toast-description>
    </div>
    <ui-toast-action part="action"><button type="button"></button></ui-toast-action>
    <ui-toast-close part="close"><button type="button" aria-label="Dismiss"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></ui-toast-close>
  </ui-toast>`;

/**
 * The region that shows toasts, built on ui-sdk Toast. Place one `<sp-toaster>` near the root of the page,
 * then call `toast()` from anywhere (an event handler, a fetch callback, another module) to show a message.
 * No per-toast markup is needed: a toast is data (`title`, `description`, `tone`, `action`) and the element
 * renders it. For rich content pass a DOM node as the title, description, action label or icon.
 *
 * The whole `ui-toast-region` tree renders in this element's shadow root, so a page needs no
 * `<ui-overlay-host>`. The shared `toast` queue is private to Spartan (it uses its own overlay registry, so an
 * app that also mounts ui-sdk's host never shows a toast twice). Give a second element its own queue with
 * `.toaster=${createToaster()}`; two elements on one queue would show every toast twice.
 *
 * Behavior (ui-sdk): newest toast in front; older ones peek behind it and stack out when the pointer or focus is
 * in the stack, or always with `expanded`; only `limit` toasts show and the rest wait their turn with timers
 * stopped. Timers pause while the pointer or focus is in the stack, the window loses focus, or the page is hidden.
 * Swipe toward the edge the stack sits on (and toward its aligned edge) to dismiss; Escape dismisses the focused
 * toast. The `hotkey` (F6 by default) moves focus to the newest toast and back; Tab walks the toasts and their
 * buttons.
 *
 * Announcements: toasts are announced once through shared live regions outside the visible stack, politely for
 * every tone and assertively for `danger`. The stack is a landmark named by `label` while it has toasts.
 * A toast with an action stays at least 10 seconds (`TOAST_ACTION_MIN_DURATION`); use `duration: Infinity` for a
 * persistent one, which gets a close button.
 *
 * Spacing, type, radius, border, shadow and colors come from generated Spartan tokens, so Style, scheme, contrast,
 * hue, Density and a nested or inherited `dir` all apply. Reduced motion drops the movement and keeps a fade.
 *
 * @fires sp-toast-dismiss - A toast is about to close. Bubbles, is composed and cancelable: call `preventDefault()` to keep it open (a timeout then starts its countdown again). `detail` is `{ id, tone, title, reason }`.
 * @csspart region - The `ui-toast-region` element.
 * @csspart icon - The tone icon wrapper.
 * @csspart content - The wrapper around title and description.
 * @csspart title - The title.
 * @csspart description - The description.
 * @csspart action - The action wrapper; its button is the first button inside it.
 * @csspart close - The close button wrapper.
 */
export class SpToaster extends LitElement {
  static override styles = toasterStyles;

  static override properties = {
    placement: { reflect: true },
    limit: { type: Number, reflect: true },
    expanded: { type: Boolean, reflect: true },
    hotkey: { reflect: true },
    label: { reflect: true },
    closeButton: { type: Boolean, attribute: 'close-button', reflect: true },
    dismissLabel: { attribute: 'dismiss-label' },
    pendingLabel: { attribute: 'pending-label' },
    toneLabels: { attribute: false },
    toaster: { attribute: false },
  };

  /** Where the stack sits: a side (`top` or `bottom`) and an alignment (`start`, `center` or `end`, which follow the writing direction). */
  declare placement: ToasterPlacement;
  /** How many toasts show at once. Older ones wait, with their timers stopped, until there is room. */
  declare limit: number;
  /** Keeps the stack stacked out. Otherwise it expands while the pointer or focus is in it. */
  declare expanded: boolean;
  /** The key that moves focus to the newest toast and back, such as `F6` or `alt+t`. `none` (or empty) turns it off. */
  declare hotkey: string;
  /** Accessible name of the notifications landmark. Set it in the page's language. */
  declare label: string;
  /** Shows a close button on every dismissible toast. By default only a toast that stays until dismissed has one; a toast's own `closeButton` wins. Applies to toasts shown afterwards. */
  declare closeButton: boolean;
  /** Accessible name of the close button. */
  declare dismissLabel: string;
  /** What screen readers hear once an action or close button has been pending for a second. */
  declare pendingLabel: string;
  /** Text names of the tone icons, for assistive technology. Merge over the English defaults. */
  declare toneLabels: Partial<Record<ToastTone, string>> | undefined;
  /** The queue to show. Defaults to the shared `toast`; pass a `createToaster()` queue for a second, separate stack. */
  declare toaster: Toaster | undefined;

  #unfollow: (() => void) | undefined;
  #followed: Toaster | undefined;

  constructor() {
    super();
    this.placement = 'bottom-end';
    this.limit = 3;
    this.expanded = false;
    this.hotkey = 'F6';
    this.label = 'Notifications';
    this.closeButton = false;
    this.dismissLabel = 'Dismiss';
    this.pendingLabel = 'Loading';
    this.toneLabels = undefined;
    this.toaster = undefined;
  }

  get #queue(): Toaster {
    return this.toaster ?? sharedToast;
  }

  /** The queue this region shows: `toaster` when set, otherwise the shared `toast`. Read-only. */
  get queue(): Toaster {
    return this.#queue;
  }

  /** Moves focus to the newest toast, or back to where it was. Returns false when there are no toasts. */
  focusToasts(): boolean {
    return (this.renderRoot.querySelector('ui-toast-region') as UiToastRegion | null)?.api?.focus() ?? false;
  }

  override connectedCallback() {
    super.connectedCallback();
    this.#follow();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#unfollow?.();
    this.#unfollow = this.#followed = undefined;
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('toaster') && this.isConnected) this.#follow();
  }

  override render() {
    const queue = coreOf(this.#queue);
    // On a server there is no document to build the template with, and no queue to show.
    if (!queue || !inBrowser) return html``;
    const [side, align] = (placements.includes(this.placement) ? this.placement : 'bottom-end').split('-');
    const limit = Math.max(1, Math.floor(this.limit) || 3);
    const hotkey = this.hotkey.trim() || 'none';
    // The template is static markup that ui-sdk clones for each toast (see `template`), so it goes in as a
    // string through a template element.
    return html`<ui-toast-region
      part="region"
      .toaster=${queue}
      .renderToast=${this.#renderToast}
      side=${side}
      align=${align}
      max-visible=${limit}
      ?expanded=${this.expanded}
      shortcut=${hotkey}
      aria-label=${this.label}
      pending-announcement=${this.pendingLabel}
    >${this.#template()}</ui-toast-region>`;
  }

  #templateNode: HTMLTemplateElement | undefined;
  #template() {
    if (!this.#templateNode) {
      const node = document.createElement('template');
      node.innerHTML = template;
      this.#templateNode = node;
    }
    return this.#templateNode;
  }

  // Dismissals reach the element as a cancelable event.
  #follow() {
    const queue = this.#queue;
    if (this.#followed === queue && this.#unfollow) return;
    this.#unfollow?.();
    this.#followed = queue;
    this.#unfollow = onToastDismiss(queue, info => {
      const detail: ToastDismissDetail = { id: info.id, tone: info.tone, title: info.title, reason: info.reason };
      const proceed = this.dispatchEvent(new CustomEvent<ToastDismissDetail>('sp-toast-dismiss', { detail, bubbles: true, composed: true, cancelable: true }));
      if (!proceed) info.details.cancel();
    });
  }

  // Runs for each toast element when it shows and after every update: icon names, a custom icon, the close button.
  #renderToast = (item: ToastItem, el: HTMLElement) => {
    const tone = toneOf(item.type);
    const extras = ((item.data as { sp?: ToastExtras } | undefined)?.sp ?? {}) as ToastExtras;
    const names = { ...toneNames, ...this.toneLabels };
    for (const icon of el.querySelectorAll<HTMLElement>('.media [data-icon]')) icon.setAttribute('aria-label', names[icon.dataset.icon as ToastTone] ?? '');
    const custom = el.querySelector('[data-slot="custom-icon"]');
    custom?.replaceChildren(...(extras.icon ? [extras.icon] : []));
    el.toggleAttribute('data-custom-icon', Boolean(extras.icon));
    const close = el.querySelector<HTMLElement>('ui-toast-close');
    if (close) {
      close.hidden = !(item.dismissible !== false && (extras.closeButton ?? (this.closeButton || item.duration === Infinity)));
      close.querySelector('button')?.setAttribute('aria-label', this.dismissLabel.trim() || 'Dismiss');
    }
    el.dataset.tone = tone;
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-toaster': SpToaster;
  }
}
