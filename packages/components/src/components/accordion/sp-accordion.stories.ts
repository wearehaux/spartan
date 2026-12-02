import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import './define.js';
import '../button/define.js';
import type { SpAccordion, AccordionItemData, AccordionType, AccordionVariant } from './sp-accordion.js';

type Args = { type: AccordionType; variant: AccordionVariant; collapsible: boolean; disabled: boolean; headingLevel: number; onChange: (event: Event) => void };

const faq: AccordionItemData[] = [
  { id: 'shipping', title: 'What are the shipping options?', content: 'Standard takes five to seven days, express two to three, and overnight arrives the next business day. Every order ships with tracking.' },
  { id: 'returns', title: 'What is the return policy?', content: 'Return any unused item in its original packaging within 30 days. Refunds arrive within five to seven business days.' },
  { id: 'support', title: 'How can I reach support?', content: 'Write to us by email or chat. We answer within 24 hours on business days.' },
];

const meta: Meta<Args> = {
  title: 'Components/Accordion', component: 'sp-accordion',
  args: { type: 'single', variant: 'flush', collapsible: true, disabled: false, headingLevel: 3, onChange: fn() },
  argTypes: {
    type: { control: 'inline-radio', options: ['single', 'multiple'] },
    variant: { control: 'inline-radio', options: ['separated', 'bordered', 'flush'] },
    headingLevel: { control: { type: 'number', min: 1, max: 6 } },
    onChange: { table: { disable: true } },
  },
  render: a => html`<sp-accordion type=${a.type} variant=${a.variant} heading-level=${a.headingLevel} ?disabled=${a.disabled} collapsible=${String(a.collapsible)} .items=${faq} @sp-change=${a.onChange}></sp-accordion>`,
  parameters: { layout: 'padded', docs: { description: { component: 'A vertical stack of headings that each show or hide a section. Items come from the `items` property or child `sp-accordion-item` carriers, and rich trigger and panel content is projected through `trigger-<id>` and `panel-<id>` slots. The whole ui-sdk accordion tree renders in this element\'s shadow root. Tab and Shift+Tab move between triggers, Enter and Space toggle, and Arrow Up, Arrow Down, Home and End move focus between triggers. Events: `sp-change` (cancelable, fires before the open items change, detail value/id/open/reason) and `sp-open-complete` (after the height animation, detail id/open). Style, color scheme, contrast, hue, density and direction apply through generated tokens, and the height animation stops under reduced motion.' } } },
};
export default meta;
type Story = StoryObj<Args>;

const stack = 'display:grid;gap:var(--sp-space-stack-gap);max-inline-size:36rem';
const triggersOf = (host: SpAccordion) => [...host.shadowRoot!.querySelectorAll<HTMLButtonElement>('ui-accordion-trigger > button')];
const panelsOf = (host: SpAccordion) => [...host.shadowRoot!.querySelectorAll<HTMLElement>('ui-accordion-panel')];
// ui-sdk wires aria-expanded after it upgrades, so wait for it before interacting.
const ready = async (host: SpAccordion) => waitFor(() => expect(triggersOf(host)[0]?.hasAttribute('aria-expanded')).toBe(true));
const expanded = (host: SpAccordion) => triggersOf(host).map(t => t.getAttribute('aria-expanded') === 'true');
const settled = async (host: SpAccordion) => waitFor(() => expect(panelsOf(host).some(p => p.hasAttribute('data-starting-style') || p.hasAttribute('data-ending-style'))).toBe(false));
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export const Playground: Story = {
  play: async ({ canvasElement, args }) => {
    const host = canvasElement.querySelector<SpAccordion>('sp-accordion')!;
    await ready(host);
    const [first, second] = triggersOf(host);
    await expect(expanded(host)).toEqual([false, false, false]);
    await userEvent.click(first);
    await waitFor(() => expect(expanded(host)).toEqual([true, false, false]));
    await expect(args.onChange).toHaveBeenCalledTimes(1);
    await expect(host.value).toEqual(['shipping']);
    await userEvent.click(second);
    await waitFor(() => expect(expanded(host)).toEqual([false, true, false]));
    await userEvent.click(second);
    await waitFor(() => expect(expanded(host)).toEqual([false, false, false]));
  },
};

export const Variants: Story = {
  render: () => html`<div style=${stack}>${(['separated', 'bordered', 'flush'] as const).map(variant => html`<section><p style="margin:0 0 var(--sp-space-control-gap);color:var(--sp-color-foreground-muted)">${variant}</p><sp-accordion variant=${variant} .value=${['returns']} .items=${faq}></sp-accordion></section>`)}</div>`,
  play: async ({ canvasElement }) => {
    const [separated, bordered, flush] = [...canvasElement.querySelectorAll<SpAccordion>('sp-accordion')];
    await ready(separated);
    const item = (host: SpAccordion) => host.shadowRoot!.querySelector<HTMLElement>('.item')!;
    const group = (host: SpAccordion) => host.shadowRoot!.querySelector<HTMLElement>('.accordion')!;
    await expect(parseFloat(getComputedStyle(item(separated)).borderTopWidth)).toBeGreaterThan(0);
    await expect(parseFloat(getComputedStyle(group(bordered)).borderTopWidth)).toBeGreaterThan(0);
    await expect(parseFloat(getComputedStyle(group(flush)).borderTopWidth)).toBe(0);
    await expect(parseFloat(getComputedStyle(item(flush)).borderBottomWidth)).toBeGreaterThan(0);
  },
};

export const Single: Story = {
  args: { type: 'single', collapsible: false },
  render: a => html`<sp-accordion type="single" collapsible="false" variant=${a.variant} .value=${['shipping']} .items=${faq}></sp-accordion>`,
  parameters: { docs: { description: { story: 'With `collapsible` off, one item always stays open and the open trigger reports `aria-disabled`.' } } },
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpAccordion>('sp-accordion')!;
    await ready(host);
    const [first, second] = triggersOf(host);
    await expect(first.getAttribute('aria-disabled')).toBe('true');
    await userEvent.click(first);
    await expect(expanded(host)).toEqual([true, false, false]);
    await userEvent.click(second);
    await waitFor(() => expect(expanded(host)).toEqual([false, true, false]));
  },
};

export const Multiple: Story = {
  render: () => html`<sp-accordion type="multiple" variant="bordered" .value=${['shipping']} .items=${faq}></sp-accordion>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpAccordion>('sp-accordion')!;
    await ready(host);
    const [, second, third] = triggersOf(host);
    await userEvent.click(second);
    await userEvent.click(third);
    await waitFor(() => expect(expanded(host)).toEqual([true, true, true]));
    await expect([...host.value].sort()).toEqual(['returns', 'shipping', 'support']);
    await userEvent.click(second);
    await waitFor(() => expect(expanded(host)).toEqual([true, false, true]));
  },
};

export const DefaultOpen: Story = {
  render: () => html`<sp-accordion type="multiple" variant="separated" .items=${faq.map((item, i) => ({ ...item, defaultOpen: i !== 1 }))}></sp-accordion>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpAccordion>('sp-accordion')!;
    await ready(host);
    await expect(expanded(host)).toEqual([true, false, true]);
    await expect([...host.value].sort()).toEqual(['shipping', 'support']);
    await expect(panelsOf(host)[0].hasAttribute('hidden')).toBe(false);
  },
};

export const DisabledItems: Story = {
  render: () => html`<div style=${stack}>
    <sp-accordion variant="bordered" .items=${[faq[0], { ...faq[1], title: 'Premium feature information', disabled: true }, faq[2]]}></sp-accordion>
    <sp-accordion variant="bordered" disabled .items=${faq}></sp-accordion>
  </div>`,
  play: async ({ canvasElement }) => {
    const [partial, all] = [...canvasElement.querySelectorAll<SpAccordion>('sp-accordion')];
    await ready(partial); await ready(all);
    const trigger = triggersOf(partial)[1];
    // A disabled trigger stays focusable so people can discover it, and pressing it does nothing.
    trigger.focus();
    await expect(partial.shadowRoot!.activeElement).toBe(trigger);
    await expect(trigger.getAttribute('aria-disabled')).toBe('true');
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    await userEvent.click(trigger);
    await expect(expanded(partial)).toEqual([false, false, false]);
    for (const t of triggersOf(all)) await expect(t.getAttribute('aria-disabled')).toBe('true');
    await userEvent.click(triggersOf(all)[0]);
    await expect(expanded(all)).toEqual([false, false, false]);
    await userEvent.click(triggersOf(partial)[2]);
    await waitFor(() => expect(expanded(partial)).toEqual([false, false, true]));
  },
};

export const Keyboard: Story = {
  render: () => html`<sp-accordion variant="bordered" .items=${[...faq, { id: 'billing', title: 'How does billing work?', content: 'Plans renew monthly.' }]}></sp-accordion>`,
  parameters: { docs: { description: { story: 'Arrow Down and Arrow Up move focus between triggers and wrap at the ends. Home and End jump to the first and last. Enter and Space toggle. Tab moves into an open panel.' } } },
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpAccordion>('sp-accordion')!;
    await ready(host);
    const triggers = triggersOf(host);
    const active = () => host.shadowRoot!.activeElement;
    triggers[0].focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(active()).toBe(triggers[1]);
    await userEvent.keyboard('{End}');
    await expect(active()).toBe(triggers[3]);
    await userEvent.keyboard('{ArrowDown}');
    await expect(active()).toBe(triggers[0]);
    await userEvent.keyboard('{ArrowUp}');
    await expect(active()).toBe(triggers[3]);
    await userEvent.keyboard('{Home}');
    await expect(active()).toBe(triggers[0]);
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(expanded(host)).toEqual([true, false, false, false]));
    await userEvent.keyboard(' ');
    await waitFor(() => expect(expanded(host)).toEqual([false, false, false, false]));
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    await waitFor(() => expect(expanded(host)).toEqual([false, false, true, false]));
    await expect(triggers[2].getAttribute('aria-controls')).toBe(panelsOf(host)[2].id);
  },
};

export const HeadingLevels: Story = {
  render: () => html`<div style=${stack}>${[2, 4].map(level => html`<sp-accordion heading-level=${level} variant="flush" .items=${faq.slice(0, 2)}></sp-accordion>`)}</div>`,
  parameters: { docs: { description: { story: 'Each trigger sits in a native heading. `heading-level` (1 to 6, default 3) should fit the surrounding document, and nested accordions use a lower level.' } } },
  play: async ({ canvasElement }) => {
    const [h2, h4] = [...canvasElement.querySelectorAll<SpAccordion>('sp-accordion')];
    await ready(h2);
    await expect(h2.shadowRoot!.querySelectorAll('h2').length).toBe(2);
    await expect(h4.shadowRoot!.querySelectorAll('h4').length).toBe(2);
    await expect(h2.shadowRoot!.querySelector('h2 > ui-accordion-trigger > button')).not.toBeNull();
    await expect(parseFloat(getComputedStyle(h2.shadowRoot!.querySelector('h2')!).marginTop)).toBe(0);
  },
};

const act = (event: Event) => {
  const name = (event.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
  const host = (event.currentTarget as HTMLElement).parentElement!.querySelector<SpAccordion>('sp-accordion')!;
  if (name === 'support') host.open('support');
  else if (name === 'all') host.openAll();
  else if (name === 'none') host.closeAll();
  else if (name === 'guard') host.dataset.guard = '1';
};

export const Controlled: Story = {
  render: () => html`<div style=${stack}>
    <div style="display:flex;gap:var(--sp-space-control-gap);flex-wrap:wrap" @click=${act}>
      <sp-button variant="secondary" data-act="support">Open support</sp-button>
      <sp-button variant="secondary" data-act="all">Expand all</sp-button>
      <sp-button variant="secondary" data-act="none">Collapse all</sp-button>
      <sp-button variant="secondary" data-act="guard">Guard: block closing</sp-button>
    </div>
    <sp-accordion type="multiple" variant="bordered" .value=${['shipping']} .items=${faq}
      @sp-change=${(e: CustomEvent) => { const host = e.currentTarget as SpAccordion; if (host.dataset.guard && e.detail.open === false) e.preventDefault(); host.dataset.last = JSON.stringify(e.detail); }}></sp-accordion>
  </div>`,
  parameters: { docs: { description: { story: 'Read or set `value` to control the open items. Setting it fires no event. `open`, `close`, `toggle`, `openAll`, `closeAll` fire `sp-change` like a press, with reason `imperative`. Calling `preventDefault()` on `sp-change` cancels the change.' } } },
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpAccordion>('sp-accordion')!;
    await ready(host);
    const act = (name: string) => canvasElement.querySelector<HTMLElement>(`[data-act=${name}]`)!.shadowRoot!.querySelector('button')!;
    await userEvent.click(act('support'));
    await waitFor(() => expect(expanded(host)).toEqual([true, false, true]));
    await expect(JSON.parse(host.dataset.last!)).toMatchObject({ id: 'support', open: true, reason: 'imperative' });
    await userEvent.click(act('none'));
    await waitFor(() => expect(expanded(host)).toEqual([false, false, false]));
    await userEvent.click(act('all'));
    await waitFor(() => expect(expanded(host)).toEqual([true, true, true]));
    // Setting the property commits without an event.
    delete host.dataset.last;
    host.value = ['returns'];
    await waitFor(() => expect(expanded(host)).toEqual([false, true, false]));
    await expect(host.dataset.last).toBeUndefined();
    // A canceled sp-change leaves the item open.
    host.dataset.guard = '1';
    await userEvent.click(triggersOf(host)[1]);
    await expect(expanded(host)).toEqual([false, true, false]);
    await expect(host.value).toEqual(['returns']);
  },
};

export const Events: Story = {
  args: { onChange: fn() },
  render: a => html`<sp-accordion variant="separated" .items=${faq} @sp-change=${a.onChange} @sp-open-complete=${(e: CustomEvent) => { (e.currentTarget as HTMLElement).dataset.complete = JSON.stringify(e.detail); }}></sp-accordion>`,
  play: async ({ canvasElement, args }) => {
    const host = canvasElement.querySelector<SpAccordion>('sp-accordion')!;
    await ready(host);
    await userEvent.click(triggersOf(host)[0]);
    await expect(args.onChange).toHaveBeenCalledTimes(1);
    const event = (args.onChange as ReturnType<typeof fn>).mock.calls[0][0] as CustomEvent;
    await expect(event.bubbles && event.composed && event.cancelable).toBe(true);
    await expect(event.detail).toMatchObject({ value: ['shipping'], id: 'shipping', open: true, reason: 'trigger-press' });
    await waitFor(() => expect(JSON.parse(host.dataset.complete!)).toEqual({ id: 'shipping', open: true }));
  },
};

export const Animation: Story = {
  render: () => html`<sp-accordion variant="bordered" .items=${faq}></sp-accordion>`,
  parameters: { docs: { description: { story: 'The panel animates its height with ui-sdk\'s measured `--accordion-panel-height`. Under `prefers-reduced-motion: reduce` the height and chevron transitions are off.' } } },
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpAccordion>('sp-accordion')!;
    await ready(host);
    const panel = panelsOf(host)[0];
    const heights: number[] = [];
    const sample = (until: number) => new Promise<void>(resolve => { const tick = () => { heights.push(panel.getBoundingClientRect().height); performance.now() < until ? requestAnimationFrame(tick) : resolve(); }; tick(); });
    await userEvent.click(triggersOf(host)[0]);
    await sample(performance.now() + 600);
    const final = heights[heights.length - 1];
    await expect(final).toBeGreaterThan(0);
    if (!reduced()) await expect(heights.some(h => h > 0 && h < final)).toBe(true);
    await settled(host);
    await userEvent.click(triggersOf(host)[0]);
    await waitFor(() => expect(panel.hasAttribute('hidden')).toBe(true));
    await expect(panel.getBoundingClientRect().height).toBe(0);
  },
};

export const SlottedContent: Story = {
  render: () => html`<div style=${stack}>
    <sp-accordion id="thought" variant="bordered" .value=${['steps']} .items=${[{ id: 'steps', title: 'Thought for 12 seconds' }, { id: 'draft', title: 'Draft reply' }]}>
      <span slot="trigger-steps" style="display:flex;align-items:center;gap:var(--sp-space-control-gap)"><span style="color:var(--sp-color-foreground-muted)">Thought for 12 seconds</span><sp-badge>3 steps</sp-badge></span>
      <ol slot="panel-steps" style="margin:0;padding-inline-start:var(--sp-space-surface-padding)"><li>Read the question</li><li>Check the order history</li><li>Write a short answer</li></ol>
      <div slot="panel-draft" style="display:grid;gap:var(--sp-space-control-gap)"><sp-input aria-label="Reply"></sp-input><sp-button id="send">Send</sp-button></div>
    </sp-accordion>
  </div>`,
  parameters: { docs: { description: { story: 'Rich content goes through `trigger-<id>` and `panel-<id>` slots, so a trigger can hold a status line and badge and a panel can hold a form. Panels stay mounted while closed, so a draft survives closing.' } } },
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpAccordion>('sp-accordion')!;
    await ready(host);
    const panel = host.querySelector<HTMLElement>('[slot=panel-steps]')!;
    await waitFor(() => expect(panel.getBoundingClientRect().height).toBeGreaterThan(0));
    await expect(triggersOf(host)[0].querySelector('slot')!.assignedElements()[0]).toBe(host.querySelector('[slot=trigger-steps]'));
    await userEvent.click(triggersOf(host)[1]);
    await waitFor(() => expect(expanded(host)).toEqual([false, true]));
    await settled(host);
    const input = host.querySelector('sp-input')!.shadowRoot!.querySelector('input')!;
    await userEvent.type(input, 'Thanks');
    await userEvent.click(triggersOf(host)[1]);
    await waitFor(() => expect(expanded(host)).toEqual([false, false]));
    await settled(host);
    await userEvent.click(triggersOf(host)[1]);
    await waitFor(() => expect(expanded(host)).toEqual([false, true]));
    await expect(input.value).toBe('Thanks');
  },
};

export const Carriers: Story = {
  render: () => html`<sp-accordion variant="separated">
    <sp-accordion-item id="plan" heading="Plan and billing" default-open><p style="margin:0">Pro, billed monthly.</p></sp-accordion-item>
    <sp-accordion-item id="seats" heading="Seats" disabled>Eight of ten in use.</sp-accordion-item>
    <sp-accordion-item id="danger" heading="Delete workspace">This cannot be undone.</sp-accordion-item>
  </sp-accordion>`,
  parameters: { docs: { description: { story: '`sp-accordion-item` is a non-rendering data carrier: `id`, `heading`, `disabled` and `default-open` describe the item and its children are the panel content. The accordion projects each carrier into its panel.' } } },
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpAccordion>('sp-accordion')!;
    await ready(host);
    await expect(triggersOf(host).map(t => t.textContent?.trim())).toEqual(['Plan and billing', 'Seats', 'Delete workspace']);
    await expect(expanded(host)).toEqual([true, false, false]);
    await expect(host.querySelector('#plan')!.getAttribute('slot')).toBe('panel-plan');
    await expect(triggersOf(host)[1].getAttribute('aria-disabled')).toBe('true');
    await userEvent.click(triggersOf(host)[2]);
    await waitFor(() => expect(expanded(host)).toEqual([false, false, true]));
    await waitFor(() => expect(host.querySelector('#danger')!.getBoundingClientRect().height).toBeGreaterThan(0));
    // Carriers added later join the accordion.
    const added = document.createElement('sp-accordion-item');
    added.id = 'extra'; added.heading = 'Added later'; added.textContent = 'Late panel';
    host.append(added);
    await waitFor(() => expect(triggersOf(host).length).toBe(4));
  },
};

export const Nested: Story = {
  render: () => html`<sp-accordion variant="bordered" heading-level="3" .value=${['settings']} .items=${[{ id: 'profile', title: 'Profile', content: 'Name and photo.' }, { id: 'settings', title: 'Settings' }]}>
    <sp-accordion slot="panel-settings" variant="flush" heading-level="4" type="multiple" .items=${[{ id: 'mail', title: 'Email', content: 'Weekly digest.' }, { id: 'push', title: 'Push', content: 'Mentions only.' }]}></sp-accordion>
  </sp-accordion>`,
  play: async ({ canvasElement }) => {
    const outer = canvasElement.querySelector<SpAccordion>('sp-accordion')!;
    const inner = outer.querySelector<SpAccordion>('sp-accordion')!;
    await ready(outer); await ready(inner);
    triggersOf(inner)[0].focus();
    // Keys inside the nested accordion stay with it.
    await userEvent.keyboard('{ArrowDown}');
    await expect(inner.shadowRoot!.activeElement).toBe(triggersOf(inner)[1]);
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(expanded(inner)).toEqual([false, true]));
    await expect(expanded(outer)).toEqual([false, true]);
    await expect(outer.shadowRoot!.activeElement).toBeNull();
  },
};

export const FindInPage: Story = {
  render: () => html`<sp-accordion variant="flush" hidden-until-found .items=${[{ id: 'fruit', title: 'Which fruit do you stock?', content: 'Apples, pears, mangoes and, in summer, pineapple.' }, { id: 'delivery', title: 'When do you deliver?', content: 'Every weekday morning.' }]}></sp-accordion>`,
  parameters: { docs: { description: { story: 'With `hidden-until-found`, closed panels stay findable by the browser\'s Find command, and a match opens the item.' } } },
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpAccordion>('sp-accordion')!;
    await ready(host);
    await waitFor(() => expect(panelsOf(host)[0].getAttribute('hidden')).toBe('until-found'));
  },
};

export const Styles: Story = { render: () => html`<div style=${stack}>${['Atlas', 'Selene', 'Helios', 'Ares'].map(style => html`<section data-sp-mode-style=${style}><p style="margin:0 0 var(--sp-space-control-gap)">${style}</p><sp-accordion variant="separated" .value=${['shipping']} .items=${faq.slice(0, 2)}></sp-accordion><sp-accordion variant="bordered" .items=${faq.slice(0, 2)} style="margin-block-start:var(--sp-space-control-gap)"></sp-accordion></section>`)}</div>` };
export const Density: Story = {
  render: () => html`<div style=${stack}>${['Relaxed', 'Compact'].map(density => html`<section data-sp-mode-density=${density}><p style="margin:0 0 var(--sp-space-control-gap)">${density}</p><sp-accordion variant="bordered" .value=${['shipping']} .items=${faq}></sp-accordion></section>`)}</div>`,
  play: async ({ canvasElement }) => {
    const [relaxed, compact] = [...canvasElement.querySelectorAll<SpAccordion>('sp-accordion')];
    await ready(relaxed); await ready(compact);
    // Both stay at least the 44px target in either density.
    for (const host of [relaxed, compact]) await expect(triggersOf(host)[0].getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  },
};
export const Directions: Story = {
  render: () => html`<div style=${stack}><sp-accordion dir="rtl" variant="bordered" .value=${['shipping']} .items=${faq.slice(0, 2)}></sp-accordion><sp-accordion dir="ltr" variant="bordered" .value=${['shipping']} .items=${faq.slice(0, 2)}></sp-accordion></div>`,
  play: async ({ canvasElement }) => {
    const [rtl, ltr] = [...canvasElement.querySelectorAll<SpAccordion>('sp-accordion')];
    await ready(rtl); await ready(ltr);
    const chevronSide = (host: SpAccordion) => { const c = host.shadowRoot!.querySelector('.chevron')!.getBoundingClientRect(), b = triggersOf(host)[0].getBoundingClientRect(); return c.left - b.left < b.right - c.right ? 'start-left' : 'start-right'; };
    await expect(chevronSide(ltr)).toBe('start-right');
    await expect(chevronSide(rtl)).toBe('start-left');
  },
};
export const ThemeContract: Story = { render: () => html`<section data-sp-mode-style="Helios" data-sp-mode-primary="Purple" data-sp-mode-color-scheme="Dark" data-sp-mode-contrast="High" data-sp-mode-density="Compact" dir="rtl" style="display:grid;gap:var(--sp-space-stack-gap);padding:var(--sp-space-surface-padding);background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default);max-inline-size:100%;box-sizing:border-box"><p dir="ltr" style="margin:0">Helios · Compact · Dark · High contrast · RTL</p><sp-accordion variant="separated" .value=${['shipping']} .items=${[faq[0], { ...faq[1], disabled: true }]}></sp-accordion><div data-sp-mode-style="Ares" data-sp-mode-density="Relaxed" data-sp-mode-color-scheme="Light" dir="ltr"><sp-accordion variant="bordered" .value=${['shipping']} .items=${faq.slice(0, 2)}></sp-accordion></div></section>` };
