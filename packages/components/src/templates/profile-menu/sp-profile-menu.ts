import { LitElement, html, nothing, svg, type PropertyValues } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { styles } from './sp-profile-menu.styles.js';
import '../../components/dropdown-menu/define.js';
import '../../components/avatar/define.js';
import '../../components/kbd/define.js';

export type ProfileMenuTheme = 'system' | 'light' | 'dark';
export type ProfileMenuTrigger = 'full' | 'avatar';

export interface ProfileMenuUser {
  name: string;
  email?: string;
  /** Image URL. Without it the avatar shows initials. */
  avatar?: string;
}

export interface ProfileMenuWorkspace {
  id: string;
  name: string;
  /** Secondary line, for example the plan or member count. */
  description?: string;
  avatar?: string;
}

export interface ProfileMenuWorkspaceDetail { workspace: string }
export interface ProfileMenuThemeDetail { theme: ProfileMenuTheme }
export interface ProfileMenuSelectDetail { value: string }

const icon = (d: ReturnType<typeof svg>) => html`<span slot="start" style="display:grid;place-items:center"><svg viewBox="0 0 16 16" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg></span>`;
const ICONS = {
  profile: svg`<circle cx="8" cy="5.5" r="2.5"/><path d="M3 13.5c.6-2.4 2.6-3.5 5-3.5s4.4 1.1 5 3.5"/>`,
  settings: svg`<circle cx="8" cy="8" r="2"/><path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4"/>`,
  billing: svg`<rect x="1.5" y="3.5" width="13" height="9" rx="1.5"/><path d="M1.5 6.5h13M4 10h2"/>`,
  theme: svg`<circle cx="8" cy="8" r="6"/><path d="M8 2a6 6 0 0 1 0 12z" fill="currentColor"/>`,
  keyboard: svg`<rect x="1.5" y="4" width="13" height="8" rx="1.5"/><path d="M4 6.5h.01M6.5 6.5h.01M9 6.5h.01M11.5 6.5h.01M5 9.5h6"/>`,
  help: svg`<circle cx="8" cy="8" r="6"/><path d="M6.3 6.2a1.8 1.8 0 0 1 3.4.8c0 1.2-1.7 1.4-1.7 2.5M8 11.5h.01"/>`,
  signOut: svg`<path d="M6 2.5H3.5a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1H6M10.5 11l3-3-3-3M13.5 8H6"/>`,
  chevron: svg`<path d="M4.5 6.5L8 10l3.5-3.5"/>`,
};
// The menu clones these into its own shadow root, so their layout is inline and reads tokens only.
const ROW_AVATAR = '--_size:100%;--_font-size:var(--sp-avatar-initials-font-size-16);--_line-height:var(--sp-avatar-initials-line-height-16)';
const THEMES: { value: ProfileMenuTheme; label: string }[] = [{ value: 'system', label: 'System' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }];

/**
 * The account menu behind an avatar trigger, built on `sp-dropdown-menu`: a header with the person's name and
 * email, a workspace switcher (radio rows with avatars), a Theme submenu (System, Light, Dark), Keyboard
 * shortcuts with its key, Help, and Sign out.
 *
 * The element never applies a theme or switches a workspace itself. It fires an event and keeps showing the
 * choice; the app does the work and may set `workspace` or `theme` back. All menu behavior (focus, typeahead,
 * Escape, submenus, top layer, open and close motion) is the Dropdown Menu's.
 *
 * Give the data as properties or attributes: `name`, `email`, `src`, and `workspaces` as a JSON array.
 *
 * @fires sp-profile-menu-workspace-change - A person picked another workspace. `detail` is `{ workspace }`.
 * @fires sp-profile-menu-theme-change - A person picked a theme. `detail` is `{ theme }`. The submenu stays open.
 * @fires sp-profile-menu-select - A person chose an action row. `detail` is `{ value }`: `profile`, `settings`,
 *   `billing`, `shortcuts`, `help`, `sign-out`, or `workspace-settings` with a single workspace.
 * @csspart trigger - The native button that opens the menu.
 * @csspart name - The name in the full trigger.
 * @csspart workspace - The workspace line in the full trigger.
 * @csspart menu - The `sp-dropdown-menu`.
 */
export class SpProfileMenu extends LitElement {
  static override styles = styles;
  static override properties = {
    name: { reflect: true },
    email: { reflect: true },
    src: { reflect: true },
    workspaces: { type: Array },
    workspace: { reflect: true },
    theme: { reflect: true },
    trigger: { reflect: true },
    shortcut: { reflect: true },
    animated: { type: Boolean, reflect: true, attribute: 'animate' },
  };

  declare name: string;
  declare email: string;
  /** Avatar image of the person. */
  declare src: string;
  /** Workspaces the person can switch to. As an attribute, a JSON array. */
  declare workspaces: ProfileMenuWorkspace[];
  /** Id of the active workspace. Defaults to the first one. */
  declare workspace: string;
  declare theme: ProfileMenuTheme;
  /** `full` (avatar, name and workspace) or `avatar` (the avatar alone). */
  declare trigger: ProfileMenuTrigger;
  /** Keys shown on the Keyboard shortcuts row, as `sp-kbd` `keys`. */
  declare shortcut: string;
  /** Plays the trigger entrance once connected. */
  declare animated: boolean;

  #changed = false;

  constructor() {
    super();
    this.name = '';
    this.email = '';
    this.src = '';
    this.workspaces = [];
    this.workspace = '';
    this.theme = 'system';
    this.trigger = 'full';
    this.shortcut = 'mod+/';
    this.animated = false;
  }

  /** The user as one object. */
  get user(): ProfileMenuUser { return { name: this.name, email: this.email, avatar: this.src || undefined }; }
  set user(next: ProfileMenuUser) { this.name = next.name; this.email = next.email ?? ''; this.src = next.avatar ?? ''; }

  /** The `sp-dropdown-menu` inside. */
  get menu() { return this.renderRoot?.querySelector('sp-dropdown-menu') ?? null; }
  /** Opens the menu like a key press on the trigger. */
  show() { this.menu?.show?.(); }
  /** Closes the menu. */
  hide() { this.menu?.hide?.(); }

  /** Replays the trigger entrance. */
  play() {
    this.removeAttribute('data-entering');
    void this.offsetWidth;
    this.toggleAttribute('data-entering', true);
    window.setTimeout(() => this.removeAttribute('data-entering'), 800);
  }

  override connectedCallback() {
    super.connectedCallback();
    if (this.animated) this.play();
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (this.workspaces.length && !this.workspaces.some(w => w.id === this.workspace)) this.workspace = this.workspaces[0].id;
    if (changed.has('workspace') && changed.get('workspace')) this.#changed = true;
  }

  get #current() { return this.workspaces.find(w => w.id === this.workspace); }

  #onSelect(e: Event) {
    const target = e.target as HTMLElement;
    const action = target.getAttribute?.('data-action');
    e.stopPropagation();
    if (!action) return;
    this.dispatchEvent(new CustomEvent<ProfileMenuSelectDetail>('sp-profile-menu-select', { detail: { value: action }, bubbles: true, composed: true }));
  }

  #onChange(e: Event) {
    const target = e.target as HTMLElement;
    const value = (e as CustomEvent<{ value?: string }>).detail?.value;
    e.stopPropagation();
    if (!value) return;
    if (target.getAttribute('data-group') === 'workspace' && value !== this.workspace) {
      this.workspace = value;
      this.dispatchEvent(new CustomEvent<ProfileMenuWorkspaceDetail>('sp-profile-menu-workspace-change', { detail: { workspace: value }, bubbles: true, composed: true }));
    } else if (target.getAttribute('data-group') === 'theme' && value !== this.theme) {
      this.theme = value as ProfileMenuTheme;
      this.dispatchEvent(new CustomEvent<ProfileMenuThemeDetail>('sp-profile-menu-theme-change', { detail: { theme: this.theme }, bubbles: true, composed: true }));
    }
  }

  #header() {
    return html`<div slot="header"><div style="display:flex;align-items:center;gap:var(--sp-density-space-3);min-inline-size:0"><sp-avatar name=${this.name} src=${this.src || nothing} size="sm" aria-hidden="true"></sp-avatar><div style="display:grid;min-inline-size:0"><span style="font-weight:var(--sp-font-weight-emphasis);color:var(--sp-color-foreground-default);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${this.name}</span><span style="color:var(--sp-color-foreground-muted);font-weight:var(--sp-font-weight-body);font-size:var(--sp-font-size-body-small);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${this.email}</span></div></div></div>`;
  }

  #workspaceAvatar(w: ProfileMenuWorkspace) {
    return html`<sp-avatar slot="start" shape="square" name=${w.name} src=${w.avatar || nothing} aria-hidden="true" style=${ROW_AVATAR}></sp-avatar>`;
  }

  #workspaces() {
    if (!this.workspaces.length) return nothing;
    if (this.workspaces.length === 1) {
      const w = this.workspaces[0];
      return html`<sp-dropdown-menu-label>Workspace</sp-dropdown-menu-label>
        <sp-dropdown-menu-item data-action="workspace-settings" value="workspace-settings" label=${`${w.name} settings`} description=${w.description || 'Workspace settings'}>${this.#workspaceAvatar(w)}${w.name}</sp-dropdown-menu-item>
        <sp-dropdown-menu-separator></sp-dropdown-menu-separator>`;
    }
    return html`<sp-dropdown-menu-radio-group data-group="workspace" label="Workspaces" value=${this.workspace}>
        ${this.workspaces.map(w => html`<sp-dropdown-menu-radio-item value=${w.id} description=${w.description || nothing}>${this.#workspaceAvatar(w)}${w.name}</sp-dropdown-menu-radio-item>`)}
      </sp-dropdown-menu-radio-group>
      <sp-dropdown-menu-separator></sp-dropdown-menu-separator>`;
  }

  #trigger() {
    const full = this.trigger !== 'avatar';
    const current = this.#current;
    const label = full ? nothing : `Account menu, ${this.name}`;
    return html`<button type="button" class="trigger" part="trigger" aria-label=${label}>
      <sp-avatar class="avatar" name=${this.name} src=${this.src || nothing} size="sm" aria-hidden="true"></sp-avatar>
      ${full ? html`<span class="who"><span class="name" part="name">${this.name}</span>${current ? keyed(current.id, html`<span class="workspace" part="workspace" ?data-swap=${this.#changed}>${current.name}</span>`) : nothing}</span><span class="chevron" aria-hidden="true"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" focusable="false">${ICONS.chevron}</svg></span>` : nothing}
    </button>`;
  }

  protected override render() {
    return html`<sp-dropdown-menu class="menu" part="menu" label="Account" @sp-select=${this.#onSelect} @sp-change=${this.#onChange} @sp-open-change=${(e: Event) => e.stopPropagation()}>
      ${this.#trigger()}
      <sp-dropdown-menu-content size="base" align="end" label="Account">
        ${this.#header()}
        ${this.#workspaces()}
        <sp-dropdown-menu-item data-action="profile" value="profile">${icon(ICONS.profile)}Profile</sp-dropdown-menu-item>
        <sp-dropdown-menu-item data-action="settings" value="settings">${icon(ICONS.settings)}Settings</sp-dropdown-menu-item>
        <sp-dropdown-menu-item data-action="billing" value="billing">${icon(ICONS.billing)}Billing</sp-dropdown-menu-item>
        <sp-dropdown-menu-separator></sp-dropdown-menu-separator>
        <sp-dropdown-menu-sub>
          <sp-dropdown-menu-sub-trigger value="theme" description=${THEMES.find(t => t.value === this.theme)?.label ?? ''}>${icon(ICONS.theme)}Theme</sp-dropdown-menu-sub-trigger>
          <sp-dropdown-menu-sub-content>
            <sp-dropdown-menu-radio-group data-group="theme" label="Theme" value=${this.theme}>
              ${THEMES.map(t => html`<sp-dropdown-menu-radio-item value=${t.value} stay-open>${t.label}</sp-dropdown-menu-radio-item>`)}
            </sp-dropdown-menu-radio-group>
          </sp-dropdown-menu-sub-content>
        </sp-dropdown-menu-sub>
        <sp-dropdown-menu-item data-action="shortcuts" value="shortcuts" label="Keyboard shortcuts">${icon(ICONS.keyboard)}<span style="display:flex;align-items:center;justify-content:space-between;gap:var(--sp-density-space-3)"><span>Keyboard shortcuts</span><sp-kbd keys=${this.shortcut} size="sm" aria-hidden="true"></sp-kbd></span></sp-dropdown-menu-item>
        <sp-dropdown-menu-item data-action="help" value="help">${icon(ICONS.help)}Help and support</sp-dropdown-menu-item>
        <sp-dropdown-menu-separator></sp-dropdown-menu-separator>
        <sp-dropdown-menu-item data-action="sign-out" value="sign-out" variant="destructive">${icon(ICONS.signOut)}Sign out</sp-dropdown-menu-item>
      </sp-dropdown-menu-content>
    </sp-dropdown-menu>`;
  }
}

declare global {
  interface HTMLElementTagNameMap { 'sp-profile-menu': SpProfileMenu; }
}
