import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { SpProfileMenu } from './define.js';

// The package marks only component define files as side effects, so keep a binding to stop a production build from dropping this one.
import type { ProfileMenuTheme, ProfileMenuTrigger, ProfileMenuWorkspace } from './sp-profile-menu.js';

const WORKSPACES: ProfileMenuWorkspace[] = [
  { id: 'northwind', name: 'Northwind Studio', description: 'Team plan, 12 members' },
  { id: 'harbor', name: 'Harbor Labs', description: 'Business plan, 48 members' },
  { id: 'personal', name: 'Personal', description: 'Starter plan' },
];

type Args = { name: string; email: string; trigger: ProfileMenuTrigger; theme: ProfileMenuTheme; onWorkspace: (e: Event) => void; onTheme: (e: Event) => void; onSelect: (e: Event) => void };
const meta: Meta<Args> = {
  title: 'Templates/Profile Menu',
  component: 'sp-profile-menu',
  args: { name: 'Avery Chen', email: 'avery@example.com', trigger: 'full', theme: 'system', onWorkspace: fn(), onTheme: fn(), onSelect: fn() },
  argTypes: { trigger: { control: 'inline-radio', options: ['full', 'avatar'] }, theme: { control: 'inline-radio', options: ['system', 'light', 'dark'] }, onWorkspace: { table: { disable: true } }, onTheme: { table: { disable: true } }, onSelect: { table: { disable: true } } },
  render: a => html`<sp-profile-menu name=${a.name} email=${a.email} trigger=${a.trigger} theme=${a.theme} .workspaces=${WORKSPACES} @sp-profile-menu-workspace-change=${a.onWorkspace} @sp-profile-menu-theme-change=${a.onTheme} @sp-profile-menu-select=${a.onSelect}></sp-profile-menu>`,
  parameters: { layout: 'padded', docs: { description: { component: 'The account menu behind an avatar trigger, built on `sp-dropdown-menu`: a name and email header, a workspace switcher, a Theme submenu, Keyboard shortcuts with `sp-kbd`, Help, and Sign out. It fires events and never applies a theme or switches a workspace itself.' } } },
};
export default meta;
type Story = StoryObj<Args>;

const host = (root: HTMLElement) => root.querySelector<SpProfileMenu>('sp-profile-menu')!;
const menuOf = (el: SpProfileMenu) => el.shadowRoot!.querySelector('sp-dropdown-menu')!;
const row = (el: SpProfileMenu, value: string) => menuOf(el).shadowRoot!.querySelector<HTMLElement>(`[value="${value}"]`)!;
const popupOpen = (el: SpProfileMenu) => menuOf(el).shadowRoot!.querySelector('ui-menu-content')!.matches(':popover-open');
const trigger = (el: SpProfileMenu) => el.shadowRoot!.querySelector<HTMLButtonElement>('.trigger')!;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    await expect(trigger(el).getAttribute('aria-haspopup')).toBe('menu');
    await expect(el.shadowRoot!.querySelector('.workspace')!.textContent).toBe('Northwind Studio');
    await userEvent.click(trigger(el));
    await waitFor(() => expect(popupOpen(el)).toBe(true));
    await expect(menuOf(el).shadowRoot!.querySelector('[part=header]')!.textContent).toContain('avery@example.com');
    await expect(menuOf(el).shadowRoot!.querySelector('sp-kbd')).not.toBeNull();
    await userEvent.click(row(el, 'harbor'));
    await waitFor(() => expect(args.onWorkspace).toHaveBeenCalledWith(expect.objectContaining({ detail: { workspace: 'harbor' } })));
    await waitFor(() => expect(el.shadowRoot!.querySelector('.workspace')!.textContent).toBe('Harbor Labs'));
    await expect(el.shadowRoot!.querySelector('.workspace')!.hasAttribute('data-swap')).toBe(true);
    await waitFor(() => expect(popupOpen(el)).toBe(false));
    await userEvent.click(trigger(el));
    await waitFor(() => expect(popupOpen(el)).toBe(true));
    await userEvent.click(row(el, 'sign-out'));
    await waitFor(() => expect(args.onSelect).toHaveBeenCalledWith(expect.objectContaining({ detail: { value: 'sign-out' } })));
  },
};

export const ThemeSubmenu: Story = {
  play: async ({ canvasElement, args }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    trigger(el).focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(popupOpen(el)).toBe(true));
    const sub = menuOf(el).shadowRoot!.querySelector<HTMLElement>('ui-menu-sub-trigger')!;
    await userEvent.click(sub);
    await waitFor(() => expect(row(el, 'dark')).toBeTruthy());
    await waitFor(() => expect(menuOf(el).shadowRoot!.querySelector('ui-menu-sub-content')!.matches(':popover-open')).toBe(true));
    await userEvent.click(row(el, 'dark'));
    await waitFor(() => expect(args.onTheme).toHaveBeenCalledWith(expect.objectContaining({ detail: { theme: 'dark' } })));
    await expect(el.theme).toBe('dark');
    // Theme rows stay open so the person sees the change.
    await expect(popupOpen(el)).toBe(true);
    await userEvent.keyboard('{Escape}{Escape}');
    await waitFor(() => expect(popupOpen(el)).toBe(false));
  },
};

export const SingleWorkspace: Story = {
  render: a => html`<sp-profile-menu name=${a.name} email=${a.email} .workspaces=${WORKSPACES.slice(0, 1)} @sp-profile-menu-select=${a.onSelect}></sp-profile-menu>`,
  play: async ({ canvasElement, args }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    await userEvent.click(trigger(el));
    await waitFor(() => expect(popupOpen(el)).toBe(true));
    await expect(menuOf(el).shadowRoot!.querySelector('[value=northwind]')).toBeNull();
    await userEvent.click(row(el, 'workspace-settings'));
    await waitFor(() => expect(args.onSelect).toHaveBeenCalledWith(expect.objectContaining({ detail: { value: 'workspace-settings' } })));
  },
};

export const CompactTrigger: Story = {
  render: a => html`<div style="display:flex;gap:16px;align-items:center"><sp-profile-menu name=${a.name} email=${a.email} trigger="avatar" .workspaces=${WORKSPACES}></sp-profile-menu><sp-profile-menu name=${a.name} email=${a.email} trigger="full" .workspaces=${WORKSPACES}></sp-profile-menu></div>`,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    await expect(trigger(el)).toHaveAccessibleName('Account menu, Avery Chen');
    const box = trigger(el).getBoundingClientRect();
    await expect(box.width).toBeGreaterThanOrEqual(44);
    await expect(box.height).toBeGreaterThanOrEqual(44);
  },
};

const section = (attrs: Record<string, string>, body: unknown) => html`<section style="padding:16px;min-block-size:120px;background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default)" data-sp-mode-style=${attrs.style ?? ''} data-sp-mode-color-scheme=${attrs.scheme ?? 'Light'} data-sp-mode-density=${attrs.density ?? 'Relaxed'} dir=${attrs.dir ?? 'ltr'}>${body}</section>`;
const menu = () => html`<sp-profile-menu name="Avery Chen" email="avery@example.com" .workspaces=${WORKSPACES}></sp-profile-menu>`;

export const Styles: Story = { render: () => html`<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(14rem,1fr));gap:16px">${['Atlas', 'Selene', 'Helios', 'Ares'].map(style => section({ style }, menu()))}</div>` };
export const Dark: Story = { render: () => section({ scheme: 'Dark', style: 'Helios' }, menu()) };
export const Density: Story = { render: () => html`<div style="display:grid;gap:16px">${['Relaxed', 'Compact'].map(density => section({ density }, menu()))}</div>` };
export const RTL: Story = { render: () => section({ dir: 'rtl' }, menu()) };
export const Animated: Story = { render: () => html`<sp-profile-menu animate name="Avery Chen" email="avery@example.com" .workspaces=${WORKSPACES}></sp-profile-menu>` };
