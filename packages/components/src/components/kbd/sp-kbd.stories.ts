import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect } from 'storybook/test';
import './define.js';
import type { KbdPlatform, KbdSize, SpKbd } from './define.js';

type Args = { keys: string; size: KbdSize; platform: KbdPlatform; label: string };

const row = 'display:flex;gap:16px;flex-wrap:wrap;align-items:center';
const combos = ['mod+k', 'shift+enter', 'mod+shift+p', 'alt+up', 'esc', 'tab', 'mod++'];

const meta: Meta<Args> = {
  title: 'Components/Kbd',
  component: 'sp-kbd',
  args: { keys: 'mod+k', size: 'md', platform: 'auto', label: 'K' },
  argTypes: {
    keys: { control: 'text', description: 'A combination such as `mod+k`. Empty renders the default slot as a single key.' },
    size: { control: 'inline-radio', options: ['sm', 'md'] },
    platform: { control: 'inline-radio', options: ['auto', 'apple', 'other'], description: '`auto` detects the platform in the browser.' },
    label: { control: 'text', description: 'Content of the default slot, used when `keys` is empty.' },
  },
  render: ({ keys, size, platform, label }) => html`<sp-kbd keys=${keys} size=${size} platform=${platform}>${label}</sp-kbd>`,
  parameters: {
    docs: {
      description: {
        component:
          'A non-interactive keyboard key cap rendered as a native `<kbd>`. Set `keys` to a combination such as `mod+k` for a group of caps. `mod` shows the Command symbol on Apple platforms and Ctrl elsewhere, and every cap carries visually hidden text so a screen reader announces "Command plus K". Without `keys`, the default slot holds one custom key. Cap height and type come from Density, the corner radius from Style, and colors from the semantic roles, so Scheme and Contrast apply.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<Args>;

// The text a screen reader reads: every node except the aria-hidden glyphs.
const textOf = (host: SpKbd) => {
  const walker = document.createTreeWalker(host.shadowRoot!, NodeFilter.SHOW_TEXT);
  let out = '';
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement!;
    if (!el.closest('[aria-hidden=true]') && el.localName !== 'style') out += node.textContent;
  }
  return out.replace(/\s+/g, ' ').trim();
};

export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpKbd>('sp-kbd')!;
    await host.updateComplete;
    // A native <kbd> group wraps one native <kbd> per key.
    await expect(host.shadowRoot!.querySelector('kbd.group')).not.toBeNull();
    await expect(host.shadowRoot!.querySelectorAll('kbd.key').length).toBe(2);
    // The cap is not focusable and has no widget role.
    await expect(host.tabIndex).toBe(-1);
    await expect(host.getAttribute('role')).toBeNull();
  },
};

export const Sizes: Story = {
  render: ({ keys, platform }) => html`
    <div style=${row}>
      <sp-kbd keys=${keys} platform=${platform} size="sm"></sp-kbd>
      <sp-kbd keys=${keys} platform=${platform} size="md"></sp-kbd>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const [sm, md] = [...canvasElement.querySelectorAll<SpKbd>('sp-kbd')];
    await Promise.all([sm.updateComplete, md.updateComplete]);
    const height = (host: SpKbd) => host.shadowRoot!.querySelector('kbd.key')!.getBoundingClientRect().height;
    await expect(height(sm)).toBeLessThan(height(md));
  },
};

export const Combinations: Story = {
  render: ({ size }) => html`<div style=${row}>${combos.map(keys => html`<sp-kbd keys=${keys} size=${size} platform="apple"></sp-kbd>`)}</div>`,
};

// `mod` is the Command symbol on Apple platforms and Ctrl elsewhere. The spoken text matches the platform.
export const Platforms: Story = {
  render: ({ keys, size }) => html`
    <div style="display:grid;gap:12px">
      <div style=${row}><span style="width:72px">Apple</span><sp-kbd keys=${keys} size=${size} platform="apple"></sp-kbd></div>
      <div style=${row}><span style="width:72px">Other</span><sp-kbd keys=${keys} size=${size} platform="other"></sp-kbd></div>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const [apple, other] = [...canvasElement.querySelectorAll<SpKbd>('sp-kbd')];
    await Promise.all([apple.updateComplete, other.updateComplete]);
    await expect(apple.shadowRoot!.querySelector('.key span[aria-hidden]')!.textContent).toBe('⌘');
    await expect(textOf(apple)).toContain('Command plus K');
    await expect(other.shadowRoot!.querySelector('.key span[aria-hidden]')!.textContent).toBe('Ctrl');
    await expect(textOf(other)).toContain('Control plus K');
  },
};

// The glyph is hidden from assistive technology and the visually hidden text carries the name.
export const AccessibleName: Story = {
  render: () => html`<sp-kbd keys="mod+shift+p" platform="apple"></sp-kbd>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpKbd>('sp-kbd')!;
    await host.updateComplete;
    const glyphs = [...host.shadowRoot!.querySelectorAll('.key > [aria-hidden=true]')];
    await expect(glyphs.length).toBe(3);
    await expect(textOf(host)).toContain('Command plus Shift plus P');
  },
};

// A single custom key through the default slot, used when `keys` is empty.
export const CustomKey: Story = {
  args: { keys: '', label: 'F5' },
  render: ({ size, label }) => html`
    <div style=${row}>
      <sp-kbd size=${size}>${label}</sp-kbd>
      <sp-kbd size=${size}>Fn</sp-kbd>
      <sp-kbd size=${size}>Page Down</sp-kbd>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpKbd>('sp-kbd')!;
    await host.updateComplete;
    await expect(host.shadowRoot!.querySelector('kbd.group')).toBeNull();
    await expect(host.shadowRoot!.querySelectorAll('kbd.key').length).toBe(1);
    await expect(host.textContent).toBe('F5');
  },
};

// Kbd sits inline in prose and in a menu row, centered on the text line.
export const InContext: Story = {
  render: () => html`
    <div style="display:grid;gap:12px;max-inline-size:420px">
      <p style="margin:0">Press <sp-kbd keys="mod+k" size="sm" platform="apple"></sp-kbd> to open the command menu, or <sp-kbd size="sm">/</sp-kbd> to search.</p>
      <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;border:var(--sp-surface-border-width) solid var(--sp-surface-border);border-radius:var(--sp-surface-radius)">
        <span>Create view</span>
        <sp-kbd keys="mod+n" size="sm" platform="apple"></sp-kbd>
      </div>
    </div>
  `,
};

const styleNames = ['Atlas', 'Selene', 'Helios', 'Ares'];

// Style owns the corner radius, capped at half the cap height.
export const Styles: Story = {
  render: ({ keys, size }) => html`
    <div style="display:grid;gap:16px">
      ${styleNames.map(name => html`<div data-sp-mode-style=${name} style=${row}><span style="width:72px">${name}</span><sp-kbd keys=${keys} size=${size} platform="apple"></sp-kbd><sp-kbd size=${size}>Esc</sp-kbd></div>`)}
    </div>
  `,
  play: async ({ canvasElement }) => {
    const radius = (name: string) => {
      const host = canvasElement.querySelector<SpKbd>(`[data-sp-mode-style="${name}"] sp-kbd`)!;
      return parseFloat(getComputedStyle(host.shadowRoot!.querySelector('kbd.key')!).borderTopLeftRadius);
    };
    await expect(radius('Ares')).toBe(0);
    await expect(radius('Atlas')).toBeGreaterThan(0);
    await expect(radius('Helios')).toBeGreaterThanOrEqual(radius('Atlas'));
  },
};

export const Density: Story = {
  render: ({ keys }) => html`
    <div style="display:grid;gap:16px">
      ${['Relaxed', 'Compact'].map(
        mode => html`<div data-sp-mode-density=${mode} style=${row}><span style="width:72px">${mode}</span><sp-kbd keys=${keys} size="sm" platform="apple"></sp-kbd><sp-kbd keys=${keys} size="md" platform="apple"></sp-kbd></div>`,
      )}
    </div>
  `,
};

// Scheme and Contrast are semantic color roles, so every combination keeps the cap legible.
export const SchemesAndContrast: Story = {
  render: ({ keys, size }) => html`
    <div style="display:grid;gap:12px">
      ${[['Light', 'Normal'], ['Light', 'High'], ['Dark', 'Normal'], ['Dark', 'High']].map(
        ([scheme, contrast]) => html`
          <div data-sp-mode-color-scheme=${scheme} data-sp-mode-contrast=${contrast} style="${row};padding:12px;background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default)">
            <span style="width:120px">${scheme} ${contrast}</span><sp-kbd keys=${keys} size=${size} platform="apple"></sp-kbd><sp-kbd size=${size}>Esc</sp-kbd>
          </div>
        `,
      )}
    </div>
  `,
};

// Layout follows the inherited `dir`. Glyphs and arrows are not mirrored.
export const Directions: Story = {
  render: ({ keys, size }) => html`
    <div style="display:grid;gap:12px">
      ${(['ltr', 'rtl'] as const).map(dir => html`<div dir=${dir} style=${row}><span style="width:48px">${dir.toUpperCase()}</span><sp-kbd keys=${keys} size=${size} platform="apple"></sp-kbd></div>`)}
    </div>
  `,
};

export const ThemeContract: Story = {
  render: () => html`
    <section data-sp-mode-style="Helios" data-sp-mode-primary="Purple" data-sp-mode-density="Compact" data-sp-mode-color-scheme="Dark" data-sp-mode-contrast="High" dir="rtl"
      style="display:grid;gap:var(--sp-form-group-gap);padding:var(--sp-surface-content-padding);background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default)">
      <p style="margin:0">Helios · Purple Brand · Compact · Dark · High contrast · RTL.</p>
      <div style=${row}><sp-kbd keys="mod+k" platform="apple"></sp-kbd><sp-kbd keys="shift+enter" size="sm" platform="other"></sp-kbd></div>
      <section data-sp-mode-style="Ares" data-sp-mode-density="Relaxed" dir="ltr" style="display:grid;gap:var(--sp-form-group-gap);padding:var(--sp-surface-content-padding);border:var(--sp-surface-border-width) solid var(--sp-surface-border)">
        <p style="margin:0">Nested Ares · Relaxed · LTR. Dark and High contrast inherit.</p>
        <div style=${row}><sp-kbd keys="mod+k" platform="apple"></sp-kbd><sp-kbd>Space</sp-kbd></div>
      </section>
    </section>
  `,
};
