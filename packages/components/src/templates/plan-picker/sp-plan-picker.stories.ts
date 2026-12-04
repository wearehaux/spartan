import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { SpPlanPicker } from './define.js';

// The package marks only component define files as side effects, so keep a binding to stop a production build from dropping this one.
import type { PlanCycle, PlanPickerLayout, PlanPickerPlan } from './sp-plan-picker.js';

const PLANS: PlanPickerPlan[] = [
  { id: 'starter', name: 'Starter', description: 'For individuals trying things out.', monthly: 0, annual: 0, features: ['Up to 3 projects', '1 GB storage', 'Community support'] },
  { id: 'team', name: 'Team', description: 'For growing teams that ship together.', monthly: 25, annual: 20, recommended: true, features: ['Unlimited projects', '100 GB storage', 'Shared dashboards', 'Priority support'] },
  { id: 'business', name: 'Business', description: 'For organizations with advanced needs.', monthly: 60, annual: 48, features: ['Everything in Team', 'SAML single sign-on', 'Audit log', 'Dedicated success manager'] },
];

type Args = { cycle: PlanCycle; layout: PlanPickerLayout; current: string; currency: string; animate: boolean; onChange: (e: Event) => void; onCycle: (e: Event) => void; onSelect: (e: Event) => void };
const meta: Meta<Args> = {
  title: 'Templates/Plan Picker',
  component: 'sp-plan-picker',
  args: { cycle: 'monthly', layout: 'cards', current: '', currency: 'USD', animate: false, onChange: fn(), onCycle: fn(), onSelect: fn() },
  argTypes: { cycle: { control: 'inline-radio', options: ['monthly', 'annual'] }, layout: { control: 'inline-radio', options: ['cards', 'list'] }, onChange: { table: { disable: true } }, onCycle: { table: { disable: true } }, onSelect: { table: { disable: true } } },
  render: a => html`<sp-plan-picker .plans=${PLANS} cycle=${a.cycle} layout=${a.layout} current=${a.current} currency=${a.currency} ?animate=${a.animate} @sp-plan-picker-change=${a.onChange} @sp-plan-picker-cycle-change=${a.onCycle} @sp-plan-picker-select=${a.onSelect}></sp-plan-picker>`,
  parameters: { layout: 'padded', docs: { description: { component: 'Pricing tiers as native radio cards with a Monthly / Annual switch. Prices roll digit by digit to the new cycle, the savings badge settles in, and each tier action fires `sp-plan-picker-select` with the plan and cycle. Composes `sp-segmented-control`, `sp-badge` and `sp-button`; the tier surfaces use the Card roles.' } } },
};
export default meta;
type Story = StoryObj<Args>;

const host = (root: HTMLElement) => root.querySelector<SpPlanPicker>('sp-plan-picker')!;
const radio = (el: SpPlanPicker, id: string) => [...el.shadowRoot!.querySelectorAll<HTMLInputElement>('input[type=radio]')].find(r => r.value === id)!;
const priceText = (el: SpPlanPicker, id: string) => el.shadowRoot!.querySelector(`#price-${id}`)!.textContent!.trim();
const cycleItem = (el: SpPlanPicker, value: string) => el.shadowRoot!.querySelector('sp-segmented-control')!.shadowRoot!.querySelector<HTMLElement>(`[part~=item][value=${value}]`)!;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    await expect(el.value).toBe('team');
    await expect(el.shadowRoot!.querySelector('[role=radiogroup]')).toHaveAccessibleName('Plans');
    await expect(priceText(el, 'team')).toMatch(/^\$25 per month/);
    await userEvent.click(cycleItem(el, 'annual'));
    await waitFor(() => expect(el.cycle).toBe('annual'));
    await waitFor(() => expect(args.onCycle).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(priceText(el, 'team')).toMatch(/^\$20 per month\. Billed \$240 yearly/));
    await waitFor(() => expect(el.shadowRoot!.querySelector('.savings')!.hasAttribute('data-shown')).toBe(true));
    await expect(el.shadowRoot!.querySelector('.savings')!.textContent).toBe('Save 20%');
    // A press anywhere on the card checks the tier.
    await userEvent.click(el.shadowRoot!.querySelectorAll<HTMLElement>('.plan')[2].querySelector('.features')!);
    await waitFor(() => expect(el.value).toBe('business'));
    await waitFor(() => expect(args.onChange).toHaveBeenCalledWith(expect.objectContaining({ detail: { plan: 'business', cycle: 'annual' } })));
    await userEvent.click(el.shadowRoot!.querySelectorAll<HTMLElement>('.plan')[1].querySelector('sp-button')!);
    await waitFor(() => expect(args.onSelect).toHaveBeenCalledWith(expect.objectContaining({ detail: { plan: 'team', cycle: 'annual', price: 20 } })));
  },
};

export const CompactList: Story = { args: { layout: 'list' } };

export const WithCurrentPlan: Story = {
  args: { current: 'starter' },
  play: async ({ canvasElement, args }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    const action = el.shadowRoot!.querySelectorAll('.plan')[0].querySelector('sp-button')!;
    await expect(action.hasAttribute('disabled')).toBe(true);
    await expect(action.textContent).toContain('Current plan');
    await expect(el.shadowRoot!.querySelectorAll('.plan')[0].textContent).toContain('Current plan');
    await expect(args.onSelect).not.toHaveBeenCalled();
  },
};

export const Annual: Story = { args: { cycle: 'annual' } };

export const Animated: Story = {
  args: { animate: true },
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await waitFor(() => expect(el.hasAttribute('data-entering')).toBe(true));
    const delays = [...el.shadowRoot!.querySelectorAll('.plan')].map(p => getComputedStyle(p).animationDelay);
    await expect(delays).toEqual(['0s', '0.04s', '0.08s']);
  },
};

const section = (attrs: Record<string, string>, body: unknown) => html`<section style="padding:16px;background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default)" data-sp-mode-style=${attrs.style ?? ''} data-sp-mode-color-scheme=${attrs.scheme ?? 'Light'} data-sp-mode-density=${attrs.density ?? 'Relaxed'} dir=${attrs.dir ?? 'ltr'}>${body}</section>`;

export const Styles: Story = { render: () => html`<div style="display:grid;gap:16px">${['Atlas', 'Selene', 'Helios', 'Ares'].map(style => section({ style }, html`<p style="margin:0 0 8px">${style}</p><sp-plan-picker .plans=${PLANS} current="starter"></sp-plan-picker>`))}</div>` };
export const Dark: Story = { render: () => section({ style: 'Helios', scheme: 'Dark' }, html`<sp-plan-picker .plans=${PLANS} cycle="annual"></sp-plan-picker>`) };
export const Density: Story = { render: () => html`<div style="display:grid;gap:16px">${['Relaxed', 'Compact'].map(density => section({ density }, html`<sp-plan-picker .plans=${PLANS} layout="list"></sp-plan-picker>`))}</div>` };
export const RTL: Story = { render: () => section({ dir: 'rtl', style: 'Selene' }, html`<sp-plan-picker .plans=${PLANS} cycle="annual" currency="EUR"></sp-plan-picker>`) };
export const Narrow: Story = { render: () => html`<div style="inline-size:320px;max-inline-size:100%"><sp-plan-picker .plans=${PLANS} layout="list" current="team"></sp-plan-picker></div>` };
