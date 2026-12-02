import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';
import { iconNode } from '../../../.storybook/icons.js';
import './define.js';
import type { SpAlert } from './sp-alert.js';
import type { AlertRole, AlertTone, AlertVariant } from './sp-alert.js';

type Args = {
  tone: AlertTone;
  variant: AlertVariant;
  dismissible: boolean;
  open: boolean;
  alertRole: AlertRole;
  noIcon: boolean;
  title: string;
  description: string;
  actions: boolean;
  customIcon?: string;
  onDismiss: (event: Event) => void;
};

const tones: AlertTone[] = ['neutral', 'info', 'success', 'warning', 'danger'];
const variants: AlertVariant[] = ['soft', 'outline', 'solid'];
const row = 'display:flex;gap:12px;flex-wrap:wrap;align-items:center';
const stack = 'display:grid;gap:12px';
const label = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
const TITLE = 'Your plan renews soon';
const DESCRIPTION = 'Review the billing details before the next cycle so nothing is interrupted.';

// Alert actions are plain buttons here so the stories do not depend on other components.
const actionButtons = html`<button slot="actions" type="button" style="font:inherit;color:inherit;background:none;border:1px solid currentColor;border-radius:var(--sp-style-button-radius);padding:4px 12px;cursor:pointer">Review</button><button slot="actions" type="button" style="font:inherit;color:inherit;background:none;border:0;text-decoration:underline;cursor:pointer">Later</button>`;

const alertFor = (tone: AlertTone, variant: AlertVariant, extra: { dismissible?: boolean; actions?: boolean } = {}) => html`
  <sp-alert tone=${tone} variant=${variant} ?dismissible=${extra.dismissible}>
    <span slot="title">${label(tone)} ${variant}</span>${DESCRIPTION}${extra.actions ? actionButtons : nothing}
  </sp-alert>`;

const meta: Meta<Args> = {
  title: 'Components/Alert',
  component: 'sp-alert',
  args: { tone: 'info', variant: 'soft', dismissible: false, open: true, alertRole: 'auto', noIcon: false, title: TITLE, description: DESCRIPTION, actions: false, customIcon: undefined, onDismiss: fn() },
  argTypes: {
    tone: { control: 'select', options: tones },
    variant: { control: 'inline-radio', options: variants },
    dismissible: { control: 'boolean', description: 'Shows a dismiss button that fires `dismiss`, then closes the alert.' },
    open: { control: 'boolean' },
    alertRole: { control: 'inline-radio', options: ['auto', 'alert', 'status', 'none'], description: '`auto` is alert for danger and status for the other tones.' },
    noIcon: { control: 'boolean', description: 'Hides the default tone glyph.' },
    actions: { control: 'boolean', description: 'Adds buttons to the `actions` slot.' },
    customIcon: { name: 'Custom icon', control: 'text', description: 'Icon in the `icon` slot. Pick one in the Icons panel, or type a name such as IconBell.' },
    onDismiss: { table: { disable: true } },
  },
  render: ({ tone, variant, dismissible, open, alertRole, noIcon, title, description, actions, customIcon, onDismiss }) => html`
    <sp-alert tone=${tone} variant=${variant} alert-role=${alertRole} ?dismissible=${dismissible} .open=${open} ?no-icon=${noIcon} @dismiss=${onDismiss}>
      ${iconNode(customIcon, 'icon')}${title ? html`<span slot="title">${title}</span>` : nothing}${description}${actions ? actionButtons : nothing}
    </sp-alert>
  `,
  parameters: {
    iconPicker: { targets: [{ arg: 'customIcon', label: 'Custom icon' }] },
    docs: {
      description: {
        component:
          'An inline message for a notice that stays in view. Tones: `neutral`, `info`, `success`, `warning`, `danger`. Variants: `soft` (default), `outline`, `solid`. Slots: `icon` (replaces the default tone glyph), `title`, the default slot for the description, and `actions`. `dismissible` adds a dismiss button that fires a cancelable `dismiss` event and then closes the alert; `open` shows or hides it. The container is a live region: `role="alert"` for danger and `role="status"` for the other tones, changeable with `alert-role`. The tone is never color alone: every tone but neutral has a default glyph with a text name, and the title and description carry the message. Actions sit at the end of the row and wrap below the text when the alert is narrow or the text is long. Colors come from the Semantic status roles, spacing from Density, radius from Style, so every toolbar setting and RTL apply.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {
  play: async ({ canvasElement, args }) => {
    const host = canvasElement.querySelector<SpAlert>('sp-alert')!;
    await host.updateComplete;
    const base = host.shadowRoot!.querySelector('.base')!;
    await expect(base.getAttribute('role')).toBe('status');
    await expect(host.querySelector('[slot=title]')?.textContent).toBe(args.title);
    // No dismiss button until `dismissible` is set.
    await expect(host.shadowRoot!.querySelector('.dismiss')).toBeNull();
  },
};

export const Tones: Story = {
  render: () => html`<div style=${stack}>${tones.map(t => alertFor(t, 'soft'))}</div>`,
  play: async ({ canvasElement }) => {
    // Tone changes the resolved fill and, except neutral, adds a named glyph (not color alone).
    const fill = (tone: string) => getComputedStyle(canvasElement.querySelector(`sp-alert[tone=${tone}]`)!.shadowRoot!.querySelector('.base')!).backgroundColor;
    await expect(fill('danger')).not.toBe(fill('success'));
    await expect(fill('info')).not.toBe(fill('warning'));
    for (const t of ['info', 'success', 'warning', 'danger']) {
      const glyph = canvasElement.querySelector(`sp-alert[tone=${t}]`)!.shadowRoot!.querySelector('.icon svg')!;
      await expect(glyph.getAttribute('role')).toBe('img');
      await expect(glyph.getAttribute('aria-label')).toBeTruthy();
    }
    await expect(canvasElement.querySelector('sp-alert[tone=neutral]')!.shadowRoot!.querySelector('.icon svg')).toBeNull();
  },
};

export const Variants: Story = {
  render: () => html`
    <div style="display:grid;gap:20px">
      ${variants.map(v => html`<div style=${stack}>${tones.map(t => alertFor(t, v))}</div>`)}
    </div>
  `,
  play: async ({ canvasElement }) => {
    const base = (v: string) => canvasElement.querySelector(`sp-alert[variant=${v}][tone=danger]`)!.shadowRoot!.querySelector('.base')!;
    await expect(getComputedStyle(base('solid')).backgroundColor).not.toBe(getComputedStyle(base('soft')).backgroundColor);
    await expect(getComputedStyle(base('outline')).backgroundColor).toBe('rgba(0, 0, 0, 0)');
    // The three variants share one box height: a transparent border keeps soft and solid the same size.
    await expect(Math.round(base('soft').getBoundingClientRect().height)).toBe(Math.round(base('outline').getBoundingClientRect().height));
  },
};

export const WithActions: Story = {
  render: () => html`<div style=${stack}>${variants.map(v => alertFor('info', v, { actions: true, dismissible: true }))}</div>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpAlert>('sp-alert')!;
    await host.updateComplete;
    const actions = host.shadowRoot!.querySelector('.actions')!;
    await expect(actions.classList.contains('has-content')).toBe(true);
    // On a wide alert the actions sit beside the text, not below it.
    const content = host.shadowRoot!.querySelector('.content')!.getBoundingClientRect();
    await expect(actions.getBoundingClientRect().top).toBeLessThan(content.bottom);
  },
};

// Below the text column minimum the actions wrap under the text instead of squeezing it.
export const NarrowActionsWrap: Story = {
  render: () => html`<div style="max-inline-size:280px">${alertFor('warning', 'soft', { actions: true, dismissible: true })}</div>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpAlert>('sp-alert')!;
    await host.updateComplete;
    const content = host.shadowRoot!.querySelector('.content')!.getBoundingClientRect();
    const actions = host.shadowRoot!.querySelector('.actions')!.getBoundingClientRect();
    await expect(actions.top).toBeGreaterThanOrEqual(content.bottom);
    await expect(host.getBoundingClientRect().width).toBeLessThanOrEqual(280);
  },
};

export const Dismissible: Story = {
  args: { dismissible: true, tone: 'success' },
  play: async ({ canvasElement, args }) => {
    const host = canvasElement.querySelector<SpAlert>('sp-alert')!;
    await host.updateComplete;
    const button = host.shadowRoot!.querySelector<HTMLButtonElement>('.dismiss')!;
    await expect(button.getAttribute('aria-label')).toBe('Dismiss');
    await userEvent.click(button);
    await host.updateComplete;
    await expect(args.onDismiss).toHaveBeenCalledTimes(1);
    await expect(host.open).toBe(false);
    await expect(host.hasAttribute('open')).toBe(false);
    await expect(getComputedStyle(host).display).toBe('none');
  },
};

export const DismissWithKeyboard: Story = {
  args: { dismissible: true },
  play: async ({ canvasElement, args }) => {
    const host = canvasElement.querySelector<SpAlert>('sp-alert')!;
    await host.updateComplete;
    // The dismiss button is a native button in the tab order, and Enter activates it.
    const button = host.shadowRoot!.querySelector<HTMLButtonElement>('.dismiss')!;
    await expect(button.tabIndex).toBe(0);
    button.focus();
    await expect(host.shadowRoot!.activeElement).toBe(button);
    await userEvent.keyboard('{Enter}');
    await expect(args.onDismiss).toHaveBeenCalledTimes(1);
    await expect(host.open).toBe(false);
  },
};

// The event is cancelable: a handler can keep the alert open, for example while saving.
export const DismissCanceled: Story = {
  args: { dismissible: true },
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpAlert>('sp-alert')!;
    await host.updateComplete;
    host.addEventListener('dismiss', event => event.preventDefault(), { once: true });
    await userEvent.click(host.shadowRoot!.querySelector('.dismiss')!);
    await host.updateComplete;
    await expect(host.open).toBe(true);
    await expect(getComputedStyle(host).display).not.toBe('none');
  },
};

export const Closed: Story = {
  args: { open: false },
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpAlert>('sp-alert')!;
    await host.updateComplete;
    await expect(getComputedStyle(host).display).toBe('none');
    host.open = true;
    await host.updateComplete;
    await expect(getComputedStyle(host).display).not.toBe('none');
  },
};

// Danger interrupts a screen reader with role=alert; every other tone is a polite status. Both are overridable.
export const Roles: Story = {
  render: () => html`
    <div style=${stack}>
      ${tones.map(t => alertFor(t, 'soft'))}
      <sp-alert tone="danger" alert-role="status"><span slot="title">Danger, polite</span>Overridden to status.</sp-alert>
      <sp-alert tone="info" alert-role="alert"><span slot="title">Info, urgent</span>Overridden to alert.</sp-alert>
      <sp-alert tone="info" alert-role="none"><span slot="title">Info, no role</span>Static content.</sp-alert>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const role = (selector: string) => canvasElement.querySelector(selector)!.shadowRoot!.querySelector('.base')!.getAttribute('role');
    await expect(role('sp-alert[tone=danger]')).toBe('alert');
    for (const t of ['neutral', 'info', 'success', 'warning']) await expect(role(`sp-alert[tone=${t}]`)).toBe('status');
    await expect(role('sp-alert[alert-role=status]')).toBe('status');
    await expect(role('sp-alert[tone=info][alert-role=alert]')).toBe('alert');
    await expect(role('sp-alert[alert-role=none]')).toBeNull();
  },
};

export const Icons: Story = {
  render: () => html`
    <div style=${stack}>
      <sp-alert tone="info" no-icon><span slot="title">No icon</span>The default glyph is hidden.</sp-alert>
      <sp-alert tone="neutral">${iconNode('IconBell', 'icon')}<span slot="title">Custom icon</span>A slotted icon replaces the default glyph.</sp-alert>
      <sp-alert tone="success" tone-label="Saved"><span slot="title">Named glyph</span>The default glyph is announced as Saved.</sp-alert>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const [none, custom, named] = [...canvasElement.querySelectorAll<SpAlert>('sp-alert')];
    await Promise.all([none.updateComplete, custom.updateComplete, named.updateComplete]);
    await expect(none.shadowRoot!.querySelector('.icon')!.classList.contains('has-content')).toBe(false);
    await expect(custom.shadowRoot!.querySelector('.icon')!.classList.contains('has-content')).toBe(true);
    await expect(named.shadowRoot!.querySelector('.icon svg')!.getAttribute('aria-label')).toBe('Saved');
  },
};

export const TitleOrDescriptionOnly: Story = {
  render: () => html`
    <div style=${stack}>
      <sp-alert tone="info" dismissible><span slot="title">Title only</span></sp-alert>
      <sp-alert tone="info" dismissible>Description only, with no title.</sp-alert>
      <sp-alert tone="info"><span slot="title">Title and description</span>Both slots are filled.</sp-alert>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const [titleOnly, descOnly] = [...canvasElement.querySelectorAll<SpAlert>('sp-alert')];
    await Promise.all([titleOnly.updateComplete, descOnly.updateComplete]);
    const shown = (host: SpAlert, part: string) => getComputedStyle(host.shadowRoot!.querySelector(`.${part}`)!).display !== 'none';
    await expect(shown(titleOnly, 'title')).toBe(true);
    await expect(shown(titleOnly, 'description')).toBe(false);
    await expect(shown(descOnly, 'title')).toBe(false);
    await expect(shown(descOnly, 'description')).toBe(true);
  },
};

// Long text and a long unbroken word wrap inside the alert instead of overflowing it.
export const LongText: Story = {
  render: () => html`
    <div style="max-inline-size:360px">
      <sp-alert tone="danger" variant="soft" dismissible>
        <span slot="title">A deliberately long title that needs several lines to fit in a narrow alert</span>
        This description is long enough to wrap over many lines and includes an unbroken token: Supercalifragilisticexpialidocious_Supercalifragilisticexpialidocious_Supercalifragilisticexpialidocious.
        ${actionButtons}
      </sp-alert>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpAlert>('sp-alert')!;
    await host.updateComplete;
    const rect = host.getBoundingClientRect();
    await expect(rect.width).toBeLessThanOrEqual(360);
    await expect(host.scrollWidth).toBeLessThanOrEqual(host.clientWidth + 1);
    const dismiss = host.shadowRoot!.querySelector('.dismiss')!.getBoundingClientRect();
    await expect(dismiss.right).toBeLessThanOrEqual(rect.right);
  },
};

const styleNames = ['Atlas', 'Selene', 'Helios', 'Ares'];

// The surface radius and treatment are Style roles; a nested attribute re-resolves them in the subtree.
export const Styles: Story = {
  render: () => html`
    <div style="display:grid;gap:16px">
      ${styleNames.map(name => html`<div data-sp-mode-style=${name} style=${stack}><span>${name}</span>${alertFor('warning', 'soft', { dismissible: true })}${alertFor('info', 'outline')}</div>`)}
    </div>
  `,
};

// Appearance: color scheme and contrast are inherited modes. High contrast swaps in the higher-contrast roles.
export const Appearance: Story = {
  render: () => html`
    <div style="display:grid;gap:12px">
      ${[['Light', 'Normal'], ['Dark', 'Normal'], ['Light', 'High'], ['Dark', 'High']].map(
        ([scheme, contrast]) => html`
          <div data-sp-mode-color-scheme=${scheme} data-sp-mode-contrast=${contrast} style="${stack};padding:12px;background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default)">
            <span>${scheme} · ${contrast}</span>
            ${variants.map(v => alertFor('danger', v, { dismissible: true }))}
          </div>
        `,
      )}
    </div>
  `,
};

// Neutral, info and the status tones are Semantic roles, so the Brand hue does not change them.
export const Hues: Story = {
  render: () => html`
    <div style="display:grid;gap:12px">
      ${['Blue', 'Orange', 'Purple', 'Sky'].map(
        hue => html`<div data-sp-mode-primary=${hue} style=${stack}><span>${hue}</span>${alertFor('info', 'soft', { actions: true, dismissible: true })}</div>`,
      )}
    </div>
  `,
};

// Density is a separate token collection: it changes the spacing, type and control sizes together.
export const Density: Story = {
  render: () => html`
    <div style="display:grid;gap:16px">
      ${['Relaxed', 'Compact'].map(mode => html`<div data-sp-mode-density=${mode} style=${stack}><span>${mode}</span>${alertFor('success', 'soft', { actions: true, dismissible: true })}</div>`)}
    </div>
  `,
  play: async ({ canvasElement }) => {
    const height = (mode: string) => canvasElement.querySelector(`[data-sp-mode-density=${mode}] sp-alert`)!.getBoundingClientRect().height;
    await expect(height('Compact')).toBeLessThanOrEqual(height('Relaxed'));
  },
};

export const Directions: Story = {
  render: () => html`
    <div style="display:grid;gap:12px">
      ${(['ltr', 'rtl'] as const).map(dir => html`<div dir=${dir}>${alertFor('info', 'soft', { actions: true, dismissible: true })}</div>`)}
    </div>
  `,
  play: async ({ canvasElement }) => {
    const parts = (dir: string) => {
      const root = canvasElement.querySelector(`[dir=${dir}] sp-alert`)!.shadowRoot!;
      return { icon: root.querySelector('.icon')!.getBoundingClientRect(), content: root.querySelector('.content')!.getBoundingClientRect(), dismiss: root.querySelector('.dismiss')!.getBoundingClientRect() };
    };
    const ltr = parts('ltr');
    const rtl = parts('rtl');
    // The icon leads the text and the dismiss button trails it: left to right in LTR, mirrored in RTL.
    await expect(ltr.icon.right).toBeLessThanOrEqual(ltr.content.left);
    await expect(ltr.dismiss.left).toBeGreaterThanOrEqual(ltr.content.right);
    await expect(rtl.icon.left).toBeGreaterThanOrEqual(rtl.content.right);
    await expect(rtl.dismiss.right).toBeLessThanOrEqual(rtl.content.left);
  },
};

export const ThemeContract: Story = {
  render: () => html`
    <section data-sp-mode-style="Helios" data-sp-mode-primary="Purple" data-sp-mode-density="Compact" data-sp-mode-color-scheme="Dark" data-sp-mode-contrast="High" dir="rtl"
      style="display:grid;gap:var(--sp-form-group-gap);padding:var(--sp-surface-content-padding);background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default)">
      <p style="margin:0">Helios · Purple Brand · Compact · Dark · High contrast · RTL.</p>
      ${variants.map(v => alertFor('warning', v, { actions: true, dismissible: true }))}
      <section data-sp-mode-style="Ares" data-sp-mode-primary="Sky" data-sp-mode-density="Relaxed" data-sp-mode-color-scheme="Light" dir="ltr"
        style="display:grid;gap:var(--sp-form-group-gap);padding:var(--sp-surface-content-padding);background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default);border:var(--sp-surface-border-width) solid var(--sp-surface-border)">
        <p style="margin:0">Nested Ares · Sky Brand · Relaxed · Light · High contrast inherited · LTR.</p>
        ${variants.map(v => alertFor('success', v, { actions: true, dismissible: true }))}
      </section>
    </section>
  `,
};
