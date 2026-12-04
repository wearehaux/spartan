import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, type TemplateResult } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { iconNode } from '../../../.storybook/icons.js';
import './define.js';
import '../button/define.js';
import type { SpSegmentedControl, SegmentedControlSize, SegmentedControlItem } from './define.js';

type Args = {
  label: string;
  description: string;
  error: string;
  value: string;
  name: string;
  size: SegmentedControlSize;
  disabled: boolean;
  required: boolean;
  fullWidth: boolean;
  onInput: (event: Event) => void;
  onChange: (event: Event) => void;
};

const meta: Meta<Args> = {
  title: 'Components/Segmented Control',
  component: 'sp-segmented-control',
  args: { label: 'View', description: '', error: '', value: 'list', name: 'view', size: 'md', disabled: false, required: false, fullWidth: false, onInput: fn(), onChange: fn() },
  argTypes: {
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
    onInput: { table: { disable: true } },
    onChange: { table: { disable: true } },
  },
  render: a => html`<sp-segmented-control label=${a.label} description=${a.description} error=${a.error} value=${a.value} name=${a.name} size=${a.size} ?disabled=${a.disabled} ?required=${a.required} ?full-width=${a.fullWidth} @input=${a.onInput} @change=${a.onChange}>${views()}</sp-segmented-control>`,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A compact single-choice group with a sliding indicator behind the checked option. Radio group semantics: one Tab stop on the checked option, arrow keys move and check, skipping disabled options and wrapping. The slide is skipped for users who prefer reduced motion. Options come from the `items` property or from `sp-segmented-control-option` children, and icons go in `slot="icon-<value>"` children. Form associated: `name`, `required`, reset and restore work. Height, type and icon size follow the Button sizes and density; corners follow the Style; selection and focus stay independent of the Brand hue. Events: `input` and `change` (bubbling, composed) after a user change. Setting `value` fires none.',
      },
    },
  },
};
export default meta;
type Story = StoryObj<Args>;

const stack = 'display:grid;gap:var(--sp-form-group-gap);justify-items:start;max-inline-size:100%;min-inline-size:0';
const views = () => html`<sp-segmented-control-option value="list" label="List"></sp-segmented-control-option><sp-segmented-control-option value="grid" label="Grid"></sp-segmented-control-option><sp-segmented-control-option value="board" label="Board"></sp-segmented-control-option>`;
const themes = () => html`<sp-segmented-control-option value="light" label="Light"></sp-segmented-control-option><sp-segmented-control-option value="dark" label="Dark"></sp-segmented-control-option><sp-segmented-control-option value="system" label="System"></sp-segmented-control-option>`;

const hostOf = (root: Element, selector = 'sp-segmented-control') => root.querySelector<SpSegmentedControl>(selector)!;
const itemsOf = (host: SpSegmentedControl) => [...host.shadowRoot!.querySelectorAll<HTMLElement>('ui-segmented-control-item')];
const checked = (host: SpSegmentedControl) => itemsOf(host).find(item => item.getAttribute('aria-checked') === 'true');
const ready = (host: SpSegmentedControl) => waitFor(() => expect(itemsOf(host)[0]?.getAttribute('role')).toBe('radio'));
const indicatorOf = (host: SpSegmentedControl) => host.shadowRoot!.querySelector<HTMLElement>('ui-segmented-control-indicator')!;
/** The indicator sits exactly on the checked item, once ui-sdk has measured and any slide ended. */
const indicatorCovers = (host: SpSegmentedControl) =>
  waitFor(() => {
    const i = indicatorOf(host).getBoundingClientRect(), c = checked(host)!.getBoundingClientRect();
    for (const side of ['left', 'top', 'width', 'height'] as const) expect(Math.abs(i[side] - c[side])).toBeLessThan(1.5);
  });
const clickItem = (host: SpSegmentedControl, value: string) => userEvent.click(itemsOf(host).find(item => item.getAttribute('value') === value)!);
const focusedValue = (host: SpSegmentedControl) => (host.shadowRoot!.activeElement as HTMLElement | null)?.getAttribute('value');

export const Playground: Story = {
  play: async ({ canvasElement, args }) => {
    const host = hostOf(canvasElement);
    await ready(host);
    await expect(host.value).toBe('list');
    await expect(checked(host)!.getAttribute('value')).toBe('list');
    await indicatorCovers(host);
    await clickItem(host, 'grid');
    await expect(host.value).toBe('grid');
    await expect(checked(host)!.getAttribute('value')).toBe('grid');
    await expect(args.onInput).toHaveBeenCalledTimes(1);
    await expect(args.onChange).toHaveBeenCalledTimes(1);
    await indicatorCovers(host);
    await userEvent.keyboard('{ArrowRight}');
    await expect(host.value).toBe('board');
    await indicatorCovers(host);
    await expect(args.onChange).toHaveBeenCalledTimes(2);
  },
};

export const Sizes: Story = {
  render: () => html`<div style=${stack}>${(['sm', 'md', 'lg'] as const).map(size => html`<sp-segmented-control size=${size} aria-label=${'View ' + size} value="grid">${views()}</sp-segmented-control>`)}</div>`,
  play: async ({ canvasElement }) => {
    const [sm, md, lg] = [...canvasElement.querySelectorAll<SpSegmentedControl>('sp-segmented-control')];
    for (const host of [sm, md, lg]) await ready(host);
    const height = (host: SpSegmentedControl) => host.shadowRoot!.querySelector('.control')!.getBoundingClientRect().height;
    await expect(height(sm)).toBeLessThan(height(md));
    await expect(height(md)).toBeGreaterThanOrEqual(height(lg) - 0.5);
    const font = (host: SpSegmentedControl) => parseFloat(getComputedStyle(checked(host)!).fontSize);
    await expect(font(lg)).toBeGreaterThan(font(md));
    await expect(font(md)).toBeGreaterThan(font(sm) - 0.5);
  },
};

export const States: Story = {
  render: () => html`<div style=${stack}>
    <sp-segmented-control aria-label="Nothing checked">${views()}</sp-segmented-control>
    <sp-segmented-control aria-label="Checked" value="grid">${views()}</sp-segmented-control>
    <sp-segmented-control aria-label="One option disabled" value="list"><sp-segmented-control-option value="list" label="List"></sp-segmented-control-option><sp-segmented-control-option value="grid" label="Grid" disabled></sp-segmented-control-option><sp-segmented-control-option value="board" label="Board"></sp-segmented-control-option></sp-segmented-control>
    <sp-segmented-control aria-label="Disabled" value="grid" disabled>${views()}</sp-segmented-control>
    <sp-segmented-control label="Invalid" description="Pick how the list is shown" error="Choose a view to continue" value="">${views()}</sp-segmented-control>
  </div>`,
  play: async ({ canvasElement }) => {
    const [none, selected, partly, disabled, invalid] = [...canvasElement.querySelectorAll<SpSegmentedControl>('sp-segmented-control')];
    for (const host of [none, selected, partly, disabled, invalid]) await ready(host);
    await expect(checked(none)).toBeUndefined();
    await expect(indicatorOf(none).getBoundingClientRect().width).toBe(0);
    await expect(checked(selected)!.getAttribute('value')).toBe('grid');
    await expect(itemsOf(partly)[1].getAttribute('aria-disabled')).toBe('true');
    await expect(itemsOf(disabled).every(item => item.getAttribute('aria-disabled') === 'true')).toBe(true);
    await expect(invalid.shadowRoot!.querySelector('ui-segmented-control')!.getAttribute('aria-invalid')).toBe('true');
    await expect(invalid.shadowRoot!.querySelector<HTMLElement>('#error')!.hidden).toBe(false);
    // Clicking a disabled option or a disabled control changes nothing.
    await userEvent.click(itemsOf(partly)[1]);
    await expect(partly.value).toBe('list');
    await userEvent.click(itemsOf(disabled)[0]);
    await expect(disabled.value).toBe('grid');
  },
};

export const Keyboard: Story = {
  render: () => html`<div style=${stack}><button type="button" id="before">Before</button>
    <sp-segmented-control aria-label="Range" value="week"><sp-segmented-control-option value="day" label="Day"></sp-segmented-control-option><sp-segmented-control-option value="week" label="Week"></sp-segmented-control-option><sp-segmented-control-option value="month" label="Month" disabled></sp-segmented-control-option><sp-segmented-control-option value="year" label="Year"></sp-segmented-control-option></sp-segmented-control>
    <button type="button" id="after">After</button></div>`,
  play: async ({ canvasElement }) => {
    const host = hostOf(canvasElement);
    await ready(host);
    // One Tab stop, on the checked option. user-event cannot walk a shadow root, so assert the
    // roving tabindex that the browser's Tab order follows, and enter through focus().
    const stops = () => itemsOf(host).filter(item => item.getAttribute('tabindex') === '0').map(item => item.getAttribute('value'));
    await expect(stops()).toEqual(['week']);
    host.focus();
    await expect(focusedValue(host)).toBe('week');
    await userEvent.keyboard('{ArrowRight}');
    await expect(host.value).toBe('year'); // skips the disabled Month
    await expect(stops()).toEqual(['year']);
    await userEvent.keyboard('{ArrowRight}');
    await expect(host.value).toBe('day'); // wraps
    await userEvent.keyboard('{ArrowLeft}');
    await expect(host.value).toBe('year');
    await userEvent.keyboard('{ArrowUp}');
    await expect(host.value).toBe('week');
    await userEvent.keyboard(' ');
    await expect(host.value).toBe('week'); // Space on the checked option keeps it
    await userEvent.keyboard('{ArrowDown}');
    await expect(host.value).toBe('year');
    await expect(focusedValue(host)).toBe('year');
    await indicatorCovers(host);
    // The checked option keeps the only tab stop, and the page's own buttons are still outside it.
    await expect(stops()).toEqual(['year']);
    await expect(itemsOf(host)[2].hasAttribute('tabindex')).toBe(false); // the disabled Month is not focusable
  },
};

export const WithIcons: Story = {
  render: () => html`<div style=${stack}>
    <sp-segmented-control aria-label="Layout" value="list">
      <sp-segmented-control-option value="list" label="List"></sp-segmented-control-option><sp-segmented-control-option value="grid" label="Grid"></sp-segmented-control-option><sp-segmented-control-option value="board" label="Board"></sp-segmented-control-option>
      ${iconNode('IconBulletList', 'icon-list')}${iconNode('IconGrid', 'icon-grid')}${iconNode('IconKanbanView', 'icon-board')}
    </sp-segmented-control>
    <sp-segmented-control aria-label="Theme" value="light" size="sm">
      <sp-segmented-control-option value="light" label="Light" icon-only></sp-segmented-control-option><sp-segmented-control-option value="dark" label="Dark" icon-only></sp-segmented-control-option>
      ${iconNode('IconSun', 'icon-light')}${iconNode('IconMoon', 'icon-dark')}
    </sp-segmented-control>
  </div>`,
  play: async ({ canvasElement }) => {
    const [labeled, iconOnly] = [...canvasElement.querySelectorAll<SpSegmentedControl>('sp-segmented-control')];
    await ready(labeled);
    await ready(iconOnly);
    const slot = labeled.shadowRoot!.querySelector<HTMLSlotElement>('slot[name=icon-list]')!;
    await expect(slot.assignedElements().length).toBe(1);
    await expect(slot.assignedElements()[0].getBoundingClientRect().width).toBeGreaterThan(0);
    await expect(itemsOf(labeled)[0].textContent).toContain('List');
    // Icon only: the text is hidden and the name stays.
    await expect(itemsOf(iconOnly)[0].getAttribute('aria-label')).toBe('Light');
    await expect(iconOnly.shadowRoot!.querySelector<HTMLElement>('.text')!.hidden).toBe(true);
    await userEvent.click(itemsOf(iconOnly)[1]);
    await expect(iconOnly.value).toBe('dark');
    await userEvent.keyboard('{ArrowLeft}');
    await expect(iconOnly.value).toBe('light');
  },
};

export const FullWidth: Story = {
  render: () => html`<div style="inline-size:28rem;max-inline-size:100%"><sp-segmented-control full-width label="Billing" value="monthly"><sp-segmented-control-option value="monthly" label="Monthly"></sp-segmented-control-option><sp-segmented-control-option value="yearly" label="Yearly"></sp-segmented-control-option></sp-segmented-control></div>`,
  play: async ({ canvasElement }) => {
    const host = hostOf(canvasElement);
    await ready(host);
    const track = host.shadowRoot!.querySelector('.control')!.getBoundingClientRect();
    await expect(Math.abs(track.width - host.parentElement!.getBoundingClientRect().width)).toBeLessThan(1.5);
    const [a, b] = itemsOf(host).map(item => item.getBoundingClientRect().width);
    await expect(Math.abs(a - b)).toBeLessThan(1.5);
    await indicatorCovers(host);
  },
};

export const ItemsProperty: Story = {
  render: () => {
    const items: SegmentedControlItem[] = [{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark', disabled: true }, { value: 'system', label: 'System' }];
    return html`<sp-segmented-control label="Theme" .items=${items} value="system"></sp-segmented-control>`;
  },
  play: async ({ canvasElement }) => {
    const host = hostOf(canvasElement);
    await ready(host);
    await expect(itemsOf(host).map(item => item.getAttribute('value'))).toEqual(['light', 'dark', 'system']);
    await expect(host.value).toBe('system');
    await userEvent.keyboard('{ArrowRight}');
    await expect(host.value).toBe('system'); // not focused yet, nothing happens
    host.focus();
    await expect(focusedValue(host)).toBe('system');
    await userEvent.keyboard('{ArrowLeft}');
    await expect(host.value).toBe('light'); // skips disabled Dark
    host.items = [...host.items, { value: 'auto', label: 'Auto' }];
    await waitFor(() => expect(itemsOf(host).length).toBe(4));
  },
};

export const Labelled: Story = {
  render: () => html`<div style=${stack}>
    <sp-segmented-control label="Visible label" description="Helper text" value="list">${views()}</sp-segmented-control>
    <sp-segmented-control value="list"><span slot="label">Slotted <b>label</b></span><span slot="description">Slotted helper</span>${views()}</sp-segmented-control>
    <label for="ext">External label</label><sp-segmented-control id="ext" value="list">${views()}</sp-segmented-control>
    <sp-segmented-control aria-label="Aria label only" value="list">${views()}</sp-segmented-control>
  </div>`,
  play: async ({ canvasElement }) => {
    const hosts = [...canvasElement.querySelectorAll<SpSegmentedControl>('sp-segmented-control')];
    for (const host of hosts) await ready(host);
    const names = hosts.map(host => host.shadowRoot!.querySelector('ui-segmented-control')!.getAttribute('aria-label'));
    await expect(names).toEqual(['Visible label', 'Slotted label', 'External label', 'Aria label only']);
    await expect(hosts[0].shadowRoot!.querySelector('ui-segmented-control')!.getAttribute('role')).toBe('radiogroup');
  },
};

export const Events: Story = {
  args: { value: 'list' },
  play: async ({ canvasElement, args }) => {
    const host = hostOf(canvasElement);
    await ready(host);
    // Script writes are silent, like a native input.
    host.value = 'board';
    await waitFor(() => expect(checked(host)!.getAttribute('value')).toBe('board'));
    await indicatorCovers(host);
    await expect(args.onChange).not.toHaveBeenCalled();
    await expect(args.onInput).not.toHaveBeenCalled();
    // Pressing the already checked option is not a change.
    await clickItem(host, 'board');
    await expect(args.onChange).not.toHaveBeenCalled();
    await clickItem(host, 'list');
    await expect(args.onInput).toHaveBeenCalledTimes(1);
    await expect(args.onChange).toHaveBeenCalledTimes(1);
    await expect(host.value).toBe('list');
    // An unknown value checks nothing.
    host.value = 'missing';
    await waitFor(() => expect(checked(host)).toBeUndefined());
  },
};

export const InForm: Story = {
  render: () => html`<form style=${stack} @submit=${(event: SubmitEvent) => {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    form.querySelector('output')!.value = new URLSearchParams(new FormData(form) as unknown as Record<string, string>).toString();
  }}>
    <sp-segmented-control label="Theme" name="theme" required>${themes()}</sp-segmented-control>
    <sp-segmented-control label="Density" name="density" value="comfortable"><sp-segmented-control-option value="compact" label="Compact"></sp-segmented-control-option><sp-segmented-control-option value="comfortable" label="Comfortable"></sp-segmented-control-option></sp-segmented-control>
    <div style="display:flex;gap:var(--sp-form-group-gap)"><sp-button type="submit">Save</sp-button><sp-button type="reset" variant="secondary">Reset</sp-button></div>
    <output></output>
  </form>`,
  play: async ({ canvasElement }) => {
    const [theme, density] = [...canvasElement.querySelectorAll<SpSegmentedControl>('sp-segmented-control')];
    await ready(theme);
    await ready(density);
    const form = canvasElement.querySelector('form')!;
    const submit = () => userEvent.click(canvasElement.querySelector('[type=submit]')!.shadowRoot!.querySelector('button')!);
    // Required: nothing is checked, so the form is invalid and does not submit.
    await expect(theme.validity.valueMissing).toBe(true);
    await expect(form.checkValidity()).toBe(false);
    await submit();
    await expect(canvasElement.querySelector('output')!.value).toBe('');
    await clickItem(theme, 'dark');
    await expect(form.checkValidity()).toBe(true);
    await expect(new FormData(form).get('theme')).toBe('dark');
    await expect(new FormData(form).get('density')).toBe('comfortable');
    await submit();
    await waitFor(() => expect(canvasElement.querySelector('output')!.value).toBe('theme=dark&density=comfortable'));
    await clickItem(density, 'compact');
    await expect(new FormData(form).get('density')).toBe('compact');
    await userEvent.click(canvasElement.querySelector('[type=reset]')!.shadowRoot!.querySelector('button')!);
    await expect(theme.value).toBe('');
    await expect(density.value).toBe('comfortable');
    await waitFor(() => expect(checked(density)!.getAttribute('value')).toBe('comfortable'));
    await expect(new FormData(form).get('theme')).toBeNull();
    // A disabled control submits nothing.
    density.disabled = true;
    await density.updateComplete;
    await expect(new FormData(form).get('density')).toBeNull();
  },
};

export const Rtl: Story = {
  render: () => html`<div dir="rtl" style=${stack}><sp-segmented-control label="العرض" value="list" full-width style="inline-size:24rem;max-inline-size:100%"><sp-segmented-control-option value="list" label="قائمة"></sp-segmented-control-option><sp-segmented-control-option value="grid" label="شبكة"></sp-segmented-control-option><sp-segmented-control-option value="board" label="لوحة"></sp-segmented-control-option></sp-segmented-control></div>`,
  play: async ({ canvasElement }) => {
    const host = hostOf(canvasElement);
    await ready(host);
    const rect = (el: Element) => el.getBoundingClientRect();
    const [first, , third] = itemsOf(host);
    // The first option sits at the right edge, and the indicator follows the checked one.
    await expect(rect(first).left).toBeGreaterThan(rect(third).left);
    await indicatorCovers(host);
    await userEvent.click(third);
    await expect(host.value).toBe('board');
    await indicatorCovers(host);
    // The left arrow moves toward the visual left, which is later in RTL order.
    host.focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(host.value).toBe('grid'));
    await indicatorCovers(host);
  },
};

export const ReducedMotion: Story = {
  render: () => html`<sp-segmented-control aria-label="View" value="list">${views()}</sp-segmented-control>`,
  play: async ({ canvasElement }) => {
    const host = hostOf(canvasElement);
    await ready(host);
    const rules = [...(host.shadowRoot!.adoptedStyleSheets.length ? host.shadowRoot!.adoptedStyleSheets : [...host.shadowRoot!.styleSheets] as CSSStyleSheet[])].flatMap(sheet => [...sheet.cssRules]);
    const reduce = rules.find(rule => rule instanceof CSSMediaRule && rule.conditionText.includes('prefers-reduced-motion')) as CSSMediaRule | undefined;
    await expect(reduce).toBeDefined();
    await expect([...reduce!.cssRules].some(rule => rule.cssText.includes('transition: none'))).toBe(true);
    // The first placement never slides in, and normal motion animates the indicator. A keyboard-focused
    // item suppresses the slide; the simulated click here focuses the item without real pointer input,
    // which the browser reports as keyboard focus, so drop that focus before reading the slide.
    // e2e/segmented-control.e2e.ts proves a real mouse click slides and an arrow key does not.
    await expect(getComputedStyle(indicatorOf(host)).transitionDuration).toBe('0s');
    await clickItem(host, 'board');
    (host.shadowRoot!.activeElement as HTMLElement | null)?.blur();
    await expect(getComputedStyle(indicatorOf(host)).transitionDuration).not.toBe('0s');
  },
};

export const Styles: Story = {
  render: () => html`<div style=${stack}>${['Atlas', 'Selene', 'Helios', 'Ares'].map(style => html`<section data-sp-mode-style=${style}><sp-segmented-control label=${style} value="grid">${views()}</sp-segmented-control></section>`)}</div>`,
  play: async ({ canvasElement }) => {
    const hosts = [...canvasElement.querySelectorAll<SpSegmentedControl>('sp-segmented-control')];
    for (const host of hosts) await ready(host);
    const radius = (host: SpSegmentedControl) => parseFloat(getComputedStyle(host.shadowRoot!.querySelector('.control')!).borderTopLeftRadius);
    const [atlas, , helios, ares] = hosts.map(radius);
    await expect(ares).toBe(0);
    await expect(helios).toBeGreaterThan(atlas);
  },
};

export const Density: Story = {
  render: () => html`<div style=${stack}>${['Relaxed', 'Compact'].map(density => html`<section data-sp-mode-density=${density}><sp-segmented-control label=${density} value="grid">${views()}</sp-segmented-control></section>`)}</div>`,
  play: async ({ canvasElement }) => {
    const [relaxed, compact] = [...canvasElement.querySelectorAll<SpSegmentedControl>('sp-segmented-control')];
    await ready(relaxed);
    await ready(compact);
    const height = (host: SpSegmentedControl) => host.shadowRoot!.querySelector('.control')!.getBoundingClientRect().height;
    await expect(height(compact)).toBeLessThan(height(relaxed));
  },
};

export const ThemeContract: Story = {
  render: () => html`<section data-sp-mode-style="Helios" data-sp-mode-primary="Purple" data-sp-mode-color-scheme="Dark" data-sp-mode-contrast="High" data-sp-mode-density="Compact" dir="rtl" style="display:grid;gap:var(--sp-form-group-gap);justify-items:start;padding:var(--sp-surface-content-padding);background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default);max-inline-size:100%;box-sizing:border-box"><p dir="ltr" style="margin:0">Helios · Compact · Dark · High contrast · RTL</p><sp-segmented-control label="Selection stays System despite Purple Brand" value="grid">${views()}</sp-segmented-control><sp-segmented-control aria-label="Disabled" disabled value="grid">${views()}</sp-segmented-control><div dir="ltr" data-sp-mode-style="Ares" data-sp-mode-density="Relaxed" data-sp-mode-color-scheme="Light"><sp-segmented-control label="Nested Ares, Relaxed, Light, LTR" value="board">${views()}</sp-segmented-control></div></section>`,
  play: async ({ canvasElement }) => {
    for (const host of canvasElement.querySelectorAll<SpSegmentedControl>('sp-segmented-control')) {
      await ready(host);
      await indicatorCovers(host);
    }
  },
};

export const Composition: Story = {
  render: (): TemplateResult => html`<div style=${stack}><div style="display:flex;gap:var(--sp-form-group-gap);align-items:center"><sp-segmented-control aria-label="Range" size="sm" value="week"><sp-segmented-control-option value="day" label="Day"></sp-segmented-control-option><sp-segmented-control-option value="week" label="Week"></sp-segmented-control-option><sp-segmented-control-option value="month" label="Month"></sp-segmented-control-option></sp-segmented-control><sp-button size="sm" variant="secondary">Export</sp-button></div></div>`,
};
