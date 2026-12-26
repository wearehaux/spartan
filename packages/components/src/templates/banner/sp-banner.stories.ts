import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import './define.js';
import type { BannerTone, BannerVariant, SpBanner } from './sp-banner.js';

type Args = { tone: BannerTone; variant: BannerVariant; heading: string; description: string; primaryAction: string; secondaryAction: string; dismissible: boolean; animate: boolean; onAction: (e: Event) => void; onDismiss: (e: Event) => void };

const copy: Record<BannerTone, [string, string, string, string]> = {
  accent: ['Reports now update in real time', 'Dashboards refresh as data arrives, with no manual sync.', 'Try it', 'Learn more'],
  info: ['Scheduled maintenance on Sunday', 'Exports pause from 02:00 to 03:00 UTC. Everything else keeps working.', 'View status', 'Remind me'],
  success: ['Your workspace is verified', 'Members can now sign in with single sign-on.', 'Configure', 'Manage members'],
  warning: ['Your trial ends in 3 days', 'Add a billing method to keep projects and history.', 'Upgrade plan', 'Compare plans'],
  danger: ['Payment failed', 'We could not charge the card ending in 4242. Update it to avoid interruption.', 'Update card', 'Contact support'],
};
const banner = (tone: BannerTone, extra: Partial<Args> = {}) => {
  const [heading, description, primary, secondary] = copy[tone];
  return html`<sp-banner tone=${tone} variant=${extra.variant ?? 'default'} heading=${heading} description=${description} primary-action=${primary} secondary-action=${secondary} ?dismissible=${extra.dismissible ?? true} ?animate=${extra.animate ?? false}></sp-banner>`;
};


const meta: Meta<Args> = {
  title: 'Templates/Banner',
  component: 'sp-banner',
  args: { tone: 'accent', variant: 'default', heading: copy.accent[0], description: copy.accent[1], primaryAction: copy.accent[2], secondaryAction: copy.accent[3], dismissible: true, animate: false, onAction: fn(), onDismiss: fn() },
  argTypes: { tone: { options: ['accent', 'info', 'success', 'warning', 'danger'], control: 'select' }, variant: { options: ['default', 'compact'], control: 'inline-radio' }, onAction: { table: { disable: true } }, onDismiss: { table: { disable: true } } },
  render: a => html`<sp-banner tone=${a.tone} variant=${a.variant} heading=${a.heading} description=${a.description} primary-action=${a.primaryAction} secondary-action=${a.secondaryAction} ?dismissible=${a.dismissible} ?animate=${a.animate} @sp-banner-action=${a.onAction} @sp-banner-dismiss=${a.onDismiss}></sp-banner>`,
  parameters: {
    layout: 'padded',
    docs: { description: { component: 'An announcement banner for the top of a page or card. Accent reads the Primary roles; Info, Success, Warning and Danger read the status roles. A decorative inline SVG line drawing sits at the end edge and draws in with `animate`. Dismissal collapses the space with grid rows and fades. Compact keeps one line.' } },
  },
};
export default meta;
type Story = StoryObj<Args>;

const host = (root: HTMLElement) => root.querySelector<SpBanner>('sp-banner')!;
const stack = 'display:grid;gap:var(--sp-density-space-4);max-inline-size:100%;min-inline-size:0';

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    const root = el.shadowRoot!;
    await expect(root.querySelector('.banner')!.getAttribute('role')).toBe('region');
    await expect(root.querySelector('.art')!.getAttribute('aria-hidden')).toBe('true');
    await userEvent.click(root.querySelector<HTMLElement>('.primary')!);
    await expect(args.onAction).toHaveBeenCalledTimes(1);
    await expect((args.onAction as ReturnType<typeof fn>).mock.calls[0][0].detail).toEqual({ action: 'primary' });
    await userEvent.click(root.querySelector<HTMLElement>('.dismiss')!);
    await expect(args.onDismiss).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(el.dismissed).toBe(true));
    await expect(root.querySelector('.frame')!.hasAttribute('inert')).toBe(true);
    el.show();
    await el.updateComplete;
    await expect(el.dismissed).toBe(false);
  },
};

export const Accent: Story = { render: () => banner('accent') };
export const Info: Story = { render: () => banner('info') };
export const Success: Story = { render: () => banner('success') };
export const Warning: Story = { render: () => banner('warning') };
export const Danger: Story = { render: () => banner('danger') };
export const Compact: Story = {
  render: () => html`<div style=${stack}>${(['accent', 'info', 'success', 'warning', 'danger'] as BannerTone[]).map(t => banner(t, { variant: 'compact' }))}</div>`,
};
export const DrawIn: Story = { render: () => banner('accent', { animate: true }) };

/** A canceled dismiss event keeps the banner. */
export const CancelDismiss: Story = {
  render: () => html`<sp-banner tone="warning" heading="Unsaved changes" description="Save before leaving." dismissible @sp-banner-dismiss=${(e: Event) => e.preventDefault()}></sp-banner>`,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    el.shadowRoot!.querySelector<HTMLElement>('.dismiss')!.focus();
    await userEvent.keyboard('{Enter}');
    await expect(el.dismissed).toBe(false);
  },
};

export const Styles: Story = {
  render: () => html`<div style=${stack}>${['Atlas', 'Selene', 'Helios', 'Ares'].map(style => html`<section data-sp-mode-style=${style} style=${stack}><strong>${style}</strong>${banner('accent')}${banner('warning', { variant: 'compact' })}</section>`)}</div>`,
};

export const Dark: Story = {
  render: () => html`<section data-sp-mode-color-scheme="Dark" style="${stack};padding:var(--sp-density-space-6);background:var(--sp-color-background-default);color:var(--sp-color-foreground-default)">${(['accent', 'info', 'success', 'warning', 'danger'] as BannerTone[]).map(t => banner(t))}</section>`,
};

export const Density: Story = {
  render: () => html`<div style=${stack}>${['Relaxed', 'Compact'].map(density => html`<section data-sp-mode-density=${density} style=${stack}><strong>${density}</strong>${banner('info')}${banner('info', { variant: 'compact' })}</section>`)}</div>`,
};

export const RTL: Story = {
  render: () => html`<section dir="rtl" style=${stack}><sp-banner tone="accent" heading="التقارير تتحدث الآن فوريًا" description="تتحدث اللوحات مع وصول البيانات." primary-action="جرّبها" secondary-action="اعرف المزيد" dismissible></sp-banner><sp-banner tone="warning" variant="compact" heading="تنتهي الفترة التجريبية خلال 3 أيام" description="أضف وسيلة دفع." primary-action="ترقية" dismissible></sp-banner></section>`,
};
