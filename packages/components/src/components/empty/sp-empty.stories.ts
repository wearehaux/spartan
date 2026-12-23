import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing, svg } from 'lit';
import { expect } from 'storybook/test';
import { iconNode } from '../../../.storybook/icons.js';
import './define.js';
import '../button/define.js';
import '../avatar/define.js';
import '../avatar-group/define.js';
import type { SpEmpty } from './sp-empty.js';
import type { EmptyHeadingLevel, EmptyMediaVariant } from './sp-empty.js';

type Args = {
  title: string;
  description: string;
  media: 'none' | EmptyMediaVariant;
  customIcon?: string;
  actions: boolean;
  bordered: boolean;
  headingLevel: EmptyHeadingLevel;
};

const TITLE = 'No projects yet';
const DESCRIPTION = 'You have not created any projects yet. Get started by creating your first project.';

// A folder glyph drawn to the Figma icon spec (outlined, stroke 1.5), so the stories do not need the licensed set.
const folder = svg`<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>`;
const glyph = () => html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${folder}</svg>`;
const iconMedia = (customIcon?: string) => html`<sp-empty-media slot="media" variant="icon">${customIcon ? iconNode(customIcon) : glyph()}</sp-empty-media>`;
const actions = html`<div slot="content" style="display:flex;flex-wrap:wrap;justify-content:center;gap:var(--sp-density-space-2)">
  <sp-button size="sm">Create project</sp-button>
  <sp-button size="sm" variant="secondary">Import project</sp-button>
</div>`;

const meta: Meta<Args> = {
  title: 'Components/Empty',
  component: 'sp-empty',
  args: { title: TITLE, description: DESCRIPTION, media: 'icon', customIcon: undefined, actions: true, bordered: false, headingLevel: 3 },
  argTypes: {
    media: { control: 'inline-radio', options: ['none', 'icon', 'default'], description: '`icon` frames an icon in a tile; `default` shows an avatar unframed.' },
    customIcon: { name: 'Custom icon', control: 'text', description: 'Icon in the icon media. Pick one in the Icons panel, or type a name such as IconFolder.' },
    actions: { control: 'boolean', description: 'Adds buttons to the `content` slot.' },
    bordered: { control: 'boolean', description: 'Draws a dashed border around the empty state.' },
    headingLevel: { control: 'select', options: [1, 2, 3, 4, 5, 6] },
  },
  render: ({ title, description, media, customIcon, actions: withActions, bordered, headingLevel }) => html`
    <sp-empty ?bordered=${bordered} heading-level=${headingLevel}>
      ${media === 'icon' ? iconMedia(customIcon) : media === 'default' ? html`<sp-empty-media slot="media"><sp-avatar size="lg" name="Ada Lovelace"></sp-avatar></sp-empty-media>` : nothing}
      ${title ? html`<span slot="title">${title}</span>` : nothing}${description}${withActions ? actions : nothing}
    </sp-empty>
  `,
  parameters: {
    layout: 'padded',
    iconPicker: { targets: [{ arg: 'customIcon', label: 'Custom icon' }] },
    docs: {
      description: {
        component:
          'An empty state for a page, panel, card or table with nothing to show yet (shadcn Empty). Slots: `media` (an `sp-empty-media`, avatar or image), `title`, the default slot for the description, and `content` for actions or a small form; each hides when empty. `sp-empty-media variant="icon"` frames an icon in a muted tile sized by Density; `default` shows an avatar or image unframed. `bordered` draws a dashed outline. The title is a heading at `heading-level` (3 by default). Spacing, media size, radius and type come from the `empty` Component tokens, so every toolbar setting and RTL apply.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<Args>;

const host = (root: HTMLElement, selector = 'sp-empty') => root.querySelector<SpEmpty>(selector)!;
const visible = (el: SpEmpty, part: string) => !el.shadowRoot!.querySelector(`[part=${part}]`)!.hasAttribute('hidden');

export const Default: Story = {
  args: { media: 'none', actions: false },
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    const title = el.shadowRoot!.querySelector('[part=title]')!;
    await expect(title.getAttribute('role')).toBe('heading');
    await expect(title.getAttribute('aria-level')).toBe('3');
    await expect(visible(el, 'media')).toBe(false);
    await expect(visible(el, 'content')).toBe(false);
    await expect(visible(el, 'description')).toBe(true);
  },
};

export const WithIcon: Story = {
  args: { media: 'icon', actions: false },
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    const media = canvasElement.querySelector('sp-empty-media')!;
    await expect(visible(el, 'media')).toBe(true);
    await expect(media.getAttribute('variant')).toBe('icon');
    const tile = getComputedStyle(media);
    const box = media.getBoundingClientRect();
    await expect(box.width).toBe(box.height);
    await expect(tile.backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
  },
};

export const WithAvatar: Story = {
  render: () => html`
    <sp-empty>
      <sp-empty-media slot="media"><sp-avatar size="xl" name="Ada Lovelace"></sp-avatar></sp-empty-media>
      <span slot="title">Ada is away</span>
      Ada has not shared any files with you yet. Leave a message and they will be notified.
      <div slot="content"><sp-button size="sm">Leave a message</sp-button></div>
    </sp-empty>
  `,
  play: async ({ canvasElement }) => {
    const media = canvasElement.querySelector('sp-empty-media')!;
    await expect(media.getAttribute('variant')).toBe('default');
    await expect(getComputedStyle(media).backgroundColor).toBe('rgba(0, 0, 0, 0)');
  },
};

export const WithAvatarGroup: Story = {
  render: () => html`
    <sp-empty bordered>
      <sp-empty-media slot="media">
        <sp-avatar-group size="lg" label="Team members"><sp-avatar name="Ada Lovelace"></sp-avatar><sp-avatar name="Grace Hopper"></sp-avatar><sp-avatar name="Alan Turing"></sp-avatar></sp-avatar-group>
      </sp-empty-media>
      <span slot="title">No team members</span>
      Invite your team to collaborate on this project.
      <div slot="content"><sp-button size="sm">Invite members</sp-button></div>
    </sp-empty>
  `,
};

export const WithActions: Story = {
  args: { media: 'icon', actions: true },
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    await expect(visible(el, 'content')).toBe(true);
    const header = el.shadowRoot!.querySelector('[part=header]')!.getBoundingClientRect();
    const content = el.shadowRoot!.querySelector('[part=content]')!.getBoundingClientRect();
    await expect(content.top).toBeGreaterThanOrEqual(header.bottom);
  },
};

export const WithLink: Story = {
  render: () => html`
    <sp-empty>
      ${iconMedia()}
      <span slot="title">No results found</span>
      Try another search, or <a href="#help">read how search works</a>.
      <div slot="content"><sp-button size="sm" variant="secondary">Clear filters</sp-button></div>
    </sp-empty>
  `,
};

export const Bordered: Story = {
  args: { bordered: true },
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    const base = getComputedStyle(el.shadowRoot!.querySelector('[part=base]')!);
    await expect(base.borderTopStyle).toBe('dashed');
    await expect(base.borderTopColor).not.toBe('rgba(0, 0, 0, 0)');
  },
};

export const InCard: Story = {
  render: () => html`
    <div style="max-inline-size:28rem;border:var(--sp-surface-border-width) solid var(--sp-surface-border);border-radius:var(--sp-surface-radius);background:var(--sp-surface-background)">
      <sp-empty>
        ${iconMedia()}
        <span slot="title">No invoices</span>
        Invoices appear here once a billing cycle closes.
      </sp-empty>
    </div>
  `,
};

// Density is a separate token collection: it changes the padding, gaps, media tile and icon sizes together.
export const Density: Story = {
  render: () => html`
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(18rem,1fr));gap:16px">
      ${['Relaxed', 'Compact'].map(
        mode => html`<div data-sp-mode-density=${mode} style="display:grid;gap:8px"><span>${mode}</span>
          <sp-empty bordered>${iconMedia()}<span slot="title">${TITLE}</span>${DESCRIPTION}${actions}</sp-empty>
        </div>`,
      )}
    </div>
  `,
  play: async ({ canvasElement }) => {
    const tile = (mode: string) => canvasElement.querySelector(`[data-sp-mode-density=${mode}] sp-empty-media`)!.getBoundingClientRect().height;
    const height = (mode: string) => canvasElement.querySelector(`[data-sp-mode-density=${mode}] sp-empty`)!.getBoundingClientRect().height;
    await expect(tile('Compact')).toBeLessThan(tile('Relaxed'));
    await expect(height('Compact')).toBeLessThan(height('Relaxed'));
  },
};

export const Directions: Story = {
  render: () => html`
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(18rem,1fr));gap:16px">
      ${(['ltr', 'rtl'] as const).map(dir => html`<div dir=${dir}><sp-empty bordered>${iconMedia()}<span slot="title">${TITLE}</span>${DESCRIPTION}${actions}</sp-empty></div>`)}
    </div>
  `,
};

export const ThemeContract: Story = {
  render: () => html`
    <section data-sp-mode-style="Helios" data-sp-mode-primary="Purple" data-sp-mode-density="Compact" data-sp-mode-color-scheme="Dark" data-sp-mode-contrast="High" dir="rtl"
      style="display:grid;gap:var(--sp-form-group-gap);padding:var(--sp-surface-content-padding);background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default)">
      <p style="margin:0">Helios · Purple Brand · Compact · Dark · High contrast · RTL.</p>
      <sp-empty bordered>${iconMedia()}<span slot="title">${TITLE}</span>${DESCRIPTION}${actions}</sp-empty>
      <section data-sp-mode-style="Ares" data-sp-mode-primary="Sky" data-sp-mode-density="Relaxed" data-sp-mode-color-scheme="Light" dir="ltr"
        style="display:grid;gap:var(--sp-form-group-gap);padding:var(--sp-surface-content-padding);background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default);border:var(--sp-surface-border-width) solid var(--sp-surface-border)">
        <p style="margin:0">Nested Ares · Sky Brand · Relaxed · Light · High contrast inherited · LTR.</p>
        <sp-empty bordered>${iconMedia()}<span slot="title">${TITLE}</span>${DESCRIPTION}${actions}</sp-empty>
      </section>
    </section>
  `,
};
