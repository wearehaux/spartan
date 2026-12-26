import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, userEvent, waitFor } from 'storybook/test';
import './define.js';
import '../field/define.js';
import type { SpFormLayout } from './sp-form-layout.js';

type Args = { saveBar: boolean };
const meta: Meta<Args> = {
  title: 'Components/Form Layout', component: 'sp-form-layout',
  subcomponents: { 'sp-form-section': 'sp-form-section', 'sp-fieldset': 'sp-fieldset' },
  args: { saveBar: false },
  parameters: { layout: 'padded', docs: { description: { component: 'Settings-style forms. `sp-form-section` puts its heading and description beside its fields on a wide container and stacks them on a narrow one (container queries). `sp-fieldset` groups related controls under a legend. `sp-form-layout` adds a footer action bar; with `save-bar` the bar is sticky and slides up (Base, emphasized) once the form is edited.' } } },
};
export default meta;
type Story = StoryObj<Args>;

const onSubmit = (event: SubmitEvent) => {
  event.preventDefault();
  const form = event.currentTarget as HTMLFormElement;
  const output = form.querySelector('output'); if (output) output.value = 'Saved';
  const layout = form.querySelector<SpFormLayout>('sp-form-layout');
  if (layout) layout.dirty = false;
};

const settingsPage = (saveBar: boolean) => html`<form @submit=${onSubmit} style="max-inline-size:960px;min-inline-size:0">
  <sp-form-layout ?save-bar=${saveBar}>
    <sp-form-section heading="Profile" description="How you appear to teammates across the workspace.">
      <sp-field label="Display name" description="Shown on your profile and in mentions." required><sp-input name="display-name" value="Ada Lovelace" autocomplete="name"></sp-input></sp-field>
      <sp-field label="Username" description="Letters, numbers and dashes." counter><sp-input name="username" value="ada" maxlength="39" autocomplete="username"></sp-input></sp-field>
      <sp-field label="Bio" optional counter><sp-textarea name="bio" maxlength="160" value="Analyst. Writes notes longer than the programs."></sp-textarea></sp-field>
      <sp-field label="Timezone" description="Used for reminders and digests."><sp-select name="timezone" value="utc"><sp-select-item value="utc">UTC</sp-select-item><sp-select-item value="cet">Central European Time</sp-select-item><sp-select-item value="pt">Pacific Time</sp-select-item></sp-select></sp-field>
    </sp-form-section>
    <sp-form-section heading="Notifications" description="Choose what we email you about. Security alerts are always on.">
      <sp-fieldset legend="Email me about" description="Sent to ada@example.com">
        <sp-field label="Product updates" description="New features and improvements, about once a month." orientation="horizontal"><sp-switch name="updates" checked></sp-switch></sp-field>
        <sp-field label="Comments and mentions" description="When someone replies to you or mentions you." orientation="horizontal"><sp-switch name="mentions" checked></sp-switch></sp-field>
        <sp-field label="Security alerts" description="New sign-ins and password changes." orientation="horizontal" disabled><sp-switch name="security" checked></sp-switch></sp-field>
      </sp-fieldset>
      <sp-field label="Digest" description="A summary of activity you missed."><sp-radio-group name="digest" value="weekly"><sp-radio-group-item value="daily" label="Daily"></sp-radio-group-item><sp-radio-group-item value="weekly" label="Weekly"></sp-radio-group-item><sp-radio-group-item value="never" label="Never"></sp-radio-group-item></sp-radio-group></sp-field>
    </sp-form-section>
    <sp-form-section heading="Danger zone" description="These actions cannot be undone." tone="danger">
      <sp-field label="Transfer ownership" description="Give another admin full control of this workspace." orientation="horizontal"><sp-button type="button" variant="secondary">Transfer</sp-button></sp-field>
      <sp-field label="Delete workspace" description="Removes every project, file and member permanently." orientation="horizontal"><sp-button type="button" variant="danger">Delete workspace</sp-button></sp-field>
    </sp-form-section>
    <span slot="status">${saveBar ? 'You have unsaved changes' : html`<output></output>`}</span>
    <sp-button slot="actions" type="reset" variant="secondary">${saveBar ? 'Discard' : 'Cancel'}</sp-button>
    <sp-button slot="actions" type="submit">Save changes</sp-button>
  </sp-form-layout>
</form>`;

export const SettingsPage: Story = {
  render: () => settingsPage(false),
  play: async ({ canvasElement }) => {
    const section = canvasElement.querySelector('sp-form-section')!;
    await waitFor(() => expect(section.shadowRoot!.querySelector('[role=group]')!.getAttribute('aria-labelledby')).toBe('heading'));
    const layout = canvasElement.querySelector<SpFormLayout>('sp-form-layout')!;
    const input = canvasElement.querySelector('sp-input')!;
    await userEvent.type(input.shadowRoot!.querySelector('input')!, ' King');
    await expect(layout.dirty).toBe(true);
    await expect(layout.shadowRoot!.querySelector('.footer')!.hasAttribute('inert')).toBe(false);
  },
};
export const Stacked: Story = {
  render: () => html`<div style="inline-size:min(100%, 420px);resize:horizontal;overflow:auto;padding:var(--sp-density-space-1)">${settingsPage(false)}</div>`,
  play: async ({ canvasElement }) => {
    const section = canvasElement.querySelector('sp-form-section')!; await section.updateComplete;
    const header = section.shadowRoot!.querySelector('.header')!.getBoundingClientRect(), content = section.shadowRoot!.querySelector('.content')!.getBoundingClientRect();
    await expect(content.top).toBeGreaterThanOrEqual(header.bottom);
  },
};
export const SaveBar: Story = {
  render: () => settingsPage(true),
  play: async ({ canvasElement }) => {
    const layout = canvasElement.querySelector<SpFormLayout>('sp-form-layout')!; await layout.updateComplete;
    const footer = layout.shadowRoot!.querySelector('.footer')!;
    await expect(footer.hasAttribute('inert')).toBe(true);
    const sw = canvasElement.querySelectorAll('sp-switch')[0]!;
    await userEvent.click(sw.shadowRoot!.querySelector<HTMLElement>('.control')!);
    await waitFor(() => expect(footer.hasAttribute('inert')).toBe(false));
    await userEvent.click(canvasElement.querySelector('[type=reset]')!.shadowRoot!.querySelector('button')!);
    await waitFor(() => expect(layout.dirty).toBe(false));
    await expect(footer.hasAttribute('inert')).toBe(true);
  },
};
const compact = (label: string) => html`<sp-form-layout>
  <sp-form-section heading=${label} description="Profile settings in this Style.">
    <sp-field label="Display name" required><sp-input name="n" value="Ada"></sp-input></sp-field>
    <sp-field label="Handle" error="That handle is taken." counter maxlength="20"><sp-input name="h" value="ada-lovelace"></sp-input></sp-field>
    <sp-field label="Public profile" description="Anyone with the link can see it." orientation="horizontal"><sp-switch name="p" checked></sp-switch></sp-field>
  </sp-form-section>
  <sp-form-section heading="Danger zone" tone="danger"><sp-field label="Delete account" orientation="horizontal"><sp-button type="button" variant="danger">Delete</sp-button></sp-field></sp-form-section>
  <sp-button slot="actions" variant="secondary" type="button">Cancel</sp-button><sp-button slot="actions" type="button">Save</sp-button>
</sp-form-layout>`;
export const Styles: Story = {
  render: () => html`<div style="display:grid;gap:var(--sp-space-section-gap)">${['Atlas', 'Selene', 'Helios', 'Ares'].map(style => html`<section data-sp-mode-style=${style} style="padding:var(--sp-surface-content-padding);background:var(--sp-color-surface-default);min-inline-size:0">${compact(style)}</section>`)}</div>`,
};
export const Density: Story = {
  render: () => html`<div style="display:grid;gap:var(--sp-space-section-gap)">${['Relaxed', 'Compact'].map(density => html`<section data-sp-mode-density=${density} style="padding:var(--sp-surface-content-padding);background:var(--sp-color-surface-default);min-inline-size:0">${compact(density)}</section>`)}</div>`,
};
export const RTL: Story = {
  render: () => html`<div dir="rtl" lang="ar" style="max-inline-size:960px">
    <sp-form-layout save-bar>
      <sp-form-section heading="الملف الشخصي" description="كيف يراك زملاؤك">
        <sp-field label="الاسم" required><sp-input name="n" value="آدا"></sp-input></sp-field>
        <sp-field label="الإشعارات" description="تصلك على بريدك" orientation="horizontal"><sp-switch name="s" checked></sp-switch></sp-field>
      </sp-form-section>
      <span slot="status">لديك تغييرات غير محفوظة</span>
      <sp-button slot="actions" variant="secondary" type="button">تجاهل</sp-button><sp-button slot="actions" type="button">حفظ</sp-button>
    </sp-form-layout>
  </div>`,
  play: async ({ canvasElement }) => {
    const section = canvasElement.querySelector('sp-form-section')!; await section.updateComplete;
    const header = section.shadowRoot!.querySelector('.header')!.getBoundingClientRect(), content = section.shadowRoot!.querySelector('.content')!.getBoundingClientRect();
    if (section.getBoundingClientRect().width >= 768) await expect(header.left).toBeGreaterThanOrEqual(content.right);
  },
};
