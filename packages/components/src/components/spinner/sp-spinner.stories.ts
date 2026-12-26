import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect } from 'storybook/test';
import './define.js';
import '../button/define.js';
import type { SpSpinner, SpinnerSize, SpinnerVariant } from './sp-spinner.js';

type Args = { variant: SpinnerVariant; size: SpinnerSize; label: string };

const meta: Meta<Args> = {
  title: 'Components/Spinner',
  component: 'sp-spinner',
  args: { variant: 'ring', size: 'md', label: 'Loading' },
  argTypes: {
    variant: { options: ['ring', 'dots'], control: 'inline-radio' },
    size: { options: ['sm', 'md', 'lg'], control: 'inline-radio' },
    label: { control: 'text' },
  },
  render: a => html`<sp-spinner variant=${a.variant} size=${a.size} label=${a.label}></sp-spinner>`,
  parameters: {
    layout: 'padded',
    docs: { description: { component: 'Loading indicator with a rotating ring and a three-dot pulse. It draws in the current text color, scales with Density, announces a visually hidden label as a status, and swaps motion for a slow opacity pulse under reduced motion.' } },
  },
};
export default meta;
type Story = StoryObj<Args>;

const row = 'display:flex;flex-wrap:wrap;align-items:center;gap:var(--sp-space-stack-gap);min-inline-size:0';
const status = (host: SpSpinner) => host.shadowRoot!.querySelector<HTMLElement>('[role=status]');

export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpSpinner>('sp-spinner')!;
    await host.updateComplete;
    const el = status(host)!;
    await expect(el).not.toBeNull();
    await expect(el.textContent!.trim()).toBe('Loading');
    await expect(host.shadowRoot!.querySelector('.indicator')!.getAttribute('aria-hidden')).toBe('true');
    await expect(getComputedStyle(host.shadowRoot!.querySelector('.ring')!).animationName).not.toBe('none');
  },
};

export const Variants: Story = {
  render: () => html`<div style=${row}><sp-spinner variant="ring"></sp-spinner><sp-spinner variant="dots"></sp-spinner></div>`,
  play: async ({ canvasElement }) => {
    const [ring, dots] = [...canvasElement.querySelectorAll<SpSpinner>('sp-spinner')];
    await ring.updateComplete; await dots.updateComplete;
    await expect(ring.shadowRoot!.querySelector('.ring')).not.toBeNull();
    await expect(dots.shadowRoot!.querySelectorAll('.dot').length).toBe(3);
  },
};

export const Sizes: Story = {
  render: () => html`<div style="display:grid;gap:var(--sp-space-stack-gap)">${(['ring', 'dots'] as const).map(variant => html`<div style=${row}>${(['sm', 'md', 'lg'] as const).map(size => html`<sp-spinner variant=${variant} size=${size} label=${`${variant} ${size}`}></sp-spinner>`)}</div>`)}</div>`,
  play: async ({ canvasElement }) => {
    const [sm, md, lg] = [...canvasElement.querySelectorAll<SpSpinner>('sp-spinner')].slice(0, 3).map(s => s.shadowRoot!.querySelector<HTMLElement>('.ring')!.getBoundingClientRect().width);
    await expect(sm).toBeLessThan(md);
    await expect(md).toBeLessThan(lg);
  },
};

export const InheritsColor: Story = {
  name: 'Inherits color',
  render: () => html`<div style=${row}>
    <span style="color:var(--sp-color-foreground-default)"><sp-spinner></sp-spinner></span>
    <span style="color:var(--sp-color-foreground-muted)"><sp-spinner></sp-spinner></span>
    <span style="color:var(--sp-color-danger-text)"><sp-spinner variant="dots"></sp-spinner></span>
    <span style="color:var(--sp-color-primary-default)"><sp-spinner variant="dots"></sp-spinner></span>
  </div>`,
};

export const Labels: Story = {
  render: () => html`<div style=${row}>
    <sp-spinner label="Loading messages"></sp-spinner>
    <sp-spinner variant="dots" label="Assistant is thinking"></sp-spinner>
    <sp-spinner label=""></sp-spinner>
    <sp-spinner variant="dots"><span>Fetching results</span></sp-spinner>
  </div>`,
  play: async ({ canvasElement }) => {
    const [named, thinking, decorative, slotted] = [...canvasElement.querySelectorAll<SpSpinner>('sp-spinner')];
    for (const s of [named, thinking, decorative, slotted]) await s.updateComplete;
    await expect(status(named)!.textContent!.trim()).toBe('Loading messages');
    await expect(status(thinking)!.textContent!.trim()).toBe('Assistant is thinking');
    await expect(status(decorative)).toBeNull();
    await expect(decorative.shadowRoot!.querySelector('.base')!.getAttribute('aria-hidden')).toBe('true');
    await expect(slotted.shadowRoot!.querySelector('slot')!.assignedNodes().length).toBe(1);
  },
};

export const InContext: Story = {
  name: 'In context',
  render: () => html`<div style="display:grid;gap:var(--sp-space-section-gap)">
    <sp-button><sp-spinner slot="start" size="sm" label=""></sp-spinner>Saving</sp-button>
    <p style="display:flex;align-items:center;gap:var(--sp-space-control-gap);margin:0;color:var(--sp-color-foreground-muted)"><sp-spinner variant="dots" label="Assistant is typing"></sp-spinner><span aria-hidden="true">Thinking</span></p>
  </div>`,
};

export const ReducedMotion: Story = {
  name: 'Reduced motion',
  parameters: { docs: { description: { story: 'Under prefers-reduced-motion: reduce, rotation and bouncing stop and both variants pulse in opacity every two seconds. Enable the OS setting or the browser rendering emulation to review it.' } } },
  render: () => html`<div style=${row}><sp-spinner></sp-spinner><sp-spinner variant="dots"></sp-spinner></div>`,
};

export const Styles: Story = {
  render: () => html`<div style=${row}>${['Atlas', 'Selene', 'Helios', 'Ares'].map(style => html`<section data-sp-mode-style=${style} style=${row}><sp-spinner label=${style}></sp-spinner><sp-spinner variant="dots" label=${style + ' dots'}></sp-spinner></section>`)}</div>`,
};

export const Density: Story = {
  render: () => html`<div style=${row}>${['Relaxed', 'Compact'].map(density => html`<section data-sp-mode-density=${density} style=${row}><sp-spinner size="lg" label=${density}></sp-spinner><sp-spinner variant="dots" size="lg" label=${density + ' dots'}></sp-spinner></section>`)}</div>`,
};

export const ThemeContract: Story = {
  name: 'Theme contract',
  render: () => html`<section data-sp-mode-style="Helios" data-sp-mode-primary="Purple" data-sp-mode-color-scheme="Dark" data-sp-mode-contrast="High" data-sp-mode-density="Compact" dir="rtl" style="display:grid;gap:var(--sp-space-stack-gap);padding:var(--sp-space-surface-padding);background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default);max-inline-size:100%;box-sizing:border-box"><p dir="ltr" style="margin:0">Helios, Compact, Dark, High contrast, RTL</p><div style=${row}><sp-spinner size="lg"></sp-spinner><sp-spinner variant="dots" size="lg"></sp-spinner></div><div data-sp-mode-style="Ares" data-sp-mode-density="Relaxed" dir="ltr" style=${row}><sp-spinner size="lg"></sp-spinner><sp-spinner variant="dots" size="lg"></sp-spinner></div></section>`,
};
