import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import './define.js';
import '../button/define.js';
import type { SpRadioGroup, RadioGroupItem, RadioGroupOrientation } from './sp-radio-group.js';
import type { RadioItemAppearance, RadioItemPlacement } from './sp-radio-group-item.js';
type Args = {
    label: string;
    description: string;
    error: string;
    value: string;
    disabled: boolean;
    invalid: boolean;
    required: boolean;
    orientation: RadioGroupOrientation;
    appearance: RadioItemAppearance;
    placement: RadioItemPlacement;
    onInput: (event: Event) => void;
    onChange: (event: Event) => void;
};
const choices = (appearance: RadioItemAppearance = 'plain', placement: RadioItemPlacement = 'start') => html `<sp-radio-group-item value="basic" label="Basic" description="For personal projects" appearance=${appearance} placement=${placement}></sp-radio-group-item><sp-radio-group-item value="pro" label="Pro" description="For growing teams" appearance=${appearance} placement=${placement}></sp-radio-group-item><sp-radio-group-item value="enterprise" label="Enterprise" disabled appearance=${appearance} placement=${placement}></sp-radio-group-item>`;
const meta: Meta<Args> = { title: 'Components/Radio Group', component: 'sp-radio-group', args: { label: 'Plan', description: 'Choose one plan', error: '', value: 'basic', disabled: false, invalid: false, required: false, orientation: 'vertical', appearance: 'plain', placement: 'start', onInput: fn(), onChange: fn() }, argTypes: { orientation: { control: 'inline-radio', options: ['vertical', 'horizontal'] }, appearance: { control: 'inline-radio', options: ['plain', 'boxed'] }, placement: { control: 'inline-radio', options: ['start', 'end'] }, onInput: { table: { disable: true } }, onChange: { table: { disable: true } } }, render: a => html `<div style="inline-size:360px;max-inline-size:100%"><sp-radio-group label=${a.label} description=${a.description} error=${a.error} .value=${a.value} ?disabled=${a.disabled} ?invalid=${a.invalid} ?required=${a.required} orientation=${a.orientation} @input=${a.onInput} @change=${a.onChange}>${choices(a.appearance, a.placement)}</sp-radio-group></div>`, parameters: { layout: 'padded', design: { type: 'figma', url: 'https://www.figma.com/design/PhcMPmdpkpgxH3N83SvpBY/Spartan-DS?node-id=45-146' }, docs: { description: { component: 'Reusable native radio items coordinated by a form-associated Lit group. One Tab stop; Space, arrows and Home/End select. System owns selection/focus, circles remain circles, Style shapes boxed choices and Density adjusts surrounding text/spacing.' } } } };
export default meta;
type Story = StoryObj<Args>;

// The ui-sdk radios live in the group's shadow root. ui-sdk loads lazily, so wait for the role before acting.
const radio = (group: SpRadioGroup, value: string) => group.shadowRoot!.querySelector<HTMLElement>(`ui-radio[value="${value}"]`)!;
const ready = async (group: SpRadioGroup) => {
    await group.updateComplete;
    await waitFor(() => expect(group.shadowRoot!.querySelector('ui-radio[role="radio"]')).toBeTruthy());
};
const stack = 'display:grid;gap:var(--sp-form-group-gap);inline-size:360px;max-inline-size:100%';
export const Playground: Story = { play: async ({ canvasElement, args }) => {
        const group = canvasElement.querySelector<SpRadioGroup>('sp-radio-group')!;
        await ready(group);
        await userEvent.click(radio(group, 'pro'));
        await expect(group.value).toBe('pro');
        await expect(args.onInput).toHaveBeenCalledTimes(1);
        await expect(args.onChange).toHaveBeenCalledTimes(1);
    } };
export const Appearances: Story = { render: () => html `<div style=${stack}><sp-radio-group label="Plain" value="basic">${choices()}</sp-radio-group><sp-radio-group label="Boxed" value="pro">${choices('boxed')}</sp-radio-group></div>` };
export const Placements: Story = { render: () => html `<div style=${stack}><sp-radio-group label="Start" value="basic">${choices('boxed', 'start')}</sp-radio-group><sp-radio-group label="End" value="basic">${choices('boxed', 'end')}</sp-radio-group></div>` };
export const States: Story = { render: () => html `<div style=${stack}><sp-radio-group label="Empty">${choices()}</sp-radio-group><sp-radio-group label="Selected" value="pro">${choices()}</sp-radio-group><sp-radio-group label="Invalid" value="basic" error="Review your plan">${choices()}</sp-radio-group><sp-radio-group label="Disabled" value="basic" disabled>${choices()}</sp-radio-group></div>` };
export const Orientation: Story = { render: () => html `<div style="display:grid;gap:var(--sp-form-group-gap);max-inline-size:100%"><sp-radio-group label="Horizontal" orientation="horizontal" value="basic">${choices()}</sp-radio-group><sp-radio-group label="RTL horizontal" orientation="horizontal" value="basic" dir="rtl">${choices()}</sp-radio-group></div>` };
export const Styles: Story = { render: () => html `<div style=${stack}>${['Atlas', 'Selene', 'Helios', 'Ares'].map(style => html `<sp-radio-group label=${style} data-sp-mode-style=${style} value="basic">${choices('boxed')}</sp-radio-group>`)}</div>` };
export const Density: Story = { render: () => html `<div style=${stack}>${['Relaxed', 'Compact'].map(density => html `<sp-radio-group label=${density} data-sp-mode-density=${density} value="basic">${choices()}</sp-radio-group>`)}</div>` };
export const ItemsProperty: Story = { render: () => html `<div style=${stack}><sp-radio-group label="Plan" description="Options come from the items property" value="pro" .items=${[{ value: 'basic', label: 'Basic', description: 'For personal projects' }, { value: 'pro', label: 'Pro', description: 'For growing teams' }, { value: 'enterprise', label: 'Enterprise', disabled: true }] satisfies RadioGroupItem[]}></sp-radio-group></div>`, play: async ({ canvasElement }) => {
        const group = canvasElement.querySelector<SpRadioGroup>('sp-radio-group')!;
        await ready(group);
        await expect(group.shadowRoot!.querySelectorAll('ui-radio').length).toBe(3);
        await expect(radio(group, 'pro').getAttribute('aria-checked')).toBe('true');
        await userEvent.click(radio(group, 'basic'));
        await expect(group.value).toBe('basic');
    } };
export const RichContent: Story = { render: () => html `<sp-radio-group style=${stack} label="Rich option content" value="pro"><span slot="label-basic"><strong>Basic</strong> (free)</span><span slot="description-basic">Includes <em>one</em> project.</span><sp-radio-group-item value="basic"></sp-radio-group-item><sp-radio-group-item value="pro" label="Pro" description="Plain text options need no slots"></sp-radio-group-item></sp-radio-group>`, play: async ({ canvasElement }) => {
        const group = canvasElement.querySelector<SpRadioGroup>('sp-radio-group')!;
        await ready(group);
        // The label slot projects the group's own child, so its markup survives.
        const slot = group.shadowRoot!.querySelector<HTMLSlotElement>('slot[name="label-basic"]')!;
        await expect(slot.assignedElements()[0].querySelector('strong')?.textContent).toBe('Basic');
        await expect(radio(group, 'basic').getAttribute('aria-labelledby')).toBeTruthy();
    } };
export const ReadOnly: Story = { render: () => html `<div style=${stack}><sp-radio-group label="Your plan" description="Ask an admin to change plans." value="pro" readonly name="plan">${choices()}</sp-radio-group></div>`, play: async ({ canvasElement }) => {
        const group = canvasElement.querySelector<SpRadioGroup>('sp-radio-group')!;
        await ready(group);
        await userEvent.click(radio(group, 'basic'));
        await expect(group.value).toBe('pro');
    } };
export const Keyboard: Story = { render: () => html `<div style=${stack}><sp-radio-group label="Plan" name="plan">${choices()}</sp-radio-group></div>`, play: async ({ canvasElement }) => {
        const group = canvasElement.querySelector<SpRadioGroup>('sp-radio-group')!;
        await ready(group);
        group.focus();
        await expect(group.shadowRoot!.activeElement).toBe(radio(group, 'basic'));
        // Arrows move and check, skip the disabled Enterprise option and wrap.
        await userEvent.keyboard('{ArrowDown}');
        await waitFor(() => expect(group.value).toBe('pro'));
        await userEvent.keyboard('{ArrowDown}');
        await waitFor(() => expect(group.value).toBe('basic'));
        await userEvent.keyboard('{End}');
        await waitFor(() => expect(group.value).toBe('pro'));
        await userEvent.keyboard('{Home}');
        await waitFor(() => expect(group.value).toBe('basic'));
        await expect(group.shadowRoot!.activeElement).toBe(radio(group, 'basic'));
    } };
export const Composition: Story = { render: () => html `<sp-radio-group style=${stack}><span slot="label">Slotted group label</span><span slot="description">Group assistance</span><sp-radio-group-item value="a"><span slot="label">Rich item label</span><span slot="description">Nested native slots</span></sp-radio-group-item><sp-radio-group-item value="b">Default label slot</sp-radio-group-item></sp-radio-group>` };
export const InForm: Story = { render: () => html `<form style=${stack} @submit=${(event: SubmitEvent) => {
        event.preventDefault();
        const form = event.target as HTMLFormElement;
        form.querySelector('output')!.value = String(new FormData(form).get('plan'));
    }}><sp-radio-group label="Required plan" name="plan" value="basic" required>${choices()}</sp-radio-group><div style="display:flex;gap:var(--sp-form-group-gap)"><sp-button type="submit">Continue</sp-button><sp-button type="reset" variant="secondary">Reset</sp-button></div><output></output></form>`, play: async ({ canvasElement }) => {
        const group = canvasElement.querySelector<SpRadioGroup>('sp-radio-group')!;
        await ready(group);
        await userEvent.click(radio(group, 'pro'));
        await userEvent.click(canvasElement.querySelector('[type=submit]')!.shadowRoot!.querySelector('button')!);
        await expect(canvasElement.querySelector('output')!.value).toBe('pro');
        await userEvent.click(canvasElement.querySelector('[type=reset]')!.shadowRoot!.querySelector('button')!);
        await expect(group.value).toBe('basic');
    } };
export const ThemeContract: Story = { render: () => html `<section data-sp-mode-style="Helios" data-sp-mode-primary="Purple" data-sp-mode-color-scheme="Dark" data-sp-mode-contrast="High" data-sp-mode-density="Compact" dir="rtl" style="display:grid;gap:var(--sp-form-group-gap);padding:var(--sp-surface-content-padding);background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default);inline-size:400px;max-inline-size:100%;box-sizing:border-box"><p dir="ltr" style="margin:0">Helios · Compact · Dark · High contrast · RTL</p><sp-radio-group label="System selection, Purple Brand" value="basic" error="Danger and System focus stay independent">${choices('boxed', 'end')}</sp-radio-group><div data-sp-mode-style="Ares" data-sp-mode-density="Relaxed" dir="ltr"><sp-radio-group label="Nested Ares, Relaxed, LTR" value="pro">${choices()}</sp-radio-group></div></section>` };

/** A pointer selection scales the dot in with a fade; arrow keys change the selection without motion. */
export const Motion: Story = { render: () => html `<div style=${stack}><sp-radio-group label="Plan" value="basic">${choices()}</sp-radio-group></div>`, play: async ({ canvasElement }) => {
        const group = canvasElement.querySelector<SpRadioGroup>('sp-radio-group')!;
        await ready(group);
        const dot = (value: string) => group.shadowRoot!.querySelector<HTMLElement>(`.row[data-value=${value}] .dot`)!;
        await expect(getComputedStyle(dot('pro')).opacity).toBe('0');
        await userEvent.click(radio(group, 'pro'));
        await expect(group.value).toBe('pro');
        await Promise.all(dot('pro').getAnimations().map(a => a.finished));
        await waitFor(() => expect(getComputedStyle(dot('pro')).opacity).toBe('1'));
        await expect(getComputedStyle(dot('basic')).opacity).toBe('0');
    } };
