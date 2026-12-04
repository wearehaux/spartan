import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { iconNode } from '../../../.storybook/icons.js';
import './define.js';
import '../button/define.js';
import type { SpToggle, ToggleSize, ToggleVariant } from './sp-toggle.js';

type Args = {
  label: string;
  variant: ToggleVariant;
  size: ToggleSize;
  pressed: boolean;
  disabled: boolean;
  iconOnly: boolean;
  icon: string;
  name: string;
  value: string;
  onInput: (event: Event) => void;
  onChange: (event: Event) => void;
};

const variants: ToggleVariant[] = ['ghost', 'outline'];
const sizes: ToggleSize[] = ['sm', 'md', 'lg'];
const row = 'display:flex;gap:12px;flex-wrap:wrap;align-items:center';
const stack = 'display:grid;gap:16px;max-inline-size:100%;min-inline-size:0';
const BOLD = 'IconBold';
const ITALIC = 'IconItalic';
const PIN = 'IconPin';
const inner = (host: Element) => host.shadowRoot!.querySelector('button')!;
const first = (root: Element) => root.querySelector<SpToggle>('sp-toggle')!;

const meta: Meta<Args> = {
  title: 'Components/Toggle',
  component: 'sp-toggle',
  args: { label: 'Bold', variant: 'ghost', size: 'md', pressed: false, disabled: false, iconOnly: false, icon: BOLD, name: 'bold', value: 'on', onInput: fn(), onChange: fn() },
  argTypes: {
    variant: { control: 'inline-radio', options: variants },
    size: { control: 'inline-radio', options: sizes },
    icon: { control: 'text', description: 'Icon in the `start` slot. Pick one in the Icons panel, or type a name such as IconBold.' },
    onInput: { table: { disable: true } },
    onChange: { table: { disable: true } },
  },
  render: a => html`<sp-toggle variant=${a.variant} size=${a.size} name=${a.name} value=${a.value} label=${a.iconOnly ? a.label : ''} ?icon-only=${a.iconOnly} .pressed=${a.pressed} ?disabled=${a.disabled} @input=${a.onInput} @change=${a.onChange}>${iconNode(a.icon, 'start')}${a.iconOnly ? '' : a.label}</sp-toggle>`,
  parameters: {
    iconPicker: { targets: [{ arg: 'icon', label: 'Icon' }] },
    docs: {
      description: {
        component:
          'Two-state pressed button (`aria-pressed`), not a switch. Wraps ui-sdk Toggle around a native button, so Enter and Space toggle it. Form associated: submits `name=value` while pressed. `ghost` and `outline` variants, `sm`, `md` and `lg` sizes, a `start` icon slot and an `icon-only` square that requires a `label`. Style owns the radius, Density owns height, padding, type and glyph size, and System owns focus. Controls under 44px keep a 44px hit area. A press fires `input` then `change` (both bubble and are composed); read `event.target.pressed`. Setting `pressed` fires nothing.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<Args>;

// Interaction test: a real pointer click toggles, then the keyboard (Tab to focus, Enter, then Space) toggles.
export const Playground: Story = {
  play: async ({ canvasElement, args }) => {
    const host = first(canvasElement);
    await userEvent.click(inner(host));
    await expect(host.pressed).toBe(true);
    await expect(inner(host).getAttribute('aria-pressed')).toBe('true');
    await expect(args.onInput).toHaveBeenCalledTimes(1);
    await expect(args.onChange).toHaveBeenCalledTimes(1);
    await userEvent.click(inner(host));
    await expect(host.pressed).toBe(false);
    await expect(args.onChange).toHaveBeenCalledTimes(2);
    // delegatesFocus: focusing the host focuses the native button, as Tab does for a user.
    host.focus();
    await expect(host.shadowRoot!.activeElement).toBe(inner(host));
    await userEvent.keyboard('{Enter}');
    await expect(host.pressed, 'Enter').toBe(true);
    await userEvent.keyboard(' ');
    await expect(host.pressed, 'Space').toBe(false);
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    await expect(host.pressed).toBe(false);
    await expect(args.onChange).toHaveBeenCalledTimes(6);
  },
};

export const Variants: Story = {
  render: () => html`<div style=${stack}>${variants.map(v => html`<div style=${row}><sp-toggle variant=${v}>${iconNode(BOLD, 'start')}${v} off</sp-toggle><sp-toggle variant=${v} pressed>${iconNode(BOLD, 'start')}${v} on</sp-toggle></div>`)}</div>`,
  play: async ({ canvasElement }) => {
    const [off, on] = [...canvasElement.querySelectorAll<SpToggle>('sp-toggle')];
    await expect(inner(off).getAttribute('aria-pressed')).toBe('false');
    await expect(inner(on).getAttribute('aria-pressed')).toBe('true');
    await expect(getComputedStyle(inner(on)).backgroundColor).not.toBe(getComputedStyle(inner(off)).backgroundColor);
  },
};

export const Sizes: Story = {
  render: () => html`<div style=${stack}>${variants.map(v => html`<div style=${row}>${sizes.map(s => html`<sp-toggle variant=${v} size=${s}>${iconNode(BOLD, 'start')}${s}</sp-toggle>`)}${sizes.map(s => html`<sp-toggle variant=${v} size=${s} icon-only label=${'Bold ' + s}>${iconNode(BOLD, 'start')}</sp-toggle>`)}</div>`)}</div>`,
  play: async ({ canvasElement }) => {
    const h = (size: string) => parseFloat(getComputedStyle(inner(canvasElement.querySelector(`sp-toggle[size="${size}"]`)!)).height);
    await expect(h('sm')).toBeLessThan(h('md'));
    await expect(h('md')).toBeLessThan(h('lg'));
  },
};

export const WithIcon: Story = {
  render: () => html`<div style=${row}><sp-toggle>${iconNode(PIN, 'start')}Pin</sp-toggle><sp-toggle variant="outline" pressed>${iconNode(PIN, 'start')}Pinned label stays the same</sp-toggle><sp-toggle>Text only</sp-toggle></div>`,
};

export const IconOnly: Story = {
  render: () => html`<div style=${row}>${variants.map(v => html`<sp-toggle variant=${v} icon-only label="Bold">${iconNode(BOLD, 'start')}</sp-toggle><sp-toggle variant=${v} icon-only label="Italic" pressed>${iconNode(ITALIC, 'start')}</sp-toggle><sp-toggle variant=${v} icon-only label="Pin" disabled>${iconNode(PIN, 'start')}</sp-toggle>`)}</div>`,
  play: async ({ canvasElement }) => {
    const host = first(canvasElement);
    await expect(inner(host).getAttribute('aria-label')).toBe('Bold');
    const box = inner(host).getBoundingClientRect();
    await expect(Math.round(box.width)).toBe(Math.round(box.height));
    // The hit layer keeps the 44px minimum target around a smaller painted control.
    const hit = parseFloat(getComputedStyle(inner(host), '::before').height);
    await expect(hit).toBeGreaterThanOrEqual(44);
    await userEvent.click(inner(host));
    await expect(host.pressed).toBe(true);
    await expect(inner(host).getAttribute('aria-label')).toBe('Bold');
  },
};

export const States: Story = {
  render: () => html`<div style=${stack}>${variants.map(v => html`<div style=${row}><sp-toggle variant=${v}>Off</sp-toggle><sp-toggle variant=${v} pressed>On</sp-toggle><sp-toggle variant=${v} disabled>Disabled off</sp-toggle><sp-toggle variant=${v} disabled pressed>Disabled on</sp-toggle></div>`)}</div>`,
  play: async ({ canvasElement }) => {
    const disabled = canvasElement.querySelector<SpToggle>('sp-toggle[disabled]')!;
    await expect(inner(disabled).disabled).toBe(true);
    await userEvent.click(inner(disabled));
    await expect(disabled.pressed).toBe(false);
    const on = canvasElement.querySelector<SpToggle>('sp-toggle[disabled][pressed]')!;
    await expect(inner(on).getAttribute('aria-pressed')).toBe('true');
  },
};

export const Styles: Story = {
  render: () => html`<div style=${stack}>${['Atlas', 'Selene', 'Helios', 'Ares'].map(style => html`<div data-sp-mode-style=${style} style=${row}><span style="inline-size:72px">${style}</span>${variants.map(v => html`<sp-toggle variant=${v}>${iconNode(BOLD, 'start')}Off</sp-toggle><sp-toggle variant=${v} pressed>${iconNode(BOLD, 'start')}On</sp-toggle>`)}</div>`)}</div>`,
  play: async ({ canvasElement }) => {
    const radius = (name: string) => parseFloat(getComputedStyle(inner(canvasElement.querySelector(`[data-sp-mode-style="${name}"] sp-toggle`)!)).borderTopLeftRadius);
    await expect(radius('Ares')).toBe(0);
    await expect(radius('Atlas')).toBeGreaterThan(0);
  },
};

export const Density: Story = {
  render: () => html`<div style=${stack}>${['Relaxed', 'Compact'].map(d => html`<div data-sp-mode-density=${d} style=${row}><span style="inline-size:72px">${d}</span>${sizes.map(s => html`<sp-toggle size=${s} variant="outline" pressed>${iconNode(BOLD, 'start')}${s}</sp-toggle>`)}</div>`)}</div>`,
  play: async ({ canvasElement }) => {
    const h = (d: string) => parseFloat(getComputedStyle(inner(canvasElement.querySelector(`[data-sp-mode-density="${d}"] sp-toggle[size="md"]`)!)).height);
    await expect(h('Compact')).toBeLessThan(h('Relaxed'));
  },
};

export const Composition: Story = {
  render: () => html`<div role="group" aria-label="Text formatting" style=${row}><sp-toggle icon-only label="Bold" variant="outline">${iconNode(BOLD, 'start')}</sp-toggle><sp-toggle icon-only label="Italic" variant="outline">${iconNode(ITALIC, 'start')}</sp-toggle><sp-toggle variant="outline">${iconNode(PIN, 'start')}Pin</sp-toggle></div>`,
  play: async ({ canvasElement }) => {
    // Each toggle is its own tab stop, and the keyboard presses the focused one.
    const [bold, italic] = [...canvasElement.querySelectorAll<SpToggle>('sp-toggle')];
    bold.focus();
    await expect(bold.shadowRoot!.activeElement).toBe(inner(bold));
    await userEvent.keyboard(' ');
    await expect(bold.pressed, 'Space on bold').toBe(true);
    italic.focus();
    await expect(italic.shadowRoot!.activeElement).toBe(inner(italic));
    await userEvent.keyboard('{Enter}');
    await expect(italic.pressed, 'Enter on italic').toBe(true);
    await expect(bold.pressed).toBe(true);
  },
};

export const InForm: Story = {
  render: () => html`<form style=${stack} @submit=${(e: SubmitEvent) => { e.preventDefault(); const f = e.target as HTMLFormElement; f.querySelector('output')!.value = JSON.stringify(Object.fromEntries(new FormData(f))); }}>
    <div style=${row}><sp-toggle name="bold" value="yes">${iconNode(BOLD, 'start')}Bold</sp-toggle><sp-toggle name="italic" value="yes" pressed>${iconNode(ITALIC, 'start')}Italic</sp-toggle></div>
    <div style=${row}><sp-button type="submit">Save</sp-button><sp-button type="reset" variant="secondary">Reset</sp-button></div><output></output></form>`,
  play: async ({ canvasElement }) => {
    const [bold, italic] = [...canvasElement.querySelectorAll<SpToggle>('sp-toggle')];
    const submit = () => userEvent.click(canvasElement.querySelector('[type=submit]')!.shadowRoot!.querySelector('button')!);
    const out = canvasElement.querySelector('output')!;
    await submit();
    await expect(JSON.parse(out.value)).toEqual({ italic: 'yes' });
    await userEvent.click(inner(bold));
    await userEvent.click(inner(italic));
    await submit();
    await expect(JSON.parse(out.value)).toEqual({ bold: 'yes' });
    await userEvent.click(canvasElement.querySelector('[type=reset]')!.shadowRoot!.querySelector('button')!);
    await waitFor(() => expect([bold.pressed, italic.pressed]).toEqual([false, true]));
  },
};

export const Controlled: Story = {
  render: () => html`<div style=${stack} @click=${(e: Event) => { if ((e.target as Element).closest('[data-block]')) e.preventDefault(); }}><sp-toggle data-block>Blocked by an ancestor</sp-toggle><sp-toggle>Free</sp-toggle></div>`,
  play: async ({ canvasElement }) => {
    const [blocked, free] = [...canvasElement.querySelectorAll<SpToggle>('sp-toggle')];
    const onChange = fn();
    canvasElement.addEventListener('change', onChange);
    await userEvent.click(inner(blocked));
    await waitFor(() => expect(blocked.pressed).toBe(false));
    await expect(onChange).not.toHaveBeenCalled();
    await userEvent.click(inner(free));
    await expect(free.pressed).toBe(true);
    await expect(onChange).toHaveBeenCalledTimes(1);
    // A programmatic change is silent and updates the native button.
    blocked.pressed = true;
    await blocked.updateComplete;
    await expect(inner(blocked).getAttribute('aria-pressed')).toBe('true');
    await expect(onChange).toHaveBeenCalledTimes(1);
  },
};

export const ThemeContract: Story = {
  render: () => html`<section data-sp-mode-style="Helios" data-sp-mode-primary="Purple" data-sp-mode-color-scheme="Dark" data-sp-mode-contrast="High" data-sp-mode-density="Compact" dir="rtl" style="display:grid;gap:16px;padding:var(--sp-surface-content-padding);background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default);max-inline-size:100%;box-sizing:border-box">
    <p dir="ltr" style="margin:0">Helios, Compact, Dark, High contrast, RTL</p>
    <div style=${row}><sp-toggle pressed>${iconNode(BOLD, 'start')}Pressed</sp-toggle><sp-toggle variant="outline">${iconNode(BOLD, 'start')}Outline</sp-toggle><sp-toggle variant="outline" icon-only label="Italic" pressed>${iconNode(ITALIC, 'start')}</sp-toggle><sp-toggle disabled pressed>Disabled</sp-toggle></div>
    <div data-sp-mode-style="Ares" data-sp-mode-density="Relaxed" data-sp-mode-color-scheme="Light" data-sp-mode-contrast="Normal" dir="ltr" style="${row};background:var(--sp-color-surface-default);padding:var(--sp-surface-content-padding)"><sp-toggle size="lg" pressed>Nested Ares, Relaxed, LTR</sp-toggle></div>
  </section>`,
  play: async ({ canvasElement }) => {
    const host = first(canvasElement);
    await userEvent.click(inner(host));
    await expect(host.pressed).toBe(false);
  },
};

/** Toggles share the button press scale; the pressed surface eases in while the pointer is on the toggle. */
export const Motion: Story = {
  render: () => html`<div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center"><sp-toggle>Bold</sp-toggle><sp-toggle variant="outline" pressed>Italic</sp-toggle><sp-toggle disabled>Disabled</sp-toggle></div>`,
  play: async ({ canvasElement }) => {
    const toggle = canvasElement.querySelector<SpToggle>('sp-toggle')!;
    const button = toggle.shadowRoot!.querySelector('button')!;
    await expect(getComputedStyle(button).transitionProperty).toBe('scale');
    await userEvent.click(button);
    await waitFor(() => expect(toggle.pressed).toBe(true));
  },
};
