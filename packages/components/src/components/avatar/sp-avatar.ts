import { LitElement, html, nothing } from 'lit';
import { avatarStyles } from './sp-avatar.styles.js';

export type AvatarSize = 'sm' | 'md' | 'lg' | 'xl';
export type AvatarShape = 'circle' | 'square';
export type AvatarStatus = 'online' | 'away' | 'busy' | 'offline';
export type AvatarImageState = 'none' | 'loading' | 'loaded' | 'error';

const STATUS_LABELS: Record<AvatarStatus, string> = { online: 'Online', away: 'Away', busy: 'Busy', offline: 'Offline' };

/** Up to two initials: first letters of the first and last words of a name. */
export function initialsFromName(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '';
  const first = Array.from(words[0])[0] ?? '';
  const last = words.length > 1 ? Array.from(words[words.length - 1])[0] ?? '' : '';
  return (first + last).toLocaleUpperCase();
}

/**
 * Static identity avatar. Fallback chain: image, then initials derived from `name`, then the default
 * slot, then a generic person glyph. A failed or pending image never leaves the box empty.
 * Not interactive: wrap it in your own button or link when it needs to act.
 */
export class SpAvatar extends LitElement {
  static override styles = avatarStyles;
  static override properties = {
    src: { reflect: true }, alt: { reflect: true }, name: { reflect: true },
    size: { reflect: true }, shape: { reflect: true }, status: { reflect: true },
    statusLabel: { attribute: 'status-label' },
    imageState: { attribute: 'image-state', reflect: true },
  };
  declare src: string;
  declare alt: string | undefined;
  declare name: string;
  declare size: AvatarSize;
  declare shape: AvatarShape;
  declare status: AvatarStatus | undefined;
  /** Overrides the built-in English status text appended to the accessible name. */
  declare statusLabel: string | undefined;
  /** Read-only: `none` without a src, `loading`, `loaded`, or `error` (initials or slot shown). */
  declare imageState: AvatarImageState;
  constructor() { super(); this.src = ''; this.name = ''; this.size = 'md'; this.shape = 'circle'; this.imageState = 'none'; }

  protected override willUpdate(changed: Map<PropertyKey, unknown>) {
    if (changed.has('src')) this.imageState = this.src ? 'loading' : 'none';
  }
  private onLoad = () => { this.imageState = 'loaded'; this.dispatchEvent(new Event('load')); };
  private onError = () => { this.imageState = 'error'; this.dispatchEvent(new Event('error')); };

  /** Accessible name: `alt` wins over `name`; the status text is appended. Empty means decorative. */
  private get accessibleName() {
    const base = (this.alt ?? '').trim() || this.name.trim();
    const status = this.status ? (this.statusLabel || STATUS_LABELS[this.status]) : '';
    return [base, status].filter(Boolean).join(', ');
  }

  protected override render() {
    const label = this.accessibleName;
    const initials = initialsFromName(this.name);
    const showImage = this.src && this.imageState !== 'error';
    return html`<span class="root" part="root" data-state=${this.imageState} role=${label ? 'img' : nothing} aria-label=${label || nothing}>
      <span class="frame" part="frame">
        <span class="fallback" part="fallback">${initials
          ? html`<span class="initials" part="initials" aria-hidden="true">${initials}</span>`
          : html`<slot><span class="icon" part="icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4.4 3.6-7 8-7s8 2.6 8 7z"/></svg></span></slot>`}</span>
        ${showImage ? html`<img class="image" part="image" src=${this.src} alt="" decoding="async" @load=${this.onLoad} @error=${this.onError} />` : nothing}
      </span>
      ${this.status ? html`<span class="status" part="status" data-status=${this.status}></span>` : nothing}
    </span>`;
  }
}
declare global { interface HTMLElementTagNameMap { 'sp-avatar': SpAvatar; } }
