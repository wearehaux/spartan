import { LitElement, html, nothing } from 'lit';
import { kbdStyles } from './sp-kbd.styles.js';

export type KbdSize = 'sm' | 'md';
export type KbdPlatform = 'auto' | 'apple' | 'other';

type Cap = { glyph: string; text: string };

// Named keys. `apple` and `other` give the glyph shown on the cap, and `text` is the spoken name.
// A key that is not listed is shown as typed (uppercased when it is a single letter) and spoken as typed.
const named: Record<string, { apple: Cap; other: Cap }> = {
  mod: { apple: { glyph: '⌘', text: 'Command' }, other: { glyph: 'Ctrl', text: 'Control' } },
  cmd: { apple: { glyph: '⌘', text: 'Command' }, other: { glyph: 'Win', text: 'Windows' } },
  meta: { apple: { glyph: '⌘', text: 'Command' }, other: { glyph: 'Win', text: 'Windows' } },
  ctrl: { apple: { glyph: '⌃', text: 'Control' }, other: { glyph: 'Ctrl', text: 'Control' } },
  alt: { apple: { glyph: '⌥', text: 'Option' }, other: { glyph: 'Alt', text: 'Alt' } },
  option: { apple: { glyph: '⌥', text: 'Option' }, other: { glyph: 'Alt', text: 'Alt' } },
  shift: { apple: { glyph: '⇧', text: 'Shift' }, other: { glyph: 'Shift', text: 'Shift' } },
  enter: { apple: { glyph: '↵', text: 'Enter' }, other: { glyph: 'Enter', text: 'Enter' } },
  return: { apple: { glyph: '↵', text: 'Return' }, other: { glyph: 'Enter', text: 'Enter' } },
  esc: { apple: { glyph: 'esc', text: 'Escape' }, other: { glyph: 'Esc', text: 'Escape' } },
  escape: { apple: { glyph: 'esc', text: 'Escape' }, other: { glyph: 'Esc', text: 'Escape' } },
  tab: { apple: { glyph: '⇥', text: 'Tab' }, other: { glyph: 'Tab', text: 'Tab' } },
  backspace: { apple: { glyph: '⌫', text: 'Backspace' }, other: { glyph: 'Backspace', text: 'Backspace' } },
  delete: { apple: { glyph: '⌦', text: 'Delete' }, other: { glyph: 'Del', text: 'Delete' } },
  space: { apple: { glyph: '␣', text: 'Space' }, other: { glyph: 'Space', text: 'Space' } },
  up: { apple: { glyph: '↑', text: 'Up arrow' }, other: { glyph: '↑', text: 'Up arrow' } },
  down: { apple: { glyph: '↓', text: 'Down arrow' }, other: { glyph: '↓', text: 'Down arrow' } },
  left: { apple: { glyph: '←', text: 'Left arrow' }, other: { glyph: '←', text: 'Left arrow' } },
  right: { apple: { glyph: '→', text: 'Right arrow' }, other: { glyph: '→', text: 'Right arrow' } },
};

/** True on macOS, iOS and iPadOS. Reads the platform lazily so server rendering stays safe. */
function isApplePlatform() {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  return /mac|iphone|ipad|ipod/i.test(nav.userAgentData?.platform || nav.platform || '');
}

/** Splits a `keys` string such as "mod+shift+k" into caps. A literal plus is written "mod++" or "plus". */
export function parseKeys(keys: string, apple: boolean): Cap[] {
  const parts = keys.trim().replace(/\+\+$/, '+plus').split('+').map(part => part.trim()).filter(Boolean);
  return parts.map(part => {
    const lower = part.toLowerCase();
    if (lower === 'plus') return { glyph: '+', text: 'Plus' };
    const entry = named[lower];
    if (entry) return apple ? entry.apple : entry.other;
    const shown = part.length === 1 ? part.toUpperCase() : part;
    return { glyph: shown, text: shown };
  });
}

/**
 * A keyboard key cap. Renders a native `<kbd>` in its shadow root. It is not interactive and not focusable.
 *
 * Set `keys` to a combination such as `mod+k` to render a group of caps, one native `<kbd>` per key inside a
 * wrapping `<kbd>`, which is how HTML marks up a key combination. `mod` shows the Command symbol on Apple
 * platforms and Ctrl elsewhere. Each cap shows a glyph that is hidden from assistive technology, plus visually
 * hidden text, so a screen reader announces "Command plus K" rather than a bare symbol.
 *
 * Without `keys`, the default slot holds a single custom key. Give a symbol an accessible name by slotting
 * a visually hidden text alongside it.
 *
 * Height, type, padding, and corner radius come from the Density and Style collections, so the toolbar changes them.
 *
 * @slot - A single custom key, used when `keys` is empty.
 * @csspart group - The wrapping `<kbd>` of a `keys` combination.
 * @csspart key - Each key cap, the native `<kbd>` that holds the glyph.
 */
export class SpKbd extends LitElement {
  static override styles = kbdStyles;

  static override properties = {
    keys: { reflect: true },
    size: { reflect: true },
    platform: { reflect: true },
  };

  /** A combination such as `mod+k` or `shift+enter`. Empty renders the default slot as one key. */
  declare keys: string;
  /** Cap height and type size. `sm` is 20 px, `md` is 24 px. */
  declare size: KbdSize;
  /** Which symbols `mod` and the modifier keys use. `auto` detects the platform in the browser. */
  declare platform: KbdPlatform;

  constructor() {
    super();
    this.keys = '';
    this.size = 'md';
    this.platform = 'auto';
  }

  override render() {
    const keys = this.keys.trim();
    if (!keys) return html`<kbd class="key" part="key"><slot></slot></kbd>`;
    const apple = this.platform === 'apple' || (this.platform === 'auto' && isApplePlatform());
    const caps = parseKeys(keys, apple);
    return html`<kbd class="group" part="group">${caps.map(
      (cap, index) => html`${index > 0 ? html`<span class="sr"> plus </span>` : nothing}<kbd class="key" part="key"><span aria-hidden="true">${cap.glyph}</span><span class="sr">${cap.text}</span></kbd>`,
    )}</kbd>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-kbd': SpKbd;
  }
}
