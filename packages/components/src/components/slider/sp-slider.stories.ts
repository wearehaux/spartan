import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import './define.js';
import '../button/define.js';
import type { SpSlider, SliderMark, SliderOrientation, SliderSize } from './sp-slider.js';

type Args = { label: string; description: string; error: string; value: number; min: number; max: number; step: number; name: string; size: SliderSize; orientation: SliderOrientation; showValue: boolean; disabled: boolean; readonly: boolean; onInput: (event: Event) => void; onChange: (event: Event) => void };
const meta: Meta<Args> = {
  title: 'Components/Slider', component: 'sp-slider',
  args: { label: 'Voice speed', description: 'How fast replies are read aloud', error: '', value: 40, min: 0, max: 100, step: 1, name: 'speed', size: 'base', orientation: 'horizontal', showValue: true, disabled: false, readonly: false, onInput: fn(), onChange: fn() },
  argTypes: { size: { options: ['sm', 'base', 'lg'], control: 'select' }, orientation: { options: ['horizontal', 'vertical'], control: 'inline-radio' }, onInput: { table: { disable: true } }, onChange: { table: { disable: true } } },
  render: a => html`<sp-slider label=${a.label} description=${a.description} error=${a.error} value=${a.value} min=${a.min} max=${a.max} step=${a.step} name=${a.name} size=${a.size} orientation=${a.orientation} ?show-value=${a.showValue} ?disabled=${a.disabled} ?readonly=${a.readonly} @input=${a.onInput} @change=${a.onChange}></sp-slider>`,
  parameters: { layout: 'padded', docs: { description: { component: 'Single or range slider built on the ui-sdk slider, rendered entirely in one shadow root. Form associated: a single thumb submits its number, a range submits "start/end". Like a native range input, `input` fires on every step of a drag or key press and `change` once when the interaction ends; both bubble. Setting `value` in script fires neither. Slots: label, description, error, start, end. Parts: root, header, label, value, body, control, track, range, thumb, mark, mark-label, description, error.' } } },
};
export default meta;
type Story = StoryObj<Args>;
const stack = 'display:grid;gap:var(--sp-form-group-gap);max-inline-size:28rem;min-inline-size:0';

/** Waits until ui-sdk has upgraded the parts and each thumb owns its hidden range input. */
const ready = async (host: SpSlider, thumbs = 1) => {
  await customElements.whenDefined('ui-slider'); await host.updateComplete;
  await waitFor(() => expect(host.shadowRoot!.querySelectorAll('ui-slider-thumb input').length).toBe(thumbs));
  return [...host.shadowRoot!.querySelectorAll<HTMLInputElement>('ui-slider-thumb input')];
};
const rect = (host: SpSlider) => host.shadowRoot!.querySelector('ui-slider-track')!.getBoundingClientRect();
const frame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
/** Drag the first thumb with pointer events: press on it, move across the track one frame at a time, release. */
const drag = async (host: SpSlider, from: number, ...stops: number[]) => {
  const track = rect(host), thumb = host.shadowRoot!.querySelector<HTMLElement>('ui-slider-thumb')!, user = userEvent.setup();
  const x = (f: number) => (getComputedStyle(host).direction === 'rtl' ? track.right - track.width * f : track.left + track.width * f), y = track.top + track.height / 2;
  await user.pointer({ keys: '[MouseLeft>]', target: thumb, coords: { clientX: x(from), clientY: y } });
  for (const stop of stops) { await user.pointer({ target: thumb, coords: { clientX: x(stop), clientY: y } }); await frame(); }
  await user.pointer({ keys: '[/MouseLeft]' });
};

export const Playground: Story = {
  play: async ({ canvasElement, args }) => {
    const host = canvasElement.querySelector<SpSlider>('sp-slider')!; const [input] = await ready(host);
    await expect(input).toHaveAccessibleName('Voice speed');
    await expect(input.getAttribute('aria-valuenow') ?? input.value).toBe('40');
    host.focus(); await expect(host.shadowRoot!.activeElement).toBe(input);
    await userEvent.keyboard('{ArrowRight}'); await expect(host.value).toBe(41);
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}'); await expect(host.value).toBe(39);
    await userEvent.keyboard('{PageUp}'); await expect(host.value).toBe(49);
    await userEvent.keyboard('{End}'); await expect(host.value).toBe(100);
    await userEvent.keyboard('{Home}'); await expect(host.value).toBe(0);
    // One input and one change per key press, never doubled by the hidden native input.
    await expect(args.onInput).toHaveBeenCalledTimes(6); await expect(args.onChange).toHaveBeenCalledTimes(6);
    await expect(input.getAttribute('aria-valuetext')).toBe('0');
    await expect(host.shadowRoot!.querySelector('ui-slider-value')!.textContent).toBe('0');
  },
};
export const Pointer: Story = {
  args: { value: 20 },
  play: async ({ canvasElement, args }) => {
    const host = canvasElement.querySelector<SpSlider>('sp-slider')!; const [input] = await ready(host);
    await drag(host, 0.2, 0.4, 0.6, 0.75);
    await expect(host.value).toBe(75);
    await expect(args.onInput).toHaveBeenCalledTimes(3); await expect(args.onChange).toHaveBeenCalledTimes(1);
    await expect(host.shadowRoot!.activeElement).toBe(input);
    // A press on the rail moves the thumb there and commits.
    const track = rect(host);
    await userEvent.pointer({ keys: '[MouseLeft]', target: host.shadowRoot!.querySelector('ui-slider-track')!, coords: { clientX: track.left + track.width * 0.1, clientY: track.top + track.height / 2 } });
    await expect(host.value).toBe(10); await expect(args.onChange).toHaveBeenCalledTimes(2);
    // A drag past the end stops at the bound.
    await drag(host, 0.1, 0.6, 1.4);
    await expect(host.value).toBe(100);
  },
};
export const Sizes: Story = {
  render: () => html`<div style=${stack}>${(['sm', 'base', 'lg'] as const).map(size => html`<sp-slider size=${size} label=${'Size ' + size} value="40" show-value></sp-slider>`)}</div>`,
  play: async ({ canvasElement }) => {
    const hosts = [...canvasElement.querySelectorAll<SpSlider>('sp-slider')]; for (const host of hosts) await ready(host);
    const thumbs = hosts.map(host => host.shadowRoot!.querySelector('ui-slider-thumb')!.getBoundingClientRect().width);
    await expect(thumbs[0]).toBeLessThan(thumbs[1]); await expect(thumbs[1]).toBeLessThan(thumbs[2]);
    for (const host of hosts) {
      const control = host.shadowRoot!.querySelector('ui-slider-control')!.getBoundingClientRect(), track = rect(host), thumb = host.shadowRoot!.querySelector('ui-slider-thumb')!.getBoundingClientRect();
      // The press target is at least 44px and the thumb is centered on the rail.
      await expect(control.height).toBeGreaterThanOrEqual(44);
      await expect(Math.abs(thumb.top + thumb.height / 2 - (track.top + track.height / 2))).toBeLessThan(1);
    }
  },
};
export const Vertical: Story = {
  render: () => html`<div style="display:flex;gap:var(--sp-form-group-gap)">${(['sm', 'base', 'lg'] as const).map(size => html`<sp-slider orientation="vertical" size=${size} label=${size} value="30" show-value></sp-slider>`)}<sp-slider orientation="vertical" range label="Range" value="20/70" marks show-value></sp-slider><sp-slider orientation="vertical" label="Labelled" value="50" show-value .marks=${[{ value: 0, label: 'Low' }, { value: 50, label: 'Mid' }, { value: 100, label: 'High' }]}></sp-slider></div>`,
  play: async ({ canvasElement }) => {
    const [host] = canvasElement.querySelectorAll<SpSlider>('sp-slider'); const [input] = await ready(host);
    await expect(input.getAttribute('aria-orientation')).toBe('vertical');
    const thumb = host.shadowRoot!.querySelector('ui-slider-thumb')!.getBoundingClientRect(), track = rect(host);
    // The bottom is the minimum: a value of 30 sits in the lower part of the rail.
    await expect(thumb.top + thumb.height / 2).toBeGreaterThan(track.top + track.height / 2);
    host.focus(); await userEvent.keyboard('{ArrowUp}{ArrowUp}'); await expect(host.value).toBe(32);
    await userEvent.keyboard('{ArrowDown}'); await expect(host.value).toBe(31);
    // Dragging up increases the value.
    const t = host.shadowRoot!.querySelector<HTMLElement>('ui-slider-thumb')!, r = rect(host), x = r.left + r.width / 2;
    const user = userEvent.setup(); await user.pointer({ keys: '[MouseLeft>]', target: t, coords: { clientX: x, clientY: r.bottom - r.height * 0.31 } }); await user.pointer({ target: t, coords: { clientX: x, clientY: r.bottom - r.height * 0.8 } }); await frame(); await user.pointer({ keys: '[/MouseLeft]' });
    await expect(host.value).toBe(80);
    // Labelled marks sit beside the rail, level with their value.
    const labelled = canvasElement.querySelectorAll<SpSlider>('sp-slider')[4]!; await ready(labelled);
    const rail = rect(labelled), mid = labelled.shadowRoot!.querySelectorAll<HTMLElement>('.mark-label')[1]!.getBoundingClientRect();
    await expect(Math.abs(mid.top + mid.height / 2 - (rail.top + rail.height / 2))).toBeLessThan(2); await expect(mid.left).toBeGreaterThan(rail.right);
  },
};
export const Range: Story = {
  args: { label: 'Price', description: 'Show results between these prices' },
  render: a => html`<sp-slider range label=${a.label} description=${a.description} name="price" value="20/80" min="0" max="100" step="5" show-value start-label="Minimum price" end-label="Maximum price" @input=${a.onInput} @change=${a.onChange}></sp-slider>`,
  play: async ({ canvasElement, args }) => {
    const host = canvasElement.querySelector<SpSlider>('sp-slider')!; const [first, second] = await ready(host, 2);
    await expect(host.value).toEqual([20, 80]); await expect(host.valueAsString).toBe('20/80');
    await expect(first).toHaveAccessibleName('Minimum price'); await expect(second).toHaveAccessibleName('Maximum price');
    await expect(host.shadowRoot!.querySelector('ui-slider')!.getAttribute('aria-label')).toBe('Price');
    await expect(host.shadowRoot!.querySelector('ui-slider-value')!.textContent).toContain('20');
    host.focus(); await userEvent.keyboard('{ArrowRight}'); await expect(host.value).toEqual([25, 80]);
    second.focus(); await expect(host.shadowRoot!.activeElement).toBe(second);
    await userEvent.keyboard('{End}'); await expect(host.value).toEqual([25, 100]);
    // The thumbs never pass each other.
    await userEvent.keyboard('{Home}'); await expect(host.value).toEqual([25, 25]);
    await expect(args.onChange).toHaveBeenCalledTimes(3);
    // A number given to a range is read as the start; script can set both ends and neither fires events.
    host.value = [10, 60]; await host.updateComplete; await expect(host.value).toEqual([10, 60]); await expect(args.onInput).toHaveBeenCalledTimes(3);
    await expect(first.value).toBe('10'); await expect(second.value).toBe('60');
  },
};
export const Marks: Story = {
  render: () => {
    const labelled: SliderMark[] = [{ value: 0, label: 'Slow' }, 25, { value: 50, label: 'Normal' }, 75, { value: 100, label: 'Fast' }];
    return html`<div style=${stack}><sp-slider label="Every step" value="3" min="0" max="10" marks></sp-slider><sp-slider label="Labelled marks" value="50" step="25" .marks=${labelled}></sp-slider><sp-slider label="Marks on a range" range value="25/75" step="25" marks></sp-slider><sp-slider label="Large step" value="100" min="25" max="400" large-step="25"></sp-slider></div>`;
  },
  play: async ({ canvasElement }) => {
    const [steps, labelled] = canvasElement.querySelectorAll<SpSlider>('sp-slider'); await ready(steps); await ready(labelled);
    await expect(steps.shadowRoot!.querySelectorAll('.tick').length).toBe(11);
    await expect(steps.shadowRoot!.querySelectorAll('.tick[data-active]').length).toBe(4);
    await expect([...labelled.shadowRoot!.querySelectorAll('.mark-label')].map(el => el.textContent?.trim())).toEqual(['Slow', 'Normal', 'Fast']);
    const track = rect(labelled), middle = labelled.shadowRoot!.querySelectorAll<HTMLElement>('.mark-label')[1]!.getBoundingClientRect();
    await expect(Math.abs(middle.left + middle.width / 2 - (track.left + track.width / 2))).toBeLessThan(2);
  },
};
export const Format: Story = {
  render: () => html`<div style=${stack}><sp-slider label="Budget" locale="en-US" value="40" show-value .format=${{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }}></sp-slider><sp-slider label="Opacity" locale="en-US" value="0.6" min="0" max="1" step="0.01" show-value .format=${{ style: 'percent' }}></sp-slider><sp-slider label="Duration" value="90" max="600" step="15" show-value .format=${(s: number) => `${Math.floor(s / 60)} min ${s % 60} s`}></sp-slider></div>`,
  play: async ({ canvasElement }) => {
    const [budget, opacity, duration] = canvasElement.querySelectorAll<SpSlider>('sp-slider'); const [input] = await ready(budget); await ready(opacity); await ready(duration);
    await waitFor(() => expect(budget.shadowRoot!.querySelector('ui-slider-value')!.textContent).toBe('$40'));
    await expect(input.getAttribute('aria-valuetext')).toBe('$40');
    await waitFor(() => expect(opacity.shadowRoot!.querySelector('ui-slider-value')!.textContent).toBe('60%'));
    await waitFor(() => expect(duration.shadowRoot!.querySelector('ui-slider-value')!.textContent).toBe('1 min 30 s'));
    await expect(opacity.value).toBe(0.6);
  },
};
export const States: Story = {
  render: () => html`<div style=${stack}><sp-slider label="Default" value="40" show-value></sp-slider><sp-slider label="Disabled" value="40" show-value disabled></sp-slider><sp-slider label="Read only" value="40" show-value readonly description="Set by your plan"></sp-slider><sp-slider label="Invalid" value="90" show-value error="Choose a speed below 80"></sp-slider><sp-slider label="Disabled range" range value="20/70" show-value disabled></sp-slider></div>`,
  play: async ({ canvasElement }) => {
    const [normal, disabled, readonly, invalid] = canvasElement.querySelectorAll<SpSlider>('sp-slider');
    const [d] = await ready(disabled); const [r] = await ready(readonly); await ready(invalid); await ready(normal);
    await expect(d).toBeDisabled(); d.focus({ preventScroll: true }); await expect(disabled.shadowRoot!.activeElement).toBeNull();
    await userEvent.click(disabled.shadowRoot!.querySelector('ui-slider-track')!); await expect(disabled.value).toBe(40);
    // Read only stays focusable and submitted, but leaves the value alone.
    readonly.focus(); await expect(readonly.shadowRoot!.activeElement).toBe(r);
    await userEvent.keyboard('{ArrowRight}{End}'); await expect(readonly.value).toBe(40);
    await expect(invalid.validity.customError).toBe(true); await expect(invalid.validationMessage).toBe('Choose a speed below 80');
    await expect(normal.validity.valid).toBe(true);
  },
};
export const Composition: Story = {
  render: () => html`<div style=${stack}>
    <sp-slider value="35"><span slot="label">Output <em>volume</em></span><span slot="description">Applies to every voice</span><span slot="start" aria-hidden="true">–</span><span slot="end" aria-hidden="true">+</span></sp-slider>
    <sp-slider aria-label="Zoom" value="50"></sp-slider>
    <label for="outer">External label</label><sp-slider id="outer" value="10"></sp-slider>
  </div>`,
  play: async ({ canvasElement }) => {
    const [rich, aria, outer] = canvasElement.querySelectorAll<SpSlider>('sp-slider');
    const [a] = await ready(rich); const [b] = await ready(aria); const [c] = await ready(outer);
    await expect(a).toHaveAccessibleName('Output volume'); await expect(b).toHaveAccessibleName('Zoom'); await expect(c).toHaveAccessibleName('External label');
    await expect(a).toHaveAccessibleDescription('Applies to every voice');
    // Clicking an external label focuses the first thumb.
    canvasElement.querySelector('label')!.click(); await waitFor(() => expect(outer.shadowRoot!.activeElement).toBe(c));
  },
};
export const InForm: Story = {
  render: () => html`<form style=${stack} @submit=${(e: SubmitEvent) => { e.preventDefault(); const f = e.target as HTMLFormElement; const d = new FormData(f); f.querySelector('output')!.value = `${d.get('speed')}|${d.get('price')}|${d.get('locked') ?? ''}`; }}>
    <sp-slider label="Speed" name="speed" value="30" show-value></sp-slider>
    <sp-slider label="Price" name="price" range value="200/800" max="1000" step="10" show-value></sp-slider>
    <fieldset disabled style="border:0;padding:0"><sp-slider label="Locked" name="locked" value="5"></sp-slider></fieldset>
    <div style="display:flex;gap:var(--sp-form-group-gap)"><sp-button type="submit">Save</sp-button><sp-button type="reset" variant="secondary">Reset</sp-button></div><output></output></form>`,
  play: async ({ canvasElement }) => {
    const [speed, price, locked] = canvasElement.querySelectorAll<SpSlider>('sp-slider'); const [input] = await ready(speed); await ready(price, 2); await ready(locked);
    const submit = () => userEvent.click(canvasElement.querySelector('[type=submit]')!.shadowRoot!.querySelector('button')!);
    await submit(); await expect(canvasElement.querySelector('output')!.value).toBe('30|200/800|');
    speed.focus(); await userEvent.keyboard('{ArrowRight}{ArrowRight}'); price.focus(); await userEvent.keyboard('{ArrowLeft}');
    await submit(); await expect(canvasElement.querySelector('output')!.value).toBe('32|190/800|');
    await expect(input.form).toBeNull();
    await userEvent.click(canvasElement.querySelector('[type=reset]')!.shadowRoot!.querySelector('button')!);
    await waitFor(() => expect(speed.value).toBe(30)); await expect(price.value).toEqual([200, 800]);
    await expect(locked.form).toBe(canvasElement.querySelector('form'));
    await expect(speed.shadowRoot!.querySelector('ui-slider-value')!.textContent).toBe('30');
  },
};
export const Styles: Story = { render: () => html`<div style=${stack}>${['Atlas', 'Selene', 'Helios', 'Ares'].map(style => html`<section data-sp-mode-style=${style}><sp-slider label=${style} value="60" show-value marks step="20"></sp-slider></section>`)}</div>` };
export const Density: Story = { render: () => html`<div style=${stack}>${['Relaxed', 'Compact'].map(density => html`<section data-sp-mode-density=${density}><sp-slider label=${density + ' typography and gaps'} description="Track and thumb stay fixed; the press target stays at 44px" value="40" show-value></sp-slider></section>`)}</div>` };
export const RightToLeft: Story = {
  render: () => html`<div dir="rtl" style=${stack}><sp-slider label="Right to left" value="25" show-value marks step="25"></sp-slider><sp-slider label="Right to left range" range value="25/75" step="25" marks></sp-slider></div>`,
  play: async ({ canvasElement }) => {
    const [host] = canvasElement.querySelectorAll<SpSlider>('sp-slider'); const [input] = await ready(host);
    const track = rect(host), thumb = host.shadowRoot!.querySelector('ui-slider-thumb')!.getBoundingClientRect();
    // The minimum is on the right: a quarter value sits a quarter of the way from the right edge.
    await expect(Math.abs(thumb.left + thumb.width / 2 - (track.right - track.width * 0.25))).toBeLessThan(2);
    // In right to left ArrowRight moves down and ArrowLeft moves up.
    host.focus(); await userEvent.keyboard('{ArrowRight}'); await expect(host.value).toBe(0); await userEvent.keyboard('{ArrowLeft}{ArrowLeft}'); await expect(host.value).toBe(50);
    await expect(input.getAttribute('aria-valuetext')).toBe('50'); await userEvent.keyboard('{ArrowRight}');
    const tick = host.shadowRoot!.querySelectorAll<HTMLElement>('.tick')[1]!.getBoundingClientRect();
    await expect(Math.abs(tick.left + tick.width / 2 - (track.right - track.width * 0.25))).toBeLessThan(2);
    await drag(host, 0.25, 0.5, 0.9); await expect(host.value).toBe(100);
  },
};
export const ThemeContract: Story = { render: () => html`<section data-sp-mode-style="Helios" data-sp-mode-primary="Purple" data-sp-mode-color-scheme="Dark" data-sp-mode-contrast="High" data-sp-mode-density="Compact" dir="rtl" style="display:grid;gap:var(--sp-form-group-gap);padding:var(--sp-surface-content-padding);background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default);max-inline-size:100%;box-sizing:border-box"><p dir="ltr" style="margin:0">Helios · Compact · Dark · High contrast · RTL</p><sp-slider label="Selection uses System despite Purple Brand" value="60" show-value marks step="20"></sp-slider><sp-slider label="Range" range value="20/60" show-value description="Danger boundary and independent System focus"></sp-slider><div data-sp-mode-style="Ares" data-sp-mode-density="Relaxed" dir="ltr"><sp-slider label="Nested Ares, Relaxed, LTR" value="30" show-value></sp-slider></div></section>` };

/** Hover the thumb with a mouse to grow it, and grab it to press it. The thumb position and the range fill never animate. */
export const Motion: Story = {
  render: () => html`<div style=${stack}><sp-slider label="Volume" value="40" show-value></sp-slider><sp-slider label="Disabled" value="60" disabled></sp-slider></div>`,
  play: async ({ canvasElement }) => {
    const slider = canvasElement.querySelector<SpSlider>('sp-slider')!;
    await waitFor(() => expect(slider.shadowRoot!.querySelector('ui-slider-thumb')).not.toBeNull());
    const thumb = slider.shadowRoot!.querySelector<HTMLElement>('ui-slider-thumb')!;
    const fill = slider.shadowRoot!.querySelector<HTMLElement>('ui-slider-indicator')!;
    await expect(getComputedStyle(thumb).transitionProperty).toBe('scale');
    await expect(getComputedStyle(fill).transitionDuration).toBe('0s');
  },
};
