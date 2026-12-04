import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect } from 'storybook/test';
import { iconNode } from '../../../.storybook/icons.js';
import './define.js';
import type { SpBadge } from './sp-badge.js';
import type { BadgeSize, BadgeTone, BadgeVariant } from './sp-badge.js';

type Args = {
  label: string;
  variant: BadgeVariant;
  tone: BadgeTone;
  size: BadgeSize;
  dot: boolean;
  startIcon?: string;
};

const variants: BadgeVariant[] = ['solid', 'soft', 'outline'];
const tones: BadgeTone[] = ['neutral', 'primary', 'success', 'warning', 'danger', 'info'];
const sizes: BadgeSize[] = ['sm', 'md', 'lg'];
const row = 'display:flex;gap:12px;flex-wrap:wrap;align-items:center';
const label = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);

// Icons come from the licensed Central Icons set via the Icons panel; without it a plain plus stands in.
const CHECK = 'IconCheckmark1';

const meta: Meta<Args> = {
  title: 'Components/Badge',
  component: 'sp-badge',
  args: { label: 'Badge', variant: 'soft', tone: 'neutral', size: 'md', dot: false, startIcon: undefined },
  argTypes: {
    variant: { control: 'inline-radio', options: variants },
    tone: { control: 'select', options: tones },
    size: { control: 'inline-radio', options: sizes },
    dot: { control: 'boolean', description: 'Leading dot indicator. Decorative.' },
    startIcon: { name: 'Leading icon', control: 'text', description: 'Icon in the `start` slot. Pick one in the Icons panel, or type a name such as IconCheckmark1.' },
  },
  render: ({ label, variant, tone, size, dot, startIcon }) => html`
    <sp-badge variant=${variant} tone=${tone} size=${size} ?dot=${dot}>${iconNode(startIcon, 'start')}${label}</sp-badge>
  `,
  parameters: {
    iconPicker: { targets: [{ arg: 'startIcon', label: 'Leading icon' }] },
    docs: {
      description: {
        component:
          'A small, non-interactive status or label pill. Variants: `solid`, `soft` (default), `outline`. Tones: `neutral`, `primary` (follows the Brand hue), `success`, `warning`, `danger`, `info`. Sizes: `sm`, `md`, `lg`. The default slot is the label; the `start` slot takes a leading icon, and `dot` adds a leading dot. Spacing and height come from the Density collection, colors from the Semantic and Brand roles, so Style, Appearance, Contrast, Hue, and Density toolbars all apply. The badge has no role and no focus stop; the label text carries the meaning, so do not rely on tone alone.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {
  // The badge is static: it renders the label, is not focusable, and exposes no role of its own.
  play: async ({ canvasElement, args }) => {
    const host = canvasElement.querySelector<SpBadge>('sp-badge')!;
    await host.updateComplete;
    await expect(host.textContent?.trim()).toBe(args.label);
    await expect(host.shadowRoot!.querySelector('.base')).not.toBeNull();
    await expect(host.hasAttribute('tabindex')).toBe(false);
    await expect(host.hasAttribute('role')).toBe(false);
  },
};

export const Variants: Story = {
  render: ({ tone, size }) => html`<div style=${row}>${variants.map(v => html`<sp-badge variant=${v} tone=${tone} size=${size}>${label(v)}</sp-badge>`)}</div>`,
};

export const Tones: Story = {
  render: ({ size }) => html`
    <div style="display:grid;gap:12px">
      ${variants.map(v => html`<div style=${row}>${tones.map(t => html`<sp-badge variant=${v} tone=${t} size=${size}>${label(t)}</sp-badge>`)}</div>`)}
    </div>
  `,
  play: async ({ canvasElement }) => {
    // Tone changes the resolved fill: a solid danger badge is not drawn like a solid success badge.
    const fill = (tone: string) => getComputedStyle(canvasElement.querySelector(`sp-badge[variant=solid][tone=${tone}]`)!.shadowRoot!.querySelector('.base')!).backgroundColor;
    await expect(fill('danger')).not.toBe(fill('success'));
    await expect(fill('neutral')).not.toBe(fill('primary'));
  },
};

export const Sizes: Story = {
  render: ({ variant, tone }) => html`<div style=${row}>${sizes.map(s => html`<sp-badge variant=${variant} tone=${tone} size=${s}>${iconNode(CHECK, 'start')}${s.toUpperCase()}</sp-badge>`)}</div>`,
  play: async ({ canvasElement }) => {
    const height = (size: string) => canvasElement.querySelector(`sp-badge[size=${size}]`)!.getBoundingClientRect().height;
    await expect(height('md')).toBeGreaterThan(height('sm'));
    await expect(height('lg')).toBeGreaterThan(height('md'));
  },
};

// The three variants share one box: a transparent border keeps solid, soft, and outline the same size.
export const SameBoxAcrossVariants: Story = {
  render: ({ tone }) => html`<div style=${row}>${variants.map(v => html`<sp-badge variant=${v} tone=${tone}>Same</sp-badge>`)}</div>`,
  play: async ({ canvasElement }) => {
    const sizes = [...canvasElement.querySelectorAll('sp-badge')].map(b => b.getBoundingClientRect());
    await expect(new Set(sizes.map(r => Math.round(r.height))).size).toBe(1);
    await expect(new Set(sizes.map(r => Math.round(r.width))).size).toBe(1);
  },
};

export const WithIcon: Story = {
  render: ({ variant, size }) => html`<div style=${row}>${tones.map(t => html`<sp-badge variant=${variant} tone=${t} size=${size}>${iconNode(CHECK, 'start')}${label(t)}</sp-badge>`)}</div>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpBadge>('sp-badge')!;
    await host.updateComplete;
    const frame = host.shadowRoot!.querySelector('.icon')!;
    await expect(frame.classList.contains('has-content')).toBe(true);
    // The icon is decorative: its frame is hidden from assistive technology.
    await expect(frame.getAttribute('aria-hidden')).toBe('true');
  },
};

export const WithDot: Story = {
  render: ({ variant, size }) => html`<div style=${row}>${tones.map(t => html`<sp-badge variant=${variant} tone=${t} size=${size} dot>${label(t)}</sp-badge>`)}</div>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpBadge>('sp-badge')!;
    await host.updateComplete;
    const dot = host.shadowRoot!.querySelector('.dot')!;
    await expect(dot.getAttribute('aria-hidden')).toBe('true');
    host.dot = false;
    await host.updateComplete;
    await expect(host.shadowRoot!.querySelector('.dot')).toBeNull();
  },
};

const styleNames = ['Atlas', 'Selene', 'Helios', 'Ares'];

// The badge is a pill in every Style; a nested attribute re-resolves its color roles in the subtree.
export const Styles: Story = {
  render: ({ size }) => html`
    <div style="display:grid;gap:16px">
      ${styleNames.map(
        name => html`<div data-sp-mode-style=${name} style=${row}><span style="width:72px">${name}</span>${tones.map(t => html`<sp-badge tone=${t} size=${size}>${label(t)}</sp-badge>`)}</div>`,
      )}
    </div>
  `,
};

// Appearance: color scheme and contrast are inherited modes. High contrast swaps in the higher-contrast roles.
export const Appearance: Story = {
  render: ({ size }) => html`
    <div style="display:grid;gap:12px">
      ${[['Light', 'Normal'], ['Dark', 'Normal'], ['Light', 'High'], ['Dark', 'High']].map(
        ([scheme, contrast]) => html`
          <div data-sp-mode-color-scheme=${scheme} data-sp-mode-contrast=${contrast} style="${row};padding:12px;background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default)">
            <span style="width:120px">${scheme} · ${contrast}</span>
            ${variants.map(v => html`<sp-badge variant=${v} tone="primary" size=${size}>${label(v)}</sp-badge>`)}
            ${variants.map(v => html`<sp-badge variant=${v} tone="warning" size=${size}>${label(v)}</sp-badge>`)}
          </div>
        `,
      )}
    </div>
  `,
};

// Primary is a Brand role, so the Hue (Primary) attribute changes it while the other tones stay put.
export const Hues: Story = {
  render: ({ size }) => html`
    <div style="display:grid;gap:12px">
      ${['Blue', 'Orange', 'Purple', 'Sky'].map(
        hue => html`<div data-sp-mode-primary=${hue} style=${row}><span style="width:72px">${hue}</span>${variants.map(v => html`<sp-badge variant=${v} tone="primary" size=${size}>${label(v)}</sp-badge>`)}</div>`,
      )}
    </div>
  `,
};

// Density is a separate token collection: it changes the Large height and the spacing tokens.
export const Density: Story = {
  render: () => html`
    <div style="display:grid;gap:16px">
      ${['Relaxed', 'Compact'].map(
        mode => html`<div data-sp-mode-density=${mode} style=${row}><span style="width:72px">${mode}</span>${sizes.map(s => html`<sp-badge size=${s} tone="primary" dot>${s.toUpperCase()}</sp-badge>`)}</div>`,
      )}
    </div>
  `,
};

export const Directions: Story = {
  render: ({ variant, tone, size }) => html`
    <div style="display:grid;gap:12px">
      ${(['ltr', 'rtl'] as const).map(
        dir => html`<div dir=${dir} style=${row}><span style="width:48px">${dir.toUpperCase()}</span><sp-badge variant=${variant} tone=${tone} size=${size} dot>Dot</sp-badge><sp-badge variant=${variant} tone=${tone} size=${size}>${iconNode(CHECK, 'start')}Icon</sp-badge></div>`,
      )}
    </div>
  `,
  play: async ({ canvasElement }) => {
    const label = (dir: string) => canvasElement.querySelector(`[dir=${dir}] sp-badge`)!.shadowRoot!.querySelector('.label')!.getBoundingClientRect();
    const dot = (dir: string) => canvasElement.querySelector(`[dir=${dir}] sp-badge`)!.shadowRoot!.querySelector('.dot')!.getBoundingClientRect();
    // The dot leads the label: left of it in LTR, right of it in RTL.
    await expect(dot('ltr').right).toBeLessThanOrEqual(label('ltr').left);
    await expect(dot('rtl').left).toBeGreaterThanOrEqual(label('rtl').right);
  },
};

// A label wider than its container truncates with an ellipsis instead of overflowing.
export const LongLabel: Story = {
  args: { label: 'A very long badge label that cannot fit' },
  render: ({ label, variant, tone, size }) => html`<div style="max-inline-size:140px"><sp-badge variant=${variant} tone=${tone} size=${size} dot>${label}</sp-badge></div>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpBadge>('sp-badge')!;
    await expect(host.getBoundingClientRect().width).toBeLessThanOrEqual(140);
  },
};

// Inline with text, as a badge normally sits next to a heading or a table cell.
export const InContext: Story = {
  render: () => html`
    <p style="margin:0;font:var(--sp-type-body-size)/var(--sp-type-body-line-height) var(--sp-type-body-family),system-ui,sans-serif;color:var(--sp-color-foreground-default)">
      Deploy to production <sp-badge tone="success" size="sm" dot>Live</sp-badge> after review <sp-badge tone="warning" size="sm">Pending</sp-badge>
    </p>
  `,
};

export const ThemeContract: Story = {
  render: () => html`
    <section data-sp-mode-style="Helios" data-sp-mode-primary="Purple" data-sp-mode-density="Compact" data-sp-mode-color-scheme="Dark" data-sp-mode-contrast="High" dir="rtl"
      style="display:grid;gap:var(--sp-form-group-gap);padding:var(--sp-surface-content-padding);background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default)">
      <p style="margin:0">Helios · Purple Brand · Compact · Dark · High contrast · RTL.</p>
      <div style=${row}>${tones.map(t => html`<sp-badge variant="solid" tone=${t} dot>${label(t)}</sp-badge>`)}</div>
      <section data-sp-mode-style="Ares" data-sp-mode-primary="Sky" data-sp-mode-density="Relaxed" data-sp-mode-color-scheme="Light" dir="ltr"
        style="display:grid;gap:var(--sp-form-group-gap);padding:var(--sp-surface-content-padding);background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default);border:var(--sp-surface-border-width) solid var(--sp-surface-border)">
        <p style="margin:0">Nested Ares · Sky Brand · Relaxed · Light · High contrast inherited · LTR.</p>
        <div style=${row}>${tones.map(t => html`<sp-badge variant="outline" tone=${t} size="lg">${iconNode(CHECK, 'start')}${label(t)}</sp-badge>`)}</div>
      </section>
    </section>
  `,
};
