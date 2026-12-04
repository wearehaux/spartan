import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, waitFor } from 'storybook/test';
import './define.js';
import '../button/define.js';
import type { SpSeparator, SeparatorOrientation } from './sp-separator.js';

type Args = { orientation: SeparatorOrientation; decorative: boolean; inset: boolean; label: string };
const meta: Meta<Args> = {
  title: 'Components/Separator', component: 'sp-separator',
  args: { orientation: 'horizontal', decorative: false, inset: false, label: '' },
  argTypes: { orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] } },
  render: a => html`<div style=${a.orientation === 'vertical' ? rowStyle : stackStyle}><span>Before</span><sp-separator orientation=${a.orientation} ?decorative=${a.decorative} ?inset=${a.inset}>${a.label}</sp-separator><span>After</span></div>`,
  parameters: { layout: 'padded', docs: { description: { component: 'A non-interactive horizontal or vertical divider with an optional centered label and an inset variant. Line color and thickness come from Semantic border roles, so Style, color scheme, contrast and density apply. Without a label the line has role separator and aria-orientation, or role none when decorative. With a label both lines are decorative and the label is read as text.' } } },
};
export default meta;
type Story = StoryObj<Args>;
const stackStyle = 'display:grid;gap:var(--sp-space-stack-gap);max-inline-size:24rem;color:var(--sp-color-foreground-default)';
const rowStyle = 'display:flex;align-items:center;gap:var(--sp-space-control-gap);color:var(--sp-color-foreground-default)';
const lineOf = (host: SpSeparator) => host.shadowRoot!.querySelector('ui-separator.line')!;

export const Playground: Story = { play: async ({ canvasElement }) => {
  const host = canvasElement.querySelector<SpSeparator>('sp-separator')!;
  await waitFor(() => expect(lineOf(host).getAttribute('role')).toBe('separator'));
  await expect(host.tabIndex).toBe(-1);
} };

export const Orientation: Story = {
  render: () => html`<div style=${stackStyle}>
    <div><p style="margin:0">Hollis Grant</p><sp-separator></sp-separator><p style="margin:0">Designs billing and onboarding flows.</p></div>
    <nav aria-label="Legal" style="display:flex;gap:var(--sp-space-control-gap)"><a href="#privacy">Privacy</a><sp-separator orientation="vertical"></sp-separator><a href="#terms">Terms</a><sp-separator orientation="vertical"></sp-separator><a href="#cookies">Cookies</a></nav>
  </div>`,
  play: async ({ canvasElement }) => {
    const [h, v] = [...canvasElement.querySelectorAll<SpSeparator>('sp-separator')];
    await waitFor(() => expect(lineOf(h).getAttribute('role')).toBe('separator'));
    await waitFor(() => expect(lineOf(v).getAttribute('aria-orientation')).toBe('vertical'));
    await expect(v.getBoundingClientRect().height).toBeGreaterThan(0);
  },
};

export const Decorative: Story = {
  render: () => html`<div style=${stackStyle}><span>Visual only</span><sp-separator decorative></sp-separator><span>The line is skipped by assistive technology</span></div>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpSeparator>('sp-separator')!;
    await waitFor(() => expect(lineOf(host).getAttribute('role')).toBe('none'));
    await expect(lineOf(host).hasAttribute('aria-orientation')).toBe(false);
  },
};

export const WithLabel: Story = {
  render: () => html`<div style=${stackStyle}><sp-button>Sign in with passkey</sp-button><sp-separator>or</sp-separator><sp-button>Email me a link</sp-button></div>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpSeparator>('sp-separator')!;
    const lines = [...host.shadowRoot!.querySelectorAll('ui-separator')];
    await waitFor(() => expect(lines.every(l => l.getAttribute('role') === 'none')).toBe(true));
    await expect(host.shadowRoot!.querySelector<HTMLElement>('.label')!.hidden).toBe(false);
    await expect(host.shadowRoot!.querySelector<HTMLElement>('.label')!.getBoundingClientRect().width).toBeGreaterThan(0);
  },
};

export const LabelOptions: Story = {
  render: () => html`<div style=${stackStyle}>
    <sp-separator>Today</sp-separator>
    <sp-separator inset>Inset label</sp-separator>
    <sp-separator>A longer label that stays on one line and shrinks the lines before it wraps the page layout</sp-separator>
    <div style="display:flex;block-size:8rem;gap:var(--sp-space-control-gap)"><sp-separator orientation="vertical">or</sp-separator></div>
  </div>`,
};

export const Inset: Story = {
  render: () => html`<div style=${stackStyle}><span>Default</span><sp-separator></sp-separator><span>Inset</span><sp-separator inset></sp-separator><span>Next row</span>
    <div style="display:flex;block-size:4rem;gap:var(--sp-space-control-gap)"><span>A</span><sp-separator orientation="vertical" inset></sp-separator><span>B</span></div></div>`,
  play: async ({ canvasElement }) => {
    const [plain, inset] = [...canvasElement.querySelectorAll<SpSeparator>('sp-separator')];
    const left = (h: SpSeparator) => h.shadowRoot!.querySelector('ui-separator')!.getBoundingClientRect().left - h.getBoundingClientRect().left;
    await expect(left(inset)).toBeGreaterThan(left(plain));
  },
};

export const Rows: Story = {
  render: () => html`<div style=${stackStyle}>${[['Plan', 'Pro'], ['Seats', '8 of 10'], ['Renews', 'December 1, 2026']].map(([k, v], i) => html`${i ? html`<sp-separator></sp-separator>` : ''}<dl style="display:flex;justify-content:space-between;margin:0"><dt>${k}</dt><dd style="margin:0">${v}</dd></dl>`)}</div>`,
};

export const Styles: Story = { render: () => html`<div style=${stackStyle}>${['Atlas', 'Selene', 'Helios', 'Ares'].map(style => html`<section data-sp-mode-style=${style}><span>${style}</span><sp-separator></sp-separator><sp-separator>or</sp-separator></section>`)}</div>` };
export const Density: Story = { render: () => html`<div style=${stackStyle}>${['Relaxed', 'Compact'].map(density => html`<section data-sp-mode-density=${density}><sp-separator>${density}</sp-separator></section>`)}</div>` };
export const ThemeContract: Story = { render: () => html`<section data-sp-mode-style="Helios" data-sp-mode-primary="Purple" data-sp-mode-color-scheme="Dark" data-sp-mode-contrast="High" data-sp-mode-density="Compact" dir="rtl" style="display:grid;gap:var(--sp-space-stack-gap);padding:var(--sp-space-surface-padding);background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default);max-inline-size:100%;box-sizing:border-box"><p dir="ltr" style="margin:0">Helios · Compact · Dark · High contrast · RTL</p><sp-separator inset></sp-separator><sp-separator>or</sp-separator><div dir="ltr" data-sp-mode-style="Ares" data-sp-mode-density="Relaxed" data-sp-mode-color-scheme="Light"><sp-separator inset>Nested Ares, Relaxed, Light, LTR</sp-separator></div></section>` };
