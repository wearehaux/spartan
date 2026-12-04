import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect } from 'storybook/test';
import './define.js';
import type { SpSkeleton } from './sp-skeleton.js';
import type { SkeletonVariant } from './sp-skeleton.js';

type Args = {
  variant: SkeletonVariant;
  lines: number;
  width: string;
  height: string;
  label: string;
};

const row = 'display:flex;gap:16px;flex-wrap:wrap;align-items:center';
const variants: SkeletonVariant[] = ['text', 'circle', 'rect'];
const styleNames = ['Atlas', 'Selene', 'Helios', 'Ares'];
const host = (root: Element, selector = 'sp-skeleton') => root.querySelector<SpSkeleton>(selector)!;
const shapes = (el: SpSkeleton) => [...el.shadowRoot!.querySelectorAll<HTMLElement>('[part=shape]')];

const meta: Meta<Args> = {
  title: 'Components/Skeleton',
  component: 'sp-skeleton',
  args: { variant: 'rect', lines: 3, width: '', height: '', label: '' },
  argTypes: {
    variant: { control: 'inline-radio', options: variants },
    lines: { control: { type: 'number', min: 1, max: 8 }, description: 'Text lines. Used by `text` only.' },
    width: { control: 'text', description: 'CSS width, such as 12rem or 50%. A bare number means pixels.' },
    height: { control: 'text', description: 'CSS height. For `text`, the height of each line.' },
    label: { control: 'text', description: 'Exposes the skeleton as role="status" with this visually hidden text.' },
  },
  render: ({ variant, lines, width, height, label }) => html`
    <div style="max-inline-size:320px">
      <sp-skeleton variant=${variant} lines=${lines} width=${width} height=${height} label=${label}></sp-skeleton>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'Loading placeholder with `text`, `circle`, and `rect` variants. The shimmer stops under `prefers-reduced-motion: reduce` and leaves a static fill. Hidden from assistive technology by default; set `label` for a standalone status. Radii follow the Style toolbar, line height and spacing follow Density, colors follow the semantic roles, so Scheme, Contrast, and Hue apply without per-component work. Size with `width` and `height`, or the `--skeleton-width` and `--skeleton-height` custom properties.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {
  // Without a label the placeholder is decorative: aria-hidden, no status role, no accessible name.
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    const base = el.shadowRoot!.querySelector('[part=base]')!;
    await expect(base.getAttribute('aria-hidden')).toBe('true');
    await expect(base.getAttribute('role')).toBeNull();
  },
};

export const Variants: Story = {
  render: () => html`
    <div style="display:grid;gap:24px;max-inline-size:320px">
      <sp-skeleton variant="text" lines="3"></sp-skeleton>
      <sp-skeleton variant="circle"></sp-skeleton>
      <sp-skeleton variant="rect"></sp-skeleton>
    </div>
  `,
};

// A multi-line text block draws one bar per line and shortens the last, as a paragraph ends short.
export const TextLines: Story = {
  render: () => html`
    <div style="display:grid;gap:24px;max-inline-size:320px">
      <sp-skeleton variant="text"></sp-skeleton>
      <sp-skeleton variant="text" lines="2"></sp-skeleton>
      <sp-skeleton variant="text" lines="5"></sp-skeleton>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const [one, two, five] = [...canvasElement.querySelectorAll<SpSkeleton>('sp-skeleton')];
    await Promise.all([one.updateComplete, two.updateComplete, five.updateComplete]);
    await expect(shapes(one)).toHaveLength(1);
    await expect(shapes(two)).toHaveLength(2);
    await expect(shapes(five)).toHaveLength(5);
    const [first, last] = shapes(five).filter((_, i, all) => i === 0 || i === all.length - 1);
    await expect(last.getBoundingClientRect().width).toBeLessThan(first.getBoundingClientRect().width);
    // A single line is full width, not shortened.
    const lone = shapes(one)[0];
    await expect(Math.round(lone.getBoundingClientRect().width)).toBe(Math.round(one.getBoundingClientRect().width));
  },
};

// Size by property or by custom property. A bare number is pixels. A circle is square by width or height.
export const Sizing: Story = {
  render: () => html`
    <div style="display:grid;gap:24px;max-inline-size:360px">
      <div style=${row}>
        <sp-skeleton variant="circle" width="24"></sp-skeleton>
        <sp-skeleton variant="circle" width="40"></sp-skeleton>
        <sp-skeleton variant="circle" height="64"></sp-skeleton>
      </div>
      <sp-skeleton variant="rect" width="12rem" height="6rem"></sp-skeleton>
      <sp-skeleton variant="text" lines="2" width="75%" height="20"></sp-skeleton>
      <sp-skeleton id="css-hooks" variant="rect" style="--skeleton-width:50%;--skeleton-height:32px"></sp-skeleton>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const circles = [...canvasElement.querySelectorAll<SpSkeleton>('sp-skeleton[variant=circle]')];
    await Promise.all(circles.map(c => c.updateComplete));
    for (const [i, expected] of [24, 40, 64].entries()) {
      const rect = shapes(circles[i])[0].getBoundingClientRect();
      await expect(Math.round(rect.width)).toBe(expected);
      await expect(Math.round(rect.height)).toBe(expected);
    }
    const hooked = host(canvasElement, '#css-hooks');
    await hooked.updateComplete;
    await expect(Math.round(shapes(hooked)[0].getBoundingClientRect().height)).toBe(32);
  },
};

// With a label the skeleton is a polite status region. The text is visually hidden, the shapes stay aria-hidden.
export const Labelled: Story = {
  args: { label: 'Loading profile' },
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    const base = el.shadowRoot!.querySelector('[part=base]')!;
    await expect(base.getAttribute('role')).toBe('status');
    await expect(base.hasAttribute('aria-hidden')).toBe(false);
    await expect(base.textContent).toContain('Loading profile');
    await expect(el.shadowRoot!.querySelector('.shapes')!.getAttribute('aria-hidden')).toBe('true');
    // The label takes no layout space.
    const label = el.shadowRoot!.querySelector<HTMLElement>('.label')!.getBoundingClientRect();
    await expect(label.width).toBeLessThanOrEqual(1);
  },
};

// The shimmer is a CSS animation; reduced motion removes it and leaves the static fill. The story
// asserts the animation is running here, and that the fill stays visible either way.
export const Shimmer: Story = {
  render: () => html`<div style="max-inline-size:320px"><sp-skeleton variant="text" lines="2"></sp-skeleton></div>`,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    const bar = shapes(el)[0];
    const style = getComputedStyle(bar);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    await expect(style.animationName === 'none').toBe(reduced);
    await expect(style.backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
  },
};

export const Styles: Story = {
  render: () => html`
    <div style="display:grid;gap:20px">
      ${styleNames.map(
        name => html`
          <div data-sp-mode-style=${name} style=${row}>
            <span style="inline-size:72px">${name}</span>
            <sp-skeleton variant="circle"></sp-skeleton>
            <sp-skeleton variant="rect" width="96" height="40"></sp-skeleton>
            <sp-skeleton variant="text" lines="2" width="160"></sp-skeleton>
          </div>
        `,
      )}
    </div>
  `,
  play: async ({ canvasElement }) => {
    const radius = async (name: string) => {
      const el = host(canvasElement, `[data-sp-mode-style="${name}"] sp-skeleton[variant=rect]`);
      await el.updateComplete;
      return parseFloat(getComputedStyle(shapes(el)[0]).borderTopLeftRadius);
    };
    await expect(await radius('Ares')).toBe(0);
    await expect(await radius('Atlas')).toBeGreaterThan(0);
  },
};

// Density is a separate collection: a nested attribute re-resolves the text line height and gap.
export const Density: Story = {
  render: () => html`
    <div style="display:grid;gap:24px">
      ${['Relaxed', 'Compact'].map(
        mode => html`
          <div data-sp-mode-density=${mode} style=${row}>
            <span style="inline-size:72px">${mode}</span>
            <sp-skeleton variant="text" lines="3" width="200"></sp-skeleton>
          </div>
        `,
      )}
    </div>
  `,
  play: async ({ canvasElement }) => {
    const lineHeight = async (mode: string) => {
      const el = host(canvasElement, `[data-sp-mode-density="${mode}"] sp-skeleton`);
      await el.updateComplete;
      return shapes(el)[0].getBoundingClientRect().height;
    };
    await expect(await lineHeight('Compact')).toBeLessThanOrEqual(await lineHeight('Relaxed'));
  },
};

export const Schemes: Story = {
  render: () => html`
    <div style="display:grid;gap:16px">
      ${[
        ['Light', 'Normal'],
        ['Dark', 'Normal'],
        ['Light', 'High'],
        ['Dark', 'High'],
      ].map(
        ([scheme, contrast]) => html`
          <div data-sp-mode-color-scheme=${scheme} data-sp-mode-contrast=${contrast}
            style="${row};padding:var(--sp-surface-content-padding);background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default)">
            <span style="inline-size:120px">${scheme} · ${contrast}</span>
            <sp-skeleton variant="circle"></sp-skeleton>
            <sp-skeleton variant="text" lines="2" width="200"></sp-skeleton>
          </div>
        `,
      )}
    </div>
  `,
};

// The sweep starts on the leading side. The last text line shortens from the inline end in both directions.
export const Directions: Story = {
  render: () => html`
    <div style="display:grid;gap:16px;max-inline-size:320px">
      ${(['ltr', 'rtl'] as const).map(
        dir => html`<div dir=${dir}><sp-skeleton variant="text" lines="3"></sp-skeleton></div>`,
      )}
    </div>
  `,
  play: async ({ canvasElement }) => {
    const side = async (dir: string) => {
      const el = host(canvasElement, `[dir=${dir}] sp-skeleton`);
      await el.updateComplete;
      const [first, , last] = shapes(el);
      return { first: first.getBoundingClientRect(), last: last.getBoundingClientRect() };
    };
    const ltr = await side('ltr');
    const rtl = await side('rtl');
    // The short last line hugs the inline start, so it is flush left in LTR and flush right in RTL.
    await expect(Math.round(ltr.last.left)).toBe(Math.round(ltr.first.left));
    await expect(Math.round(rtl.last.right)).toBe(Math.round(rtl.first.right));
  },
};

// A loading card: the container owns aria-busy, so the placeholders stay decorative.
export const Composition: Story = {
  render: () => html`
    <article aria-busy="true" aria-label="Loading message"
      style="display:grid;grid-template-columns:auto 1fr;gap:var(--sp-density-space-3);max-inline-size:360px;padding:var(--sp-density-card-padding-y) var(--sp-density-card-padding-x);border:var(--sp-surface-border-width) solid var(--sp-surface-border);border-radius:var(--sp-surface-radius)">
      <sp-skeleton variant="circle"></sp-skeleton>
      <div style="display:grid;gap:var(--sp-density-space-3)">
        <sp-skeleton variant="text" width="40%"></sp-skeleton>
        <sp-skeleton variant="text" lines="3"></sp-skeleton>
        <sp-skeleton variant="rect" height="96"></sp-skeleton>
      </div>
    </article>
  `,
};

// Nested modes: Helios, Purple Brand, Compact, Dark, High contrast, RTL, with a nested Ares, Relaxed, LTR scope.
export const ThemeContract: Story = {
  render: () => html`
    <section data-sp-mode-style="Helios" data-sp-mode-primary="Purple" data-sp-mode-density="Compact" data-sp-mode-color-scheme="Dark" data-sp-mode-contrast="High" dir="rtl"
      style="display:grid;gap:var(--sp-form-group-gap);padding:var(--sp-surface-content-padding);background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default)">
      <p style="margin:0">Helios · Purple Brand · Compact · Dark · High contrast · RTL.</p>
      <div style=${row}>
        <sp-skeleton variant="circle"></sp-skeleton>
        <sp-skeleton variant="text" lines="3" width="220"></sp-skeleton>
        <sp-skeleton variant="rect" width="96" height="40"></sp-skeleton>
      </div>
      <section data-sp-mode-style="Ares" data-sp-mode-density="Relaxed" dir="ltr"
        style="display:grid;gap:var(--sp-form-group-gap);padding:var(--sp-surface-content-padding);border:var(--sp-surface-border-width) solid var(--sp-surface-border)">
        <p style="margin:0">Nested Ares · Relaxed · LTR. Dark and High contrast inherit.</p>
        <div style=${row}>
          <sp-skeleton variant="circle"></sp-skeleton>
          <sp-skeleton variant="text" lines="3" width="220"></sp-skeleton>
          <sp-skeleton variant="rect" width="96" height="40" label="Loading preview"></sp-skeleton>
        </div>
      </section>
    </section>
  `,
};
