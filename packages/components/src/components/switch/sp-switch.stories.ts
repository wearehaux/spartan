import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';
import './define.js';
import '../button/define.js';
import type { SpSwitch, SwitchSize, SwitchShape, SwitchAppearance, SwitchPlacement } from './sp-switch.js';
type Args = { label: string; description: string; error: string; checked: boolean; disabled: boolean; invalid: boolean; required: boolean; name: string; value: string; size: SwitchSize; shape: SwitchShape; appearance: SwitchAppearance; placement: SwitchPlacement; onInput: (event: Event) => void; onChange: (event: Event) => void };
const meta: Meta<Args> = {
  title: 'Components/Switch', component: 'sp-switch',
  args: { label: 'Airplane mode', description: 'Turn off wireless connections', error: '', checked: false, disabled: false, invalid: false, required: false, name: 'airplane', value: 'enabled', size: 'base', shape: 'default', appearance: 'plain', placement: 'start', onInput: fn(), onChange: fn() },
  argTypes: { size: { options: ['sm', 'base', 'lg'], control: 'select' }, shape: { options: ['default', 'rounded', 'square'], control: 'select' }, appearance: { options: ['plain', 'boxed'], control: 'select' }, placement: { options: ['start', 'end'], control: 'select' }, onInput: { table: { disable: true } }, onChange: { table: { disable: true } } },
  render: a => html`<sp-switch label=${a.label} description=${a.description} error=${a.error} .checked=${a.checked} ?disabled=${a.disabled} ?invalid=${a.invalid} ?required=${a.required} name=${a.name} value=${a.value} size=${a.size} shape=${a.shape} appearance=${a.appearance} placement=${a.placement} @input=${a.onInput} @change=${a.onChange}></sp-switch>`,
  parameters: { layout: 'padded', design: { type: 'figma', url: 'https://www.figma.com/design/PhcMPmdpkpgxH3N83SvpBY/Spartan-DS?node-id=370-54' }, docs: { description: { component: 'Binary native Switch with form state, 44px minimum targets and independent System selection/focus. Default shape follows Style; Rounded and Square retain approved anatomy. Label, description, error and decorative thumb icon slots compose each control. Checkbox owns mixed selection.' } } },
};
export default meta;
type Story = StoryObj<Args>;
const stack = 'display:grid;gap:var(--sp-form-group-gap);max-inline-size:100%;min-inline-size:0';
export const Playground: Story = { play: async ({ canvasElement, args }) => { const host = canvasElement.querySelector<SpSwitch>('sp-switch')!; await userEvent.click(host.shadowRoot!.querySelector<HTMLElement>('.control')!); await expect(host.checked).toBe(true); await expect(args.onInput).toHaveBeenCalledTimes(1); await expect(args.onChange).toHaveBeenCalledTimes(1); } };
export const Sizes: Story = { render: () => html`<div style=${stack}>${(['sm', 'base', 'lg'] as const).map(size => html`<sp-switch size=${size} label=${size + ' off'}></sp-switch><sp-switch size=${size} checked label=${size + ' on'}></sp-switch>`)}</div>` };
export const Shapes: Story = { render: () => html`<div style=${stack}>${(['default', 'rounded', 'square'] as const).map(shape => html`<sp-switch shape=${shape} label=${shape + ' off'}></sp-switch><sp-switch shape=${shape} checked label=${shape + ' on'}></sp-switch>`)}</div>` };
export const States: Story = { render: () => html`<div style=${stack}><sp-switch label="Off"></sp-switch><sp-switch label="On" checked></sp-switch><sp-switch label="Invalid" error="Review this setting"></sp-switch><sp-switch label="On invalid" checked invalid></sp-switch><sp-switch label="Disabled off" disabled></sp-switch><sp-switch label="Disabled on" disabled checked></sp-switch></div>` };
export const Appearances: Story = { render: () => html`<div style=${stack}>${(['plain', 'boxed'] as const).map(appearance => (['start', 'end'] as const).map(placement => html`<sp-switch appearance=${appearance} placement=${placement} label=${appearance + ' · ' + placement} description="Focus is shared across devices" checked></sp-switch>`))}</div>` };
export const Styles: Story = { render: () => html`<div style=${stack}>${['Atlas', 'Selene', 'Helios', 'Ares'].map(style => html`<section data-sp-mode-style=${style}><sp-switch label=${style + ' off'}></sp-switch><sp-switch label=${style + ' on'} checked></sp-switch></section>`)}</div>` };
export const Density: Story = { render: () => html`<div style=${stack}>${['Relaxed', 'Compact'].map(density => html`<section data-sp-mode-density=${density}><sp-switch label=${density + ' typography and gaps'} description="Track metrics remain fixed; targets stay at least 44px" checked></sp-switch></section>`)}</div>` };
export const Composition: Story = { render: () => html`<fieldset style="border:0;padding:0;min-inline-size:0"><legend>Notifications</legend><div style=${stack}><sp-switch><span slot="label">Product updates</span><span slot="description">Only relevant announcements</span><span slot="icon">✓</span></sp-switch><sp-switch appearance="boxed" placement="end" checked><span slot="label">Share across devices</span><span slot="error">Review your account permissions</span></sp-switch><sp-switch aria-label="Enable quiet mode"></sp-switch></div></fieldset>` };
export const InForm: Story = {
  render: () => html`<form style=${stack} @submit=${(e: SubmitEvent) => { e.preventDefault(); const f = e.target as HTMLFormElement; f.querySelector('output')!.value = String(new FormData(f).get('sharing')); }}><sp-switch label="Share across devices" name="sharing" value="enabled" required></sp-switch><div style="display:flex;gap:var(--sp-form-group-gap)"><sp-button type="submit">Save</sp-button><sp-button type="reset" variant="secondary">Reset</sp-button></div><output></output></form>`,
  play: async ({ canvasElement }) => { const host = canvasElement.querySelector<SpSwitch>('sp-switch')!; await userEvent.click(host.shadowRoot!.querySelector<HTMLElement>('.control')!); await userEvent.click(canvasElement.querySelector('[type=submit]')!.shadowRoot!.querySelector('button')!); await expect(canvasElement.querySelector('output')!.value).toBe('enabled'); await userEvent.click(canvasElement.querySelector('[type=reset]')!.shadowRoot!.querySelector('button')!); await expect(host.checked).toBe(false); },
};
export const ThemeContract: Story = { render: () => html`<section data-sp-mode-style="Helios" data-sp-mode-primary="Purple" data-sp-mode-color-scheme="Dark" data-sp-mode-contrast="High" data-sp-mode-density="Compact" dir="rtl" style="display:grid;gap:var(--sp-form-group-gap);padding:var(--sp-surface-content-padding);background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default);max-inline-size:100%;box-sizing:border-box"><p dir="ltr" style="margin:0">Helios · Compact · Dark · High contrast · RTL</p><sp-switch label="Selection uses System despite Purple Brand" checked></sp-switch><sp-switch label="Review sharing permissions" checked error="Danger boundary and independent System focus" appearance="boxed" placement="end"></sp-switch><div data-sp-mode-style="Ares" data-sp-mode-density="Relaxed" dir="ltr"><sp-switch label="Nested Ares, Relaxed, LTR" checked description="Scheme, contrast and hue inherit"></sp-switch></div></section>` };

/** The thumb slides with a transform on every toggle; track colors ease only under the pointer. */
export const Motion: Story = {
  render: () => html`<div style=${stack}><sp-switch label="Wi-Fi"></sp-switch><sp-switch label="Bluetooth" checked></sp-switch><div dir="rtl"><sp-switch label="RTL" checked></sp-switch></div></div>`,
  play: async ({ canvasElement }) => {
    const [off, on, rtl] = [...canvasElement.querySelectorAll<SpSwitch>('sp-switch')];
    const thumb = (host: SpSwitch) => host.shadowRoot!.querySelector<HTMLElement>('.thumb')!;
    await expect(getComputedStyle(thumb(off)).translate).toBe('none');
    await expect(getComputedStyle(thumb(on)).translate).not.toBe('none');
    await expect(parseFloat(getComputedStyle(thumb(rtl)).translate)).toBeLessThan(0);
    await userEvent.click(off.shadowRoot!.querySelector<HTMLElement>('.control')!);
    await expect(off.checked).toBe(true);
    await Promise.all(thumb(off).getAnimations().map(a => a.finished));
    await expect(getComputedStyle(thumb(off)).translate).toBe(getComputedStyle(thumb(on)).translate);
  },
};
