import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, userEvent, waitFor } from 'storybook/test';
import './define.js';
import type { SpField, FieldOrientation } from './sp-field.js';

type Args = { label: string; description: string; error: string; required: boolean; optional: boolean; disabled: boolean; invalid: boolean; counter: boolean; maxlength: number; orientation: FieldOrientation };
const meta: Meta<Args> = {
  title: 'Components/Field', component: 'sp-field',
  args: { label: 'Display name', description: 'Shown on your profile and in mentions.', error: '', required: false, optional: false, disabled: false, invalid: false, counter: false, maxlength: 0, orientation: 'vertical' },
  argTypes: { orientation: { options: ['vertical', 'horizontal'], control: 'inline-radio' }, maxlength: { control: { type: 'number', min: 0 } } },
  render: a => html`<sp-field style="inline-size:min(100%, 360px)" label=${a.label} description=${a.description} error=${a.error} ?required=${a.required} ?optional=${a.optional} ?disabled=${a.disabled} ?invalid=${a.invalid} ?counter=${a.counter} maxlength=${a.maxlength || ''} orientation=${a.orientation}><sp-input name="display-name" value="Ada Lovelace"></sp-input></sp-field>`,
  parameters: { layout: 'padded', docs: { description: { component: 'Form field wrapper. Label, optional or required marker, description, error and character count around any sp-* control. The field keeps those texts as light-DOM elements next to the control and passes their IDs to the control\'s public `labelledBy` and `describedBy` properties, so the native element inside the control\'s shadow root gets its name and description. Errors open with a 0fr to 1fr row and fade in; the description cross-fades out while an error shows.' } } },
};
export default meta;
type Story = StoryObj<Args>;
const stack = 'display:grid;gap:var(--sp-density-space-6);inline-size:min(100%, 420px);min-inline-size:0';
const field = (root: HTMLElement, selector = 'sp-field') => root.querySelector<SpField>(selector)!;
const settle = (el: Element) => Promise.all(el.shadowRoot!.getAnimations().map(a => a.finished.catch(() => {})));

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const host = field(canvasElement); await host.updateComplete;
    const input = host.querySelector('sp-input')!; await input.updateComplete;
    const native = input.shadowRoot!.querySelector('input')!;
    await waitFor(() => expect(native.getAttribute('aria-label')).toBe('Display name'));
    await expect(native.ariaDescribedByElements?.map(el => el.textContent)).toEqual(['Shown on your profile and in mentions.']);
    await userEvent.click(host.shadowRoot!.querySelector<HTMLElement>('.label')!);
    await expect(input.matches(':focus-within')).toBe(true);
  },
};
export const Required: Story = {
  args: { label: 'Work email', description: 'We send invoices here.', required: true },
  render: a => html`<sp-field style="inline-size:min(100%, 360px)" label=${a.label} description=${a.description} ?required=${a.required}><sp-input type="email" name="email" autocomplete="email"></sp-input></sp-field>`,
  play: async ({ canvasElement }) => {
    const host = field(canvasElement); const input = host.querySelector('sp-input')!; await input.updateComplete;
    await waitFor(() => expect(input.required).toBe(true));
    await expect(input.shadowRoot!.querySelector('input')!.required).toBe(true);
    await expect(host.shadowRoot!.querySelector('.required')!.hasAttribute('hidden')).toBe(false);
  },
};
export const Optional: Story = {
  args: { label: 'Company', optional: true, description: '' },
  play: async ({ canvasElement }) => {
    const input = field(canvasElement).querySelector('sp-input')!; await input.updateComplete;
    await waitFor(() => expect(input.shadowRoot!.querySelector('input')!.getAttribute('aria-label')).toBe('Company Optional'));
  },
};
export const Description: Story = {
  render: () => html`<div style=${stack}>
    <sp-field label="Username" description="Letters, numbers and dashes. You can change it once a month."><sp-input name="username" value="ada"></sp-input></sp-field>
    <sp-field label="Website"><span slot="description">Shown on your profile. Use a full URL such as <strong>https://example.com</strong>.</span><sp-input name="site"></sp-input></sp-field>
  </div>`,
};
export const Error: Story = {
  args: { label: 'Workspace URL', description: 'Lowercase letters and dashes only.', error: 'That URL is already taken.' },
  play: async ({ canvasElement }) => {
    const host = field(canvasElement); const input = host.querySelector('sp-input')!; await input.updateComplete;
    const native = input.shadowRoot!.querySelector('input')!;
    await waitFor(() => expect(native.getAttribute('aria-invalid')).toBe('true'));
    await expect(native.ariaDescribedByElements?.map(el => el.textContent)).toEqual(['That URL is already taken.', 'Lowercase letters and dashes only.']);
    host.error = ''; await host.updateComplete;
    await waitFor(() => expect(native.hasAttribute('aria-invalid')).toBe(false));
    await expect(input.invalid).toBe(false);
  },
};
export const CharacterCount: Story = {
  render: () => html`<div style=${stack}>
    <sp-field label="Bio" description="A short introduction for your profile." counter><sp-textarea name="bio" maxlength="60" value="Product designer building calm tools for busy teams."></sp-textarea></sp-field>
    <sp-field label="Status" description="A soft limit: you can type past it, and the field turns invalid." counter maxlength="24"><sp-input name="status" value="Heads down on the launch"></sp-input></sp-field>
  </div>`,
  play: async ({ canvasElement }) => {
    const [bio, status] = [...canvasElement.querySelectorAll<SpField>('sp-field')];
    await waitFor(() => expect(bio.shadowRoot!.querySelector('.counter')!.textContent).toBe('52/60'));
    await expect(bio.shadowRoot!.querySelector('.counter')!.getAttribute('data-level')).toBe('default');
    const input = status.querySelector('sp-input')!;
    await userEvent.type(input.shadowRoot!.querySelector('input')!, '!');
    await waitFor(() => expect(status.shadowRoot!.querySelector('.counter')!.getAttribute('data-level')).toBe('danger'));
    await expect(input.invalid).toBe(true);
    await userEvent.type(input.shadowRoot!.querySelector('input')!, '{Backspace}');
    await waitFor(() => expect(status.shadowRoot!.querySelector('.counter')!.getAttribute('data-level')).toBe('warning'));
    await expect(input.invalid).toBe(false);
  },
};
export const WithEachControl: Story = {
  render: () => html`<div style=${stack}>
    <sp-field label="Full name" description="sp-input"><sp-input name="name" autocomplete="name"></sp-input></sp-field>
    <sp-field label="About" description="sp-textarea"><sp-textarea name="about"></sp-textarea></sp-field>
    <sp-field label="Timezone" description="sp-select"><sp-select name="tz" placeholder="Choose a timezone"><sp-select-item value="utc">UTC</sp-select-item><sp-select-item value="cet">Central European Time</sp-select-item><sp-select-item value="pt">Pacific Time</sp-select-item></sp-select></sp-field>
    <sp-field label="Plan" description="sp-radio-group"><sp-radio-group name="plan" value="pro"><sp-radio-group-item value="free" label="Free"></sp-radio-group-item><sp-radio-group-item value="pro" label="Pro"></sp-radio-group-item></sp-radio-group></sp-field>
    <sp-field label="Terms" description="sp-checkbox, named by the field label"><sp-checkbox name="terms"></sp-checkbox></sp-field>
    <sp-field label="Two-factor authentication" description="sp-switch in a horizontal field" orientation="horizontal"><sp-switch name="2fa" checked></sp-switch></sp-field>
    <sp-field label="Native input" description="A plain input gets aria-labelledby and aria-describedby"><input name="native" style="font:inherit;padding:var(--sp-field-padding-y) var(--sp-field-padding-x-default)" /></sp-field>
  </div>`,
  play: async ({ canvasElement }) => {
    const switchHost = canvasElement.querySelector('sp-switch')!;
    await userEvent.click([...canvasElement.querySelectorAll<SpField>('sp-field')][5].shadowRoot!.querySelector<HTMLElement>('.label')!);
    await expect(switchHost.checked).toBe(false);
    const native = canvasElement.querySelector('input[name=native]')!;
    await waitFor(() => expect(native.getAttribute('aria-labelledby')).toMatch(/-label$/));
  },
};
export const Disabled: Story = {
  render: () => html`<div style=${stack}>
    <sp-field label="API key" description="Managed by your organization." disabled><sp-input name="key" value="sk_live_1234"></sp-input></sp-field>
    <sp-field label="Beta features" description="Disabled on the control itself is reflected too."><sp-switch name="beta" disabled></sp-switch></sp-field>
    <sp-field label="Disabled wins over invalid" error="This message stays, the Danger color does not." disabled><sp-input name="x"></sp-input></sp-field>
  </div>`,
  play: async ({ canvasElement }) => {
    const [first, second, third] = [...canvasElement.querySelectorAll<SpField>('sp-field')];
    await waitFor(() => expect(first.querySelector('sp-input')!.disabled).toBe(true));
    await waitFor(() => expect(second.shadowRoot!.querySelector('.root')!.hasAttribute('data-disabled')).toBe(true));
    await expect(third.shadowRoot!.querySelector('.root')!.hasAttribute('data-invalid')).toBe(false);
    first.disabled = false; await first.updateComplete;
    await waitFor(() => expect(first.querySelector('sp-input')!.disabled).toBe(false));
  },
};
const sample = (title: string) => html`<sp-field label=${title + ' name'} description="Shown on your profile." required><sp-input name="n"></sp-input></sp-field>
  <sp-field label="Handle" error="That handle is taken." counter maxlength="20"><sp-input name="h" value="ada-lovelace"></sp-input></sp-field>
  <sp-field label="Public profile" description="Anyone with the link can see it." orientation="horizontal"><sp-switch name="p" checked></sp-switch></sp-field>`;
export const Styles: Story = {
  render: () => html`<div style="display:grid;gap:var(--sp-space-section-gap);grid-template-columns:repeat(auto-fit, minmax(min(100%, 280px), 1fr))">${['Atlas', 'Selene', 'Helios', 'Ares'].map(style => html`<section data-sp-mode-style=${style} style="display:grid;gap:var(--sp-density-space-6);min-inline-size:0"><strong>${style}</strong>${sample(style)}</section>`)}</div>`,
};
export const Density: Story = {
  render: () => html`<div style="display:grid;gap:var(--sp-space-section-gap);grid-template-columns:repeat(auto-fit, minmax(min(100%, 280px), 1fr))">${['Relaxed', 'Compact'].map(density => html`<section data-sp-mode-density=${density} style="display:grid;gap:var(--sp-density-space-6);min-inline-size:0"><strong>${density}</strong>${sample(density)}</section>`)}</div>`,
};
export const RTL: Story = {
  render: () => html`<div dir="rtl" lang="ar" style=${stack}>
    <sp-field label="الاسم الكامل" description="يظهر في ملفك الشخصي" required><sp-input name="name"></sp-input></sp-field>
    <sp-field label="النبذة" counter error="النبذة طويلة جدا" maxlength="20"><sp-textarea name="bio" value="مصممة منتجات في فريق صغير"></sp-textarea></sp-field>
    <sp-field label="الإشعارات" description="تصلك على بريدك" orientation="horizontal"><sp-switch name="n" checked></sp-switch></sp-field>
  </div>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpField>('sp-field')!; await host.updateComplete;
    const label = host.shadowRoot!.querySelector('.label')!.getBoundingClientRect(), marker = host.shadowRoot!.querySelector('.required')!.getBoundingClientRect();
    await expect(marker.right).toBeLessThanOrEqual(label.left + 1);
  },
};
export const Motion: Story = {
  render: () => html`<div style=${stack}>
    <sp-field id="motion" label="Workspace URL" description="Lowercase letters and dashes only."><sp-input name="url" value="acme"></sp-input></sp-field>
    <div style="display:flex;gap:var(--sp-density-control-gap)">
      <sp-button size="sm" @click=${(e: Event) => { const f = (e.currentTarget as HTMLElement).closest('div')!.parentElement!.querySelector<SpField>('#motion')!; f.error = f.error ? '' : 'That URL is already taken.'; }}>Toggle error</sp-button>
    </div>
    <p style="margin:0;color:var(--sp-color-foreground-muted);font-size:var(--sp-font-size-body-small)">The error opens its row (0fr to 1fr) and fades down 2px at Fast with the emphasized curve; it leaves at Instant. The description cross-fades. With reduced motion the row snaps and only opacity changes.</p>
  </div>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpField>('#motion')!; await host.updateComplete;
    await waitFor(() => expect(host.shadowRoot!.querySelector('.root')!.hasAttribute('data-ready')).toBe(true));
    const error = host.shadowRoot!.querySelector<HTMLElement>('.error')!;
    await expect(error.getBoundingClientRect().height).toBe(0);
    host.error = 'That URL is already taken.';
    await waitFor(() => expect(error.hasAttribute('data-open')).toBe(true));
    await expect(error.getAnimations({ subtree: true }).length).toBeGreaterThan(0);
    await settle(host);
    await expect(error.getBoundingClientRect().height).toBeGreaterThan(0);
    await expect(getComputedStyle(error.querySelector('.text')!).opacity).toBe('1');
  },
};
