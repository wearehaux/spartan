import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, waitFor } from 'storybook/test';
import './define.js';
import type { SpAvatar, AvatarSize, AvatarShape, AvatarStatus } from './sp-avatar.js';

type Args = { src: string; alt: string; name: string; size: AvatarSize; shape: AvatarShape; status: AvatarStatus | ''; };
const sizes: AvatarSize[] = ['sm', 'md', 'lg', 'xl'];
const statuses: AvatarStatus[] = ['online', 'away', 'busy', 'offline'];
const row = 'display:flex;gap:var(--sp-form-group-gap);flex-wrap:wrap;align-items:center';
// Offline sample image so stories and play tests never depend on the network.
const PHOTO = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="#7c8cf8"/><circle cx="48" cy="38" r="16" fill="#fff"/><path d="M16 96c0-20 14-32 32-32s32 12 32 32z" fill="#fff"/></svg>');
const BROKEN = '/__sp-avatar-missing__.png';

const meta: Meta<Args> = {
  title: 'Components/Avatar', component: 'sp-avatar',
  args: { src: '', alt: '', name: 'Ada Lovelace', size: 'md', shape: 'circle', status: '' },
  argTypes: { size: { options: sizes, control: 'inline-radio' }, shape: { options: ['circle', 'square'], control: 'inline-radio' }, status: { options: ['', ...statuses], control: 'select' } },
  render: a => html`<sp-avatar src=${a.src} alt=${a.alt || ''} name=${a.name} size=${a.size} shape=${a.shape} status=${a.status || ''}></sp-avatar>`,
  parameters: { layout: 'padded', docs: { description: { component: 'Static identity avatar. Fallback chain: image, initials from `name`, default slot, generic glyph. A failed image falls back automatically. Sizes sm, md, lg and xl map to 32, 40, 48 and 64 px from the Component tokens. The optional status dot adds its text to the accessible name. Not interactive: wrap it in a button or link when it needs to act.' } } },
};
export default meta;
type Story = StoryObj<Args>;
const root = (host: SpAvatar) => host.shadowRoot!;

export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpAvatar>('sp-avatar')!;
    await expect(root(host).querySelector('.initials')!.textContent).toBe('AL');
    await expect(root(host).querySelector('.root')!.getAttribute('aria-label')).toBe('Ada Lovelace');
  },
};
export const Sizes: Story = { render: () => html`<div style=${row}>${sizes.map(size => html`<sp-avatar size=${size} name="Grace Hopper"></sp-avatar>`)}</div>` };
export const Shapes: Story = { render: () => html`<div style=${row}>${sizes.map(size => html`<sp-avatar size=${size} shape="square" name="Grace Hopper"></sp-avatar>`)}</div>` };
export const Image: Story = {
  render: () => html`<sp-avatar src=${PHOTO} name="Ada Lovelace" size="xl"></sp-avatar>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpAvatar>('sp-avatar')!;
    await waitFor(() => expect(host.imageState).toBe('loaded'));
    // The fallback stays under the image until its fade ends, then hides.
    await waitFor(() => expect(getComputedStyle(root(host).querySelector('.fallback')!).visibility).toBe('hidden'));
  },
};
export const ImageErrorFallsBackToInitials: Story = {
  render: () => html`<sp-avatar src=${BROKEN} name="Ada Lovelace" size="xl"></sp-avatar>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpAvatar>('sp-avatar')!;
    await waitFor(() => expect(host.imageState).toBe('error'));
    await expect(root(host).querySelector('img')).toBeNull();
    await expect(root(host).querySelector('.initials')!.textContent).toBe('AL');
  },
};
export const ImageErrorFallsBackToIcon: Story = {
  render: () => html`<sp-avatar src=${BROKEN} size="xl"></sp-avatar>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpAvatar>('sp-avatar')!;
    await waitFor(() => expect(host.imageState).toBe('error'));
    await expect(root(host).querySelector('.icon')).not.toBeNull();
  },
};
export const Fallbacks: Story = {
  render: () => html`<div style=${row}>
    <sp-avatar name="Ada Lovelace"></sp-avatar>
    <sp-avatar name="Plato"></sp-avatar>
    <sp-avatar></sp-avatar>
    <sp-avatar aria-hidden="true">+3</sp-avatar>
    <sp-avatar><span style="font-size:var(--sp-type-caption-size)">AI</span></sp-avatar>
  </div>`,
  play: async ({ canvasElement }) => {
    const [ada, plato, glyph] = Array.from(canvasElement.querySelectorAll<SpAvatar>('sp-avatar'));
    await expect(root(ada).querySelector('.initials')!.textContent).toBe('AL');
    await expect(root(plato).querySelector('.initials')!.textContent).toBe('P');
    await expect(root(glyph).querySelector('.root')!.hasAttribute('role')).toBe(false);
    await expect(root(glyph).querySelector('.icon')).not.toBeNull();
  },
};
export const Status: Story = {
  render: () => html`<div style=${row}>${statuses.map(status => html`<sp-avatar name="Grace Hopper" status=${status} size="lg"></sp-avatar>`)}${sizes.map(size => html`<sp-avatar src=${PHOTO} name="Grace Hopper" status="online" size=${size} shape="square"></sp-avatar>`)}</div>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpAvatar>('sp-avatar')!;
    await expect(root(host).querySelector('.root')!.getAttribute('aria-label')).toBe('Grace Hopper, Online');
    await expect(root(host).querySelector('.status')).not.toBeNull();
  },
};
export const Accessibility: Story = {
  render: () => html`<div style=${row}><sp-avatar src=${PHOTO} alt="Profile photo of Ada" name="Ada Lovelace"></sp-avatar><sp-avatar name="Ada Lovelace" status="busy" status-label="Occupe"></sp-avatar></div>`,
  play: async ({ canvasElement }) => {
    const [a, b] = Array.from(canvasElement.querySelectorAll<SpAvatar>('sp-avatar'));
    await expect(root(a).querySelector('.root')!.getAttribute('aria-label')).toBe('Profile photo of Ada');
    await expect(root(b).querySelector('.root')!.getAttribute('aria-label')).toBe('Ada Lovelace, Occupe');
  },
};
export const Styles: Story = { render: () => html`<div style="display:grid;gap:var(--sp-form-group-gap)">${['Atlas', 'Selene', 'Helios', 'Ares'].map(style => html`<section style=${row} data-sp-mode-style=${style}><sp-avatar name=${style + ' Round'} status="online"></sp-avatar><sp-avatar name=${style + ' Square'} shape="square" status="away"></sp-avatar><sp-avatar src=${PHOTO} shape="square"></sp-avatar></section>`)}</div>` };
export const Density: Story = { render: () => html`<div style="display:grid;gap:var(--sp-form-group-gap)">${['Relaxed', 'Compact'].map(density => html`<section style=${row} data-sp-mode-density=${density}>${sizes.map(size => html`<sp-avatar name="Grace Hopper" size=${size}></sp-avatar>`)}</section>`)}</div>` };
export const Composition: Story = {
  render: () => html`<ul style="list-style:none;margin:0;padding:0;display:grid;gap:var(--sp-form-group-gap)">
    ${[['Ada Lovelace', 'online'], ['Grace Hopper', 'away'], ['Alan Turing', 'offline']].map(([n, s]) => html`<li style="display:flex;gap:var(--sp-form-group-gap);align-items:center"><sp-avatar name=${n} status=${s}></sp-avatar><span>${n}</span></li>`)}
  </ul>`,
};
export const ThemeContract: Story = { render: () => html`<section data-sp-mode-style="Helios" data-sp-mode-primary="Purple" data-sp-mode-color-scheme="Dark" data-sp-mode-contrast="High" data-sp-mode-density="Compact" dir="rtl" style="display:grid;gap:var(--sp-form-group-gap);padding:var(--sp-surface-content-padding);background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default);max-inline-size:100%;box-sizing:border-box"><p dir="ltr" style="margin:0">Helios · Compact · Dark · High contrast · RTL</p><div style=${row}>${statuses.map(s => html`<sp-avatar name="Grace Hopper" status=${s}></sp-avatar>`)}<sp-avatar shape="square" size="xl" name="Alan Turing"></sp-avatar></div><div data-sp-mode-style="Ares" data-sp-mode-density="Relaxed" dir="ltr" style=${row}><sp-avatar name="Nested Ares" status="online"></sp-avatar><sp-avatar src=${PHOTO} shape="square"></sp-avatar></div></section>` };
