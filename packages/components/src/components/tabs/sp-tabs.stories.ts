import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import './define.js';
import '../badge/define.js';
import type { SpTabs, TabItem, TabsActivation, TabsOrientation, TabsSize, TabsVariant } from './sp-tabs.js';

type Args = { variant: TabsVariant; orientation: TabsOrientation; activation: TabsActivation; size: TabsSize; loop: boolean; lazy: boolean; value: string; onChange: (event: Event) => void };
const meta: Meta<Args> = {
  title: 'Components/Tabs', component: 'sp-tabs',
  args: { variant: 'underline', orientation: 'horizontal', activation: 'automatic', size: 'base', loop: true, lazy: false, value: '', onChange: fn() },
  argTypes: {
    variant: { control: 'inline-radio', options: ['underline', 'pill'] }, orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] },
    activation: { control: 'inline-radio', options: ['automatic', 'manual'] }, size: { control: 'inline-radio', options: ['base', 'sm'] },
    onChange: { table: { disable: true } },
  },
  render: a => html`<sp-tabs label="Account" variant=${a.variant} orientation=${a.orientation} activation=${a.activation} size=${a.size} .loop=${a.loop} ?lazy=${a.lazy} value=${a.value} @sp-change=${a.onChange}>${account}</sp-tabs>`,
  parameters: { layout: 'padded', docs: { description: { component: 'A tablist with one panel per tab on ui-sdk Tabs. The whole ui-tabs tree renders in the shadow root; ui-sdk owns the tablist, tab and tabpanel roles, aria-selected and aria-controls, the roving tab stop, and Arrow, Home, End, Enter and Space. Provide tabs as `<sp-tab value label>` children whose content is the panel, or as an `items` property. `sp-change` is cancelable and bubbles. A list that does not fit scrolls and fades its clipped edge. Style sets the tab shape, density the size and type, and color roles follow scheme, contrast and hue.' } } },
};
export default meta;
type Story = StoryObj<Args>;

const account = html`
  <sp-tab value="account" label="Account">Manage your profile and the email you sign in with.</sp-tab>
  <sp-tab value="password" label="Password">Choose a new password and review active sessions.</sp-tab>
  <sp-tab value="billing" label="Billing" disabled>Billing is managed by your workspace owner.</sp-tab>
  <sp-tab value="notifications" label="Notifications">Pick which updates reach your inbox.</sp-tab>`;
const stack = 'display:grid;gap:var(--sp-space-section-gap);max-inline-size:100%';
const parts = (host: SpTabs) => ({
  tabs: [...host.shadowRoot!.querySelectorAll<HTMLElement>('button[role="tab"]')],
  panels: [...host.shadowRoot!.querySelectorAll<HTMLElement>('ui-tabs-panel')],
  list: host.shadowRoot!.querySelector<HTMLElement>('ui-tabs-list')!,
});
const textOf = (el: HTMLElement) => [...(el.querySelector('slot') as HTMLSlotElement).assignedNodes({ flatten: true })].map(n => n.textContent).join('');
const selectedOf = (host: SpTabs) => parts(host).tabs.find(t => t.getAttribute('aria-selected') === 'true');
const shown = (host: SpTabs) => parts(host).panels.filter(p => !p.hidden && getComputedStyle(p).display !== 'none');
const ready = async (host: SpTabs) => { await host.updateComplete; await waitFor(() => expect(parts(host).tabs.length).toBeGreaterThan(0)); await waitFor(() => expect(selectedOf(host)).toBeTruthy()); };

export const Playground: Story = { play: async ({ canvasElement, args }) => {
  const host = canvasElement.querySelector<SpTabs>('sp-tabs')!;
  await ready(host);
  await expect(parts(host).list.getAttribute('role')).toBe('tablist');
  await expect(selectedOf(host)!.textContent).toContain('Account');
  await userEvent.click(parts(host).tabs[1]);
  await waitFor(() => expect(selectedOf(host)!.textContent).toContain('Password'));
  await expect(host.value).toBe('password');
  await expect(args.onChange).toHaveBeenCalledTimes(1);
  await waitFor(() => expect(textOf(shown(host)[0])).toContain('new password'));
} };

export const Keyboard: Story = {
  render: () => html`<sp-tabs label="Account">${account}</sp-tabs>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpTabs>('sp-tabs')!;
    await ready(host);
    host.focus();
    await expect(host.shadowRoot!.activeElement).toBe(parts(host).tabs[0]);
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(selectedOf(host)!.textContent).toContain('Password'));
    await expect(host.shadowRoot!.activeElement).toBe(selectedOf(host));
    // The disabled Billing tab takes focus but never selection.
    await userEvent.keyboard('{ArrowRight}');
    await expect(host.shadowRoot!.activeElement!.textContent).toContain('Billing');
    await expect(selectedOf(host)!.textContent).toContain('Password');
    await userEvent.keyboard('{End}');
    await waitFor(() => expect(selectedOf(host)!.textContent).toContain('Notifications'));
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(selectedOf(host)!.textContent).toContain('Account'));
    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() => expect(selectedOf(host)!.textContent).toContain('Notifications'));
    await userEvent.keyboard('{Home}');
    await waitFor(() => expect(selectedOf(host)!.textContent).toContain('Account'));
  },
};

export const Aria: Story = {
  render: () => html`<sp-tabs label="Account">${account}</sp-tabs>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpTabs>('sp-tabs')!;
    await ready(host);
    const { tabs, panels, list } = parts(host);
    await expect(list.getAttribute('aria-label')).toBe('Account');
    await expect(tabs.map(t => t.getAttribute('role'))).toEqual(['tab', 'tab', 'tab', 'tab']);
    await expect(tabs.map(t => t.getAttribute('aria-selected'))).toEqual(['true', 'false', 'false', 'false']);
    await expect(tabs.map(t => t.tabIndex)).toEqual([0, -1, -1, -1]);
    await expect(tabs[2].getAttribute('aria-disabled')).toBe('true');
    const panel = panels[0];
    await expect(panel.getAttribute('role')).toBe('tabpanel');
    await expect(tabs[0].getAttribute('aria-controls')).toBe(panel.id);
    await expect(panel.getAttribute('aria-labelledby')).toBe(tabs[0].id);
  },
};

const indicatorOf = (host: SpTabs) => host.shadowRoot!.querySelector<HTMLElement>('ui-tabs-indicator')!;
export const Variants: Story = {
  render: () => html`<div style=${stack}>
    <sp-tabs label="Underline" variant="underline">${account}</sp-tabs>
    <sp-tabs label="Pill" variant="pill">${account}</sp-tabs>
  </div>`,
  play: async ({ canvasElement }) => {
    const [underline, pill] = [...canvasElement.querySelectorAll<SpTabs>('sp-tabs')];
    await ready(underline); await ready(pill);
    // The bar sits under the selected tab; the pill covers it.
    const bar = indicatorOf(underline).getBoundingClientRect(), tab = selectedOf(underline)!.getBoundingClientRect();
    await expect(Math.abs(bar.left - tab.left)).toBeLessThan(1.5);
    await expect(Math.abs(bar.width - tab.width)).toBeLessThan(1.5);
    await expect(Math.abs(bar.bottom - tab.bottom)).toBeLessThan(1.5);
    await expect(bar.height).toBeGreaterThan(0);
    await expect(bar.height).toBeLessThan(5);
    const chip = indicatorOf(pill).getBoundingClientRect(), pillTab = selectedOf(pill)!.getBoundingClientRect();
    await expect(Math.abs(chip.left - pillTab.left)).toBeLessThan(1.5);
    await expect(Math.abs(chip.height - pillTab.height)).toBeLessThan(1.5);
    await expect(getComputedStyle(indicatorOf(pill)).backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
  },
};

export const Vertical: Story = {
  render: () => html`<div style=${stack}>
    <sp-tabs label="Settings underline" orientation="vertical">${account}</sp-tabs>
    <sp-tabs label="Settings pill" orientation="vertical" variant="pill">${account}</sp-tabs>
  </div>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpTabs>('sp-tabs')!;
    await ready(host);
    await expect(parts(host).list.getAttribute('aria-orientation')).toBe('vertical');
    host.focus();
    // Left and Right do nothing in a vertical list; Down moves.
    await userEvent.keyboard('{ArrowRight}');
    await expect(selectedOf(host)!.textContent).toContain('Account');
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(selectedOf(host)!.textContent).toContain('Password'));
    const [first, second] = parts(host).tabs;
    await expect(second.getBoundingClientRect().top).toBeGreaterThan(first.getBoundingClientRect().top);
  },
};

export const Sizes: Story = { render: () => html`<div style=${stack}><sp-tabs label="Base" size="base">${account}</sp-tabs><sp-tabs label="Small" size="sm" variant="pill">${account}</sp-tabs></div>`,
  play: async ({ canvasElement }) => {
    const [base, small] = [...canvasElement.querySelectorAll<SpTabs>('sp-tabs')];
    await ready(base); await ready(small);
    await expect(parts(base).tabs[0].getBoundingClientRect().height).toBeGreaterThan(parts(small).tabs[0].getBoundingClientRect().height);
  } };

export const ManualActivation: Story = {
  render: () => html`<sp-tabs label="Snippet" activation="manual"><sp-tab value="preview" label="Preview">Welcome back. You have 3 unread messages.</sp-tab><sp-tab value="code" label="Code"><label>Source <input value="&lt;Welcome unread={3} /&gt;"></label></sp-tab></sp-tabs>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpTabs>('sp-tabs')!;
    await ready(host);
    host.focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(host.shadowRoot!.activeElement!.textContent).toContain('Code');
    await expect(selectedOf(host)!.textContent).toContain('Preview');
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(selectedOf(host)!.textContent).toContain('Code'));
    // Known limit: ui-sdk decides whether a panel is a tab stop from its own children, and slotted
    // content is not one, so a panel that holds a field is still a tab stop before the field.
    await expect(parts(host).panels[1].getAttribute('tabindex')).toBe('0');
  },
};

export const NoLoop: Story = {
  render: () => html`<sp-tabs label="Range" loop="false"><sp-tab value="day" label="Day">Day</sp-tab><sp-tab value="week" label="Week">Week</sp-tab><sp-tab value="month" label="Month">Month</sp-tab></sp-tabs>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpTabs>('sp-tabs')!;
    await ready(host);
    await expect(host.loop).toBe(false);
    host.focus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect(selectedOf(host)!.textContent).toContain('Day');
    await userEvent.keyboard('{End}{ArrowRight}');
    await waitFor(() => expect(selectedOf(host)!.textContent).toContain('Month'));
  },
};

export const InitialValue: Story = {
  render: () => html`<sp-tabs label="Account" value="notifications">${account}</sp-tabs>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpTabs>('sp-tabs')!;
    await ready(host);
    await waitFor(() => expect(selectedOf(host)!.textContent).toContain('Notifications'));
    await expect(host.value).toBe('notifications');
  },
};

const plans: TabItem[] = [
  { value: 'overview', label: 'Overview', content: 'Revenue, visitors and sign-ups for the last 30 days.' },
  { value: 'analytics', label: 'Analytics', content: 'Where your visitors come from and the pages they read most.' },
  { value: 'reports', label: 'Reports', content: 'Monthly reports are available on the Pro plan.', disabled: true },
];
export const ItemsProperty: Story = {
  render: () => html`<sp-tabs label="Dashboard" .items=${plans}></sp-tabs>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpTabs>('sp-tabs')!;
    await ready(host);
    await expect(parts(host).tabs).toHaveLength(3);
    await userEvent.click(parts(host).tabs[1]);
    await waitFor(() => expect(textOf(shown(host)[0])).toContain('visitors come from'));
    await userEvent.click(parts(host).tabs[2]);
    await expect(selectedOf(host)!.textContent).toContain('Analytics');
  },
};

export const RichContent: Story = {
  render: () => html`<sp-tabs label="Mail" .items=${[{ value: 'inbox', label: 'Inbox' }, { value: 'drafts', label: 'Drafts' }]}>
    <span slot="tab-inbox">Inbox <sp-badge>3</sp-badge></span>
    <div slot="panel-inbox"><strong>3 unread</strong> messages from <a href="#hollis">Hollis Grant</a>.</div>
    <div slot="panel-drafts"><label>Reply <input placeholder="Write a reply"></label></div>
  </sp-tabs>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpTabs>('sp-tabs')!;
    await ready(host);
    await expect(parts(host).tabs[0].querySelector('slot')!.assignedElements()[0]).toBe(host.querySelector('[slot="tab-inbox"]'));
    await expect(parts(host).tabs[0].getBoundingClientRect().width).toBeGreaterThan(host.querySelector<HTMLElement>('sp-badge')!.getBoundingClientRect().width);
    await expect(host.querySelector<HTMLElement>('[slot="panel-inbox"]')!.getBoundingClientRect().height).toBeGreaterThan(0);
    await userEvent.click(parts(host).tabs[1]);
    await waitFor(() => expect(host.querySelector<HTMLElement>('[slot="panel-drafts"]')!.getBoundingClientRect().height).toBeGreaterThan(0));
    await expect(host.querySelector<HTMLElement>('[slot="panel-inbox"]')!.getBoundingClientRect().height).toBe(0);
  },
};

export const LazyPanels: Story = {
  render: () => html`<sp-tabs label="Data" lazy><sp-tab value="a" label="Summary"><p data-probe="a">Summary content</p></sp-tab><sp-tab value="b" label="Detail"><p data-probe="b">Detail content</p></sp-tab></sp-tabs>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpTabs>('sp-tabs')!;
    await ready(host);
    const slotOf = (v: string) => host.shadowRoot!.querySelector(`slot[name="panel-${v}"]`);
    await expect(slotOf('a')).toBeTruthy();
    await expect(slotOf('b')).toBeNull();
    await userEvent.click(parts(host).tabs[1]);
    await waitFor(() => expect(slotOf('b')).toBeTruthy());
    await userEvent.click(parts(host).tabs[0]);
    await waitFor(() => expect(selectedOf(host)!.textContent).toContain('Summary'));
    await expect(slotOf('b')).toBeTruthy();
  },
};

export const Controlled: Story = {
  render: () => {
    const guard = (event: CustomEvent<{ value: string }>) => {
      const host = event.currentTarget as SpTabs;
      if (event.detail.value === 'password') { event.preventDefault(); host.parentElement!.querySelector('output')!.value = 'Save your profile first'; }
    };
    return html`<div style=${stack}><sp-tabs label="Account" @sp-change=${guard}>${account}</sp-tabs><output></output><button type="button" @click=${(e: Event) => ((e.target as HTMLElement).parentElement!.querySelector<SpTabs>('sp-tabs')!.value = 'notifications')}>Show notifications</button></div>`;
  },
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpTabs>('sp-tabs')!;
    await ready(host);
    await userEvent.click(parts(host).tabs[1]);
    await waitFor(() => expect(canvasElement.querySelector('output')!.value).toBe('Save your profile first'));
    await expect(selectedOf(host)!.textContent).toContain('Account');
    await expect(host.value).toBe('account');
    await userEvent.click(canvasElement.querySelector('button')!);
    await waitFor(() => expect(selectedOf(host)!.textContent).toContain('Notifications'));
  },
};

const many = Array.from({ length: 14 }, (_, i) => ({ value: `t${i}`, label: `Section ${i + 1}`, content: `Content of section ${i + 1}.` }));
export const Overflow: Story = {
  render: () => html`<div style="max-inline-size:24rem;display:grid;gap:var(--sp-space-section-gap)"><sp-tabs label="Many sections" .items=${many}></sp-tabs><sp-tabs label="Many pills" variant="pill" .items=${many}></sp-tabs><div style="block-size:10rem;display:flex"><sp-tabs label="Many vertical" orientation="vertical" .items=${many}></sp-tabs></div></div>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpTabs>('sp-tabs')!;
    await ready(host);
    const { list, tabs } = parts(host);
    await expect(list.scrollWidth).toBeGreaterThan(list.clientWidth);
    await waitFor(() => expect(list.hasAttribute('data-fade-end')).toBe(true));
    await expect(list.hasAttribute('data-fade-start')).toBe(false);
    host.focus();
    await userEvent.keyboard('{End}');
    await waitFor(() => expect(selectedOf(host)!.textContent).toContain('Section 14'));
    // The selected tab scrolls into view and the fade follows the scroll position.
    await waitFor(() => expect(list.scrollLeft).toBeGreaterThan(0));
    await waitFor(() => expect(list.hasAttribute('data-fade-start')).toBe(true));
    await waitFor(() => expect(list.hasAttribute('data-fade-end')).toBe(false));
    const box = tabs[13].getBoundingClientRect(), view = list.getBoundingClientRect();
    await expect(box.right).toBeLessThanOrEqual(view.right + 1);
    const vertical = canvasElement.querySelectorAll<SpTabs>('sp-tabs')[2];
    await ready(vertical);
    await expect(parts(vertical).list.scrollHeight).toBeGreaterThan(parts(vertical).list.clientHeight);
  },
};

export const Disabled: Story = { render: () => html`<sp-tabs label="Dashboard" .items=${plans}></sp-tabs>` };
export const Styles: Story = { render: () => html`<div style=${stack}>${['Atlas', 'Selene', 'Helios', 'Ares'].map(style => html`<section data-sp-mode-style=${style} style="display:grid;gap:var(--sp-space-stack-gap)"><span>${style}</span><sp-tabs label=${style + ' underline'}>${account}</sp-tabs><sp-tabs label=${style + ' pill'} variant="pill">${account}</sp-tabs></section>`)}</div>` };
export const Density: Story = { render: () => html`<div style=${stack}>${['Relaxed', 'Compact'].map(density => html`<section data-sp-mode-density=${density} style="display:grid;gap:var(--sp-space-stack-gap)"><span>${density}</span><sp-tabs label=${density + ' underline'}>${account}</sp-tabs><sp-tabs label=${density + ' pill'} variant="pill" size="sm">${account}</sp-tabs></section>`)}</div>` };
export const ThemeContract: Story = { render: () => html`<section data-sp-mode-style="Helios" data-sp-mode-primary="Purple" data-sp-mode-color-scheme="Dark" data-sp-mode-contrast="High" data-sp-mode-density="Compact" dir="rtl" style="display:grid;gap:var(--sp-space-section-gap);padding:var(--sp-space-surface-padding);background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default);max-inline-size:100%;box-sizing:border-box"><p dir="ltr" style="margin:0">Helios · Compact · Dark · High contrast · RTL</p><sp-tabs label="Underline">${account}</sp-tabs><sp-tabs label="Pill" variant="pill">${account}</sp-tabs><sp-tabs label="Vertical" orientation="vertical">${account}</sp-tabs><div dir="ltr" data-sp-mode-style="Ares" data-sp-mode-density="Relaxed" data-sp-mode-color-scheme="Light" style="background:var(--sp-color-surface-default);padding:var(--sp-space-surface-padding)"><sp-tabs label="Nested" variant="pill">${account}</sp-tabs></div></section>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpTabs>('sp-tabs')!;
    await ready(host);
    host.focus();
    // In right-to-left text ArrowLeft moves forward through the list.
    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() => expect(selectedOf(host)!.textContent).toContain('Password'));
    const [first, second] = parts(host).tabs;
    await expect(second.getBoundingClientRect().left).toBeLessThan(first.getBoundingClientRect().left);
    // The indicator is placed from ui-sdk's measured box and follows the mirrored layout.
    await waitFor(() => expect(Math.abs(indicatorOf(host).getBoundingClientRect().left - selectedOf(host)!.getBoundingClientRect().left)).toBeLessThan(1.5));
  } };
