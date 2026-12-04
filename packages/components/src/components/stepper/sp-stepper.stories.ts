import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import './define.js';
import '../button/define.js';
import type { SpStepper, StepItem, StepperLabelPlacement, StepperOrientation, StepperSize } from './define.js';

type Args = {
  current: string;
  orientation: StepperOrientation;
  labelPlacement: StepperLabelPlacement;
  size: StepperSize;
  linear: boolean;
  clickable: boolean;
  compact: boolean;
  onStepChange: (event: Event) => void;
};

const checkout: StepItem[] = [
  { value: 'cart', label: 'Cart' },
  { value: 'shipping', label: 'Shipping' },
  { value: 'payment', label: 'Payment' },
  { value: 'review', label: 'Review' },
];
const onboarding: StepItem[] = [
  { value: 'account', label: 'Create your account', description: 'Your name, work email and a password.' },
  { value: 'verify', label: 'Verify your email', description: 'Enter the six digit code we sent you.' },
  { value: 'workspace', label: 'Set up your workspace', description: 'Name it and choose where its data lives.' },
  { value: 'team', label: 'Invite your team', description: 'Add teammates now, or do it later from Settings.', optional: true },
];

const meta: Meta<Args> = {
  title: 'Components/Stepper',
  component: 'sp-stepper',
  args: { current: 'payment', orientation: 'horizontal', labelPlacement: 'inline', size: 'md', linear: false, clickable: true, compact: false, onStepChange: fn() },
  argTypes: {
    current: { control: 'select', options: ['cart', 'shipping', 'payment', 'review', '4'] },
    orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] },
    labelPlacement: { control: 'inline-radio', options: ['inline', 'below'] },
    size: { control: 'inline-radio', options: ['sm', 'md'] },
    onStepChange: { table: { disable: true } },
  },
  render: a => html`<sp-stepper label="Checkout" .steps=${checkout} current=${a.current} orientation=${a.orientation} label-placement=${a.labelPlacement} size=${a.size} ?linear=${a.linear} ?clickable=${a.clickable} ?compact=${a.compact} @sp-step-change=${a.onStepChange}></sp-stepper>`,
  parameters: {
    layout: 'padded',
    docs: { description: { component: 'A progress indicator and navigator for a flow with ordered steps: onboarding, checkout, a multi-step form or a setup wizard. It renders a `nav` that holds an ordered list, one item per step, with `aria-current="step"` on the current one. Statuses derive from `current` (complete, current, upcoming); `error` and `optional` are set per step. When `clickable`, each reachable step is a native button and a press fires the cancelable `sp-step-change` event, which is how a form validates before it lets the person move. `linear` stops a jump past the first incomplete step. It does not hold the content of a step. ui-sdk has no stepper, so this is plain Lit with the contract ui-sdk describes: ordered list, buttons and `aria-current`.' } },
  },
};
export default meta;
type Story = StoryObj<Args>;

const stack = 'display:grid;gap:var(--sp-space-section-gap);max-inline-size:100%';
const lis = (host: SpStepper) => [...host.shadowRoot!.querySelectorAll<HTMLElement>('li')];
const stepOf = (li: HTMLElement) => li.querySelector<HTMLElement>('.step')!;
const buttons = (host: SpStepper) => [...host.shadowRoot!.querySelectorAll<HTMLButtonElement>('button.step')];
const statuses = (host: SpStepper) => lis(host).map(li => li.dataset.status);
const indicator = (li: HTMLElement) => li.querySelector<HTMLElement>('.indicator')!;
const connector = (li: HTMLElement) => li.querySelector<HTMLElement>('.connector')!;
const labelOf = (li: HTMLElement) => li.querySelector<HTMLElement>('.label')!.textContent!.trim();
const ready = async (host: SpStepper) => { await host.updateComplete; await waitFor(() => expect(lis(host).length).toBeGreaterThan(0)); };
const stepper = (root: HTMLElement, index = 0) => root.querySelectorAll<SpStepper>('sp-stepper')[index];
/** The accessible name of a pressable step, resolved from its aria-labelledby ids. */
const nameOf = (host: SpStepper, step: HTMLElement) => (step.getAttribute('aria-labelledby') ?? '').split(' ').map(id => host.shadowRoot!.getElementById(id)?.textContent ?? '').join(' ').replace(/\s+/g, ' ').trim();

export const Playground: Story = {
  play: async ({ canvasElement, args }) => {
    const host = stepper(canvasElement);
    await ready(host);
    // Statuses derive from `current`, and only the current step carries aria-current.
    await expect(statuses(host)).toEqual(['complete', 'complete', 'current', 'upcoming']);
    await expect(lis(host).map(li => li.getAttribute('aria-current'))).toEqual([null, null, 'step', null]);
    await expect(host.currentIndex).toBe(2);
    // The current step is not a button; the others are.
    await expect(buttons(host)).toHaveLength(3);
    await userEvent.click(buttons(host)[1]);
    await waitFor(() => expect(args.onStepChange).toHaveBeenCalledTimes(1));
    const event = (args.onStepChange as ReturnType<typeof fn>).mock.calls[0][0] as CustomEvent;
    await expect(event.detail).toEqual({ from: 'payment', to: 'shipping', fromIndex: 2, toIndex: 1, reason: 'item-press' });
    await expect(event.bubbles).toBe(true);
    await expect(event.cancelable).toBe(true);
    // The stepper moved itself, so the statuses follow.
    await waitFor(() => expect(statuses(host)).toEqual(['complete', 'current', 'upcoming', 'upcoming']));
    await expect(host.current).toBe('shipping');
    await expect(lis(host).map(li => li.getAttribute('aria-current'))).toEqual([null, 'step', null, null]);
  },
};

export const Orientations: Story = {
  render: () => html`<div style=${stack}>
    <sp-stepper label="Checkout, horizontal" .steps=${checkout} current="shipping"></sp-stepper>
    <sp-stepper label="Checkout, vertical" orientation="vertical" .steps=${checkout} current="shipping"></sp-stepper>
  </div>`,
  play: async ({ canvasElement }) => {
    const [row, column] = [stepper(canvasElement, 0), stepper(canvasElement, 1)];
    await ready(row); await ready(column);
    const rowBoxes = lis(row).map(li => indicator(li).getBoundingClientRect());
    await expect(rowBoxes[1].left).toBeGreaterThan(rowBoxes[0].right);
    await expect(Math.abs(rowBoxes[1].top - rowBoxes[0].top)).toBeLessThan(1.5);
    // A connector joins the indicators and does not touch them.
    const first = lis(row)[0];
    await expect(connector(first).getBoundingClientRect().left).toBeGreaterThanOrEqual(indicator(first).getBoundingClientRect().right);
    await expect(connector(first).getBoundingClientRect().right).toBeLessThanOrEqual(indicator(lis(row)[1]).getBoundingClientRect().left);
    const colBoxes = lis(column).map(li => indicator(li).getBoundingClientRect());
    await expect(colBoxes[1].top).toBeGreaterThan(colBoxes[0].bottom);
    await expect(Math.abs(colBoxes[1].left - colBoxes[0].left)).toBeLessThan(1.5);
    const rail = connector(lis(column)[0]).getBoundingClientRect();
    await expect(rail.height).toBeGreaterThan(0);
    await expect(rail.top).toBeGreaterThanOrEqual(colBoxes[0].bottom);
    await expect(rail.bottom).toBeLessThanOrEqual(colBoxes[1].top);
    // The last step has no connector.
    await expect(lis(column)[3].querySelector('.connector')).toBeNull();
  },
};

const statusSteps: StepItem[] = [
  { value: 'account', label: 'Account' },
  { value: 'profile', label: 'Profile', status: 'error' },
  { value: 'plan', label: 'Plan' },
  { value: 'billing', label: 'Billing', optional: true },
  { value: 'review', label: 'Review' },
];
export const Statuses: Story = {
  render: () => html`<div style=${stack}>
    <sp-stepper label="Setup" orientation="vertical" .steps=${statusSteps} current="plan"></sp-stepper>
    <sp-stepper label="Setup, error on the current step" .steps=${[{ value: 'a', label: 'Account' }, { value: 'b', label: 'Payment', status: 'error' }, { value: 'c', label: 'Review' }]} current="b"></sp-stepper>
  </div>`,
  play: async ({ canvasElement }) => {
    const [list, flat] = [stepper(canvasElement, 0), stepper(canvasElement, 1)];
    await ready(list); await ready(flat);
    // Complete and current derive from `current`; error is explicit.
    await expect(statuses(list)).toEqual(['complete', 'error', 'current', 'upcoming', 'upcoming']);
    const lisList = lis(list);
    // A check, an error glyph and numbers, all decorative.
    await expect(indicator(lisList[0]).querySelector('svg')).toBeTruthy();
    await expect(indicator(lisList[1]).querySelector('svg')).toBeTruthy();
    await expect(indicator(lisList[2]).textContent!.trim()).toBe('3');
    await expect(indicator(lisList[3]).textContent!.trim()).toBe('4');
    for (const li of lisList) await expect(indicator(li).getAttribute('aria-hidden')).toBe('true');
    // The status is exposed as text that is read, not drawn.
    const words = lisList.map(li => li.querySelector('.vh')?.textContent?.trim() ?? '');
    await expect(words).toEqual([', completed', ', has an error', '', ', not started', ', not started']);
    const vh = lisList[0].querySelector<HTMLElement>('.vh')!;
    await expect(vh.getBoundingClientRect().width).toBeLessThanOrEqual(1);
    // Optional is visible text.
    await expect(lisList[3].querySelector('.meta')!.textContent).toBe('Optional');
    await expect(lisList[3].querySelector<HTMLElement>('.meta')!.getBoundingClientRect().width).toBeGreaterThan(10);
    // Complete and error steps use different colors, and the connector after a complete step is filled.
    await expect(getComputedStyle(indicator(lisList[0])).backgroundColor).not.toBe(getComputedStyle(indicator(lisList[1])).backgroundColor);
    await expect(getComputedStyle(indicator(lisList[2])).backgroundColor).not.toBe(getComputedStyle(indicator(lisList[3])).backgroundColor);
    await expect(getComputedStyle(connector(lisList[0])).backgroundColor).not.toBe(getComputedStyle(connector(lisList[3])).backgroundColor);
    // An error on the current step keeps aria-current.
    await expect(statuses(flat)).toEqual(['complete', 'error', 'upcoming']);
    await expect(lis(flat)[1].getAttribute('aria-current')).toBe('step');
  },
};

export const ClickableVsReadOnly: Story = {
  render: () => html`<div style=${stack}>
    <sp-stepper label="Clickable" clickable .steps=${checkout} current="payment"></sp-stepper>
    <sp-stepper label="Read only" .steps=${checkout} current="payment"></sp-stepper>
  </div>`,
  play: async ({ canvasElement }) => {
    const [live, still] = [stepper(canvasElement, 0), stepper(canvasElement, 1)];
    await ready(live); await ready(still);
    await expect(buttons(live)).toHaveLength(3);
    await expect(buttons(still)).toHaveLength(0);
    // The current step is never a button. Its list item holds aria-current.
    await expect(stepOf(lis(live)[2]).localName).toBe('div');
    await expect(lis(still).filter(li => li.getAttribute('aria-current') === 'step')).toHaveLength(1);
    await expect(stepOf(lis(still)[0]).localName).toBe('div');
    // Pressing a read-only step does nothing.
    const seen = fn();
    still.addEventListener('sp-step-change', seen);
    await userEvent.click(stepOf(lis(still)[0]));
    await expect(seen).not.toHaveBeenCalled();
    await expect(still.current).toBe('payment');
    // A pressable step is a real button with a name made of its label and status.
    await expect(buttons(live)[0].type).toBe('button');
    await expect(nameOf(live, buttons(live)[0])).toBe('Cart , completed');
    await expect(nameOf(live, buttons(live)[2])).toBe('Review , not started');
    // The hit area reaches 44px even though the step itself is shorter.
    const box = buttons(live)[0].getBoundingClientRect();
    await expect(box.height).toBeLessThan(44);
    const x = box.left + box.width / 2, y = box.top + box.height / 2 + 21;
    await expect(live.shadowRoot!.elementFromPoint(x, y)).toBe(buttons(live)[0]);
  },
};

export const Keyboard: Story = {
  render: () => html`<sp-stepper label="Checkout" clickable .steps=${checkout} current="payment"></sp-stepper>`,
  play: async ({ canvasElement }) => {
    const host = stepper(canvasElement);
    await ready(host);
    const seen = fn();
    host.addEventListener('sp-step-change', seen);
    host.focus();
    // Every pressable step is a tab stop. There is no roving tabindex and no arrow key model.
    await expect(host.shadowRoot!.activeElement).toBe(buttons(host)[0]);
    await expect(buttons(host).map(b => b.tabIndex)).toEqual([0, 0, 0]);
    await userEvent.keyboard('{ArrowRight}');
    await expect(host.shadowRoot!.activeElement).toBe(buttons(host)[0]);
    await expect(seen).not.toHaveBeenCalled();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(seen).toHaveBeenCalledTimes(1));
    await expect((seen.mock.calls[0][0] as CustomEvent).detail).toMatchObject({ from: 'payment', to: 'cart', reason: 'item-press' });
    await waitFor(() => expect(host.current).toBe('cart'));
    // Space presses the next step, which is no longer the current one.
    buttons(host)[1].focus();
    await userEvent.keyboard(' ');
    await waitFor(() => expect(seen).toHaveBeenCalledTimes(2));
    await expect(host.current).toBe('payment');
    // Tab order across the steps and out of the stepper needs a real Tab key, which user-event cannot send into a
    // shadow root. The Playwright suite covers it.
  },
};

export const Linear: Story = {
  render: () => html`<div style=${stack}>
    <sp-stepper label="Linear" linear clickable .steps=${[{ value: 'a', label: 'Account', status: 'complete' }, { value: 'b', label: 'Plan' }, { value: 'c', label: 'Billing' }, { value: 'd', label: 'Review' }]} current="b"></sp-stepper>
    <sp-stepper label="Linear with an optional step" linear clickable .steps=${[{ value: 'a', label: 'Account' }, { value: 'b', label: 'Profile', optional: true }, { value: 'c', label: 'Plan' }, { value: 'd', label: 'Review' }]} current="b"></sp-stepper>
    <sp-stepper label="Free navigation" clickable .steps=${checkout} current="shipping"></sp-stepper>
  </div>`,
  play: async ({ canvasElement }) => {
    const [strict, optional, free] = [stepper(canvasElement, 0), stepper(canvasElement, 1), stepper(canvasElement, 2)];
    await ready(strict); await ready(optional); await ready(free);
    // Strict: back is open, ahead is locked and says so.
    await expect(buttons(strict).map(b => b.getAttribute('aria-disabled'))).toEqual([null, 'true', 'true']);
    await expect(lis(strict).map(li => li.hasAttribute('data-locked'))).toEqual([false, false, true, true]);
    const seen = fn();
    strict.addEventListener('sp-step-change', seen);
    await userEvent.click(buttons(strict)[2]);
    await userEvent.click(buttons(strict)[1]);
    await expect(seen).not.toHaveBeenCalled();
    await expect(strict.current).toBe('b');
    // A locked step stays in the tab order so it can be found.
    await expect(buttons(strict)[2].tabIndex).toBe(0);
    await expect(nameOf(strict, buttons(strict)[2])).toBe('Review , not started');
    await userEvent.click(buttons(strict)[0]);
    await waitFor(() => expect(seen).toHaveBeenCalledTimes(1));
    await expect(strict.current).toBe('a');
    // Optional: the current step is optional, so the next required step opens but not the one after.
    await expect(buttons(optional).map(b => b.getAttribute('aria-disabled'))).toEqual([null, null, 'true']);
    await expect(lis(optional).map(li => li.hasAttribute('data-locked'))).toEqual([false, false, false, true]);
    // Free navigation reaches any step.
    await expect(buttons(free).map(b => b.getAttribute('aria-disabled'))).toEqual([null, null, null]);
    await userEvent.click(buttons(free)[2]);
    await waitFor(() => expect(free.current).toBe('review'));
  },
};

export const Controlled: Story = {
  render: () => {
    const guard = (event: CustomEvent<{ to: string }>) => {
      if (event.detail.to !== 'cart') return;
      event.preventDefault();
      (event.currentTarget as HTMLElement).parentElement!.querySelector('output')!.value = 'Finish payment before you go back to the cart.';
    };
    return html`<div style=${stack}><sp-stepper label="Checkout" clickable .steps=${checkout} current="payment" @sp-step-change=${guard}></sp-stepper><output aria-live="polite"></output></div>`;
  },
  play: async ({ canvasElement }) => {
    const host = stepper(canvasElement);
    await ready(host);
    await userEvent.click(buttons(host)[0]);
    await waitFor(() => expect(canvasElement.querySelector('output')!.value).toContain('Finish payment'));
    // A canceled change leaves the current step alone.
    await expect(host.current).toBe('payment');
    await expect(statuses(host)).toEqual(['complete', 'complete', 'current', 'upcoming']);
    await userEvent.click(buttons(host)[1]);
    await waitFor(() => expect(host.current).toBe('shipping'));
  },
};

export const LabelPlacement: Story = {
  render: () => html`<div style=${stack}>
    <sp-stepper label="Inline" label-placement="inline" .steps=${checkout} current="shipping"></sp-stepper>
    <sp-stepper label="Below" label-placement="below" .steps=${checkout} current="shipping"></sp-stepper>
    <sp-stepper label="Below with descriptions" label-placement="below" .steps=${[{ value: 'a', label: 'Account', description: 'Name and email' }, { value: 'b', label: 'Workspace', description: 'Name and region' }, { value: 'c', label: 'Team', description: 'Invite people', optional: true }]} current="b"></sp-stepper>
  </div>`,
  play: async ({ canvasElement }) => {
    const [inline, below, described] = [stepper(canvasElement, 0), stepper(canvasElement, 1), stepper(canvasElement, 2)];
    await ready(inline); await ready(below); await ready(described);
    const side = lis(inline)[0];
    await expect(side.querySelector<HTMLElement>('.label')!.getBoundingClientRect().left).toBeGreaterThanOrEqual(indicator(side).getBoundingClientRect().right);
    const under = lis(below)[0];
    await expect(under.querySelector<HTMLElement>('.label')!.getBoundingClientRect().top).toBeGreaterThanOrEqual(indicator(under).getBoundingClientRect().bottom);
    // Below, the columns are equal and each label is centered under its indicator.
    const widths = lis(below).map(li => li.getBoundingClientRect().width);
    await expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(1.5);
    const label = under.querySelector<HTMLElement>('.label')!.getBoundingClientRect(), dot = indicator(under).getBoundingClientRect();
    await expect(Math.abs((label.left + label.width / 2) - (dot.left + dot.width / 2))).toBeLessThan(1.5);
    // The connector runs between the two indicator centers, clear of both.
    const rail = connector(under).getBoundingClientRect(), next = indicator(lis(below)[1]).getBoundingClientRect();
    await expect(rail.left).toBeGreaterThanOrEqual(dot.right);
    await expect(rail.right).toBeLessThanOrEqual(next.left);
    await expect(Math.abs((rail.top + rail.height / 2) - (dot.top + dot.height / 2))).toBeLessThan(1.5);
    await expect(described.shadowRoot!.querySelectorAll('.description')).toHaveLength(3);
  },
};

export const Compact: Story = {
  render: () => html`<div style=${stack}>
    <sp-stepper label="Checkout" compact .steps=${checkout} current="shipping"></sp-stepper>
    <sp-stepper label="Checkout, clickable" compact clickable .steps=${checkout} current="payment"></sp-stepper>
    <sp-stepper label="Pago" compact .steps=${checkout} current="review" .labels=${{ step: 'Paso {current} de {total}', complete: 'completado', upcoming: 'sin empezar' }}></sp-stepper>
  </div>`,
  play: async ({ canvasElement }) => {
    const [plain, live, es] = [stepper(canvasElement, 0), stepper(canvasElement, 1), stepper(canvasElement, 2)];
    await ready(plain); await ready(live); await ready(es);
    const summary = plain.shadowRoot!.querySelector<HTMLElement>('.summary')!;
    await expect(summary.textContent!.replace(/\s+/g, ' ').trim()).toBe('Step 2 of 4Shipping');
    await expect(summary.getBoundingClientRect().width).toBeGreaterThan(0);
    // Every label is still in the list for assistive technology, but none is drawn.
    await expect(lis(plain).map(labelOf)).toEqual(['Cart', 'Shipping', 'Payment', 'Review']);
    for (const li of lis(plain)) await expect(li.querySelector<HTMLElement>('.text')!.getBoundingClientRect().width).toBeLessThanOrEqual(1);
    await expect(lis(plain)[1].getAttribute('aria-current')).toBe('step');
    // The summary repeats what the list says, so it is hidden from assistive technology.
    await expect(summary.getAttribute('aria-hidden')).toBe('true');
    // The indicators sit on one row, joined by connectors.
    const boxes = lis(plain).map(li => indicator(li).getBoundingClientRect());
    await expect(boxes.every(b => Math.abs(b.top - boxes[0].top) < 1.5)).toBe(true);
    await expect(connector(lis(plain)[0]).getBoundingClientRect().width).toBeGreaterThan(8);
    await expect(live.shadowRoot!.querySelector('.summary')!.textContent!.replace(/\s+/g, ' ').trim()).toBe('Step 3 of 4Payment');
    await expect(buttons(live)).toHaveLength(3);
    // Words are replaceable.
    await expect(es.shadowRoot!.querySelector('.summary')!.textContent!.replace(/\s+/g, ' ').trim()).toBe('Paso 4 de 4Review');
    await expect(lis(es)[0].querySelector('.vh')!.textContent).toBe(', completado');
  },
};

export const Sizes: Story = {
  render: () => html`<div style=${stack}>
    <sp-stepper label="Medium" size="md" .steps=${checkout} current="shipping"></sp-stepper>
    <sp-stepper label="Small" size="sm" .steps=${checkout} current="shipping"></sp-stepper>
    <sp-stepper label="Small, vertical" size="sm" orientation="vertical" .steps=${onboarding} current="verify"></sp-stepper>
  </div>`,
  play: async ({ canvasElement }) => {
    const [md, sm] = [stepper(canvasElement, 0), stepper(canvasElement, 1)];
    await ready(md); await ready(sm);
    await expect(indicator(lis(md)[0]).getBoundingClientRect().width).toBeGreaterThan(indicator(lis(sm)[0]).getBoundingClientRect().width);
    await expect(indicator(lis(md)[0]).getBoundingClientRect().height).toBeGreaterThan(indicator(lis(sm)[0]).getBoundingClientRect().height);
  },
};

export const Styles: Story = {
  render: () => html`<div style=${stack}>${['Atlas', 'Selene', 'Helios', 'Ares'].map(style => html`<section data-sp-mode-style=${style} style="display:grid;gap:var(--sp-space-stack-gap)"><span>${style}</span><sp-stepper label=${style} clickable .steps=${checkout} current="shipping"></sp-stepper></section>`)}</div>`,
  play: async ({ canvasElement }) => {
    const radii = [];
    for (const host of canvasElement.querySelectorAll<SpStepper>('sp-stepper')) { await ready(host); radii.push(parseFloat(getComputedStyle(indicator(lis(host)[1])).borderTopLeftRadius)); }
    const [atlas, selene, helios, ares] = radii;
    // Ares is square, Atlas rounds a little, Selene more and Helios is a pill.
    await expect(ares).toBe(0);
    await expect(atlas).toBeGreaterThan(0);
    await expect(selene).toBeGreaterThan(atlas);
    await expect(helios).toBeGreaterThan(selene);
  },
};

export const Density: Story = {
  render: () => html`<div style=${stack}>${['Relaxed', 'Compact'].map(density => html`<section data-sp-mode-density=${density} style="display:grid;gap:var(--sp-space-stack-gap)"><span>${density}</span><sp-stepper label=${density} clickable .steps=${checkout} current="shipping"></sp-stepper><sp-stepper label=${density + ' vertical'} orientation="vertical" .steps=${onboarding} current="verify"></sp-stepper></section>`)}</div>`,
  play: async ({ canvasElement }) => {
    const [relaxed, compact] = [stepper(canvasElement, 0), stepper(canvasElement, 2)];
    await ready(relaxed); await ready(compact);
    await expect(indicator(lis(relaxed)[0]).getBoundingClientRect().width).toBe(32);
    await expect(indicator(lis(compact)[0]).getBoundingClientRect().width).toBe(28);
  },
};

export const Composition: Story = {
  render: () => {
    const move = (event: Event, delta: number) => {
      const root = (event.currentTarget as HTMLElement).closest<HTMLElement>('[data-wizard]')!;
      const host = root.querySelector<SpStepper>('sp-stepper')!;
      const panels = [...root.querySelectorAll<HTMLElement>('[data-panel]')];
      const field = panels[host.currentIndex].querySelector<HTMLInputElement>('input');
      // The form validates, and a failure is shown on the step instead of moving on.
      if (delta > 0 && field && !field.checkValidity()) {
        host.steps = host.steps!.map(step => ({ ...step, status: step.value === host.currentValue ? 'error' : undefined }));
        field.focus();
        return;
      }
      host.steps = host.steps!.map(({ status: _status, ...step }) => step);
      const next = Math.min(Math.max(host.currentIndex + delta, 0), panels.length - 1);
      host.current = host.steps![next].value;
      panels.forEach((panel, i) => { panel.hidden = i !== next; });
      panels[next].focus();
    };
    const panel = (title: string, body: unknown, hidden: boolean) => html`<section data-panel tabindex="-1" ?hidden=${hidden} style="display:grid;gap:var(--sp-space-stack-gap);outline:none"><h3 style="margin:0">${title}</h3>${body}</section>`;
    return html`<div style=${stack}>
      <div data-wizard style="display:grid;gap:var(--sp-space-section-gap)">
        <sp-stepper label="Checkout" .steps=${checkout} current="cart"></sp-stepper>
        ${panel('Your cart', html`<p style="margin:0">2 items, $48.00.</p>`, false)}
        ${panel('Shipping address', html`<label style="display:grid;gap:4px">Street <input name="street" required placeholder="1 Main Street"></label>`, true)}
        ${panel('Payment', html`<label style="display:grid;gap:4px">Card number <input name="card" required inputmode="numeric" placeholder="4242 4242 4242 4242"></label>`, true)}
        ${panel('Review your order', html`<p style="margin:0">Everything looks right. Place your order.</p>`, true)}
        <div style="display:flex;gap:var(--sp-space-control-gap)"><sp-button variant="secondary" data-back @click=${(e: Event) => move(e, -1)}>Back</sp-button><sp-button data-next @click=${(e: Event) => move(e, 1)}>Next</sp-button></div>
      </div>
      <sp-stepper label="Onboarding" orientation="vertical" clickable .steps=${onboarding} current="verify"></sp-stepper>
    </div>`;
  },
  play: async ({ canvasElement }) => {
    const host = stepper(canvasElement, 0);
    await ready(host);
    const next = canvasElement.querySelector<HTMLElement>('[data-next]')!;
    const panels = [...canvasElement.querySelectorAll<HTMLElement>('[data-panel]')];
    await userEvent.click(next);
    await waitFor(() => expect(host.current).toBe('shipping'));
    await expect(panels[1].hidden).toBe(false);
    // An empty required field stops the move and marks the step as an error.
    await userEvent.click(next);
    await waitFor(() => expect(statuses(host)[1]).toBe('error'));
    await expect(host.current).toBe('shipping');
    await expect(lis(host)[1].getAttribute('aria-current')).toBe('step');
    await userEvent.type(panels[1].querySelector('input')!, '1 Main Street');
    await userEvent.click(next);
    await waitFor(() => expect(host.current).toBe('payment'));
    await expect(statuses(host)).toEqual(['complete', 'complete', 'current', 'upcoming']);
    await userEvent.click(canvasElement.querySelector<HTMLElement>('[data-back]')!);
    await waitFor(() => expect(host.current).toBe('shipping'));
    // The vertical onboarding stepper shows its descriptions and marks the optional step.
    const flow = stepper(canvasElement, 1);
    await ready(flow);
    await expect(flow.shadowRoot!.querySelectorAll('.description')).toHaveLength(4);
    await expect(lis(flow)[3].querySelector('.meta')!.textContent).toBe('Optional');
    await expect(buttons(flow).map(b => b.getAttribute('aria-describedby'))).toHaveLength(3);
    const described = buttons(flow)[0].getAttribute('aria-describedby')!;
    await expect(flow.shadowRoot!.getElementById(described)!.textContent).toContain('work email');
  },
};

export const ChildSteps: Story = {
  render: () => html`<sp-stepper label="Setup" clickable current="1">
    <sp-step value="account" label="Account">Account form</sp-step>
    <sp-step value="plan" label="Plan" description="Pick a plan">Plan form</sp-step>
    <sp-step value="team" label="Team" optional>Team form</sp-step>
  </sp-stepper>`,
  play: async ({ canvasElement }) => {
    const host = stepper(canvasElement);
    await ready(host);
    // The carriers are read and never drawn. Their text is not in the page.
    await expect(lis(host).map(labelOf)).toEqual(['Account', 'Plan', 'Team']);
    for (const child of canvasElement.querySelectorAll('sp-step')) { const box = child.getBoundingClientRect(); await expect(box.width + box.height).toBe(0); }
    await expect(host.shadowRoot!.querySelector('slot')).toBeNull();
    // `current` accepts an index when no value matches.
    await expect(statuses(host)).toEqual(['complete', 'current', 'upcoming']);
    await expect(host.currentValue).toBe('plan');
    // The carrier is live: a changed attribute updates the stepper.
    canvasElement.querySelector('sp-step[value="team"]')!.setAttribute('status', 'error');
    await waitFor(() => expect(statuses(host)).toEqual(['complete', 'current', 'error']));
    // A finished flow: an index past the last step completes every step and removes aria-current.
    host.current = 3;
    await waitFor(() => expect(statuses(host)).toEqual(['complete', 'complete', 'error']));
    await expect(lis(host).some(li => li.hasAttribute('aria-current'))).toBe(false);
  },
};

export const Aria: Story = {
  render: () => html`<sp-stepper label="Account setup" clickable .steps=${statusSteps} current="plan"></sp-stepper>`,
  play: async ({ canvasElement }) => {
    const host = stepper(canvasElement);
    await ready(host);
    const nav = host.shadowRoot!.querySelector('nav')!;
    await expect(nav.getAttribute('aria-label')).toBe('Account setup');
    const list = nav.querySelector('ol')!;
    await expect(list.children).toHaveLength(5);
    await expect([...list.children].every(child => child.localName === 'li')).toBe(true);
    await expect(lis(host).filter(li => li.getAttribute('aria-current') === 'step').map(labelOf)).toEqual(['Plan']);
    await expect(buttons(host).map(b => nameOf(host, b))).toEqual(['Account , completed', 'Profile , has an error', 'Billing , not started Optional', 'Review , not started']);
    await expect(host.shadowRoot!.querySelector('.connector')!.getAttribute('aria-hidden')).toBe('true');
  },
};

export const RTL: Story = {
  render: () => html`<div dir="rtl" style=${stack}>
    <sp-stepper label="الدفع" clickable .steps=${checkout} current="shipping"></sp-stepper>
    <sp-stepper label="Below" label-placement="below" .steps=${checkout} current="shipping"></sp-stepper>
    <sp-stepper label="Vertical" orientation="vertical" .steps=${onboarding} current="verify"></sp-stepper>
    <sp-stepper label="Compact" compact .steps=${checkout} current="shipping"></sp-stepper>
  </div>`,
  play: async ({ canvasElement }) => {
    const [row, below, column] = [stepper(canvasElement, 0), stepper(canvasElement, 1), stepper(canvasElement, 2)];
    await ready(row); await ready(below); await ready(column);
    // The first step is at the right and the flow runs to the left.
    const boxes = lis(row).map(li => indicator(li).getBoundingClientRect());
    await expect(boxes[1].left).toBeLessThan(boxes[0].left);
    const rail = connector(lis(row)[0]).getBoundingClientRect();
    await expect(rail.right).toBeLessThanOrEqual(boxes[0].left);
    await expect(rail.left).toBeGreaterThanOrEqual(boxes[1].right);
    const under = lis(below).map(li => indicator(li).getBoundingClientRect());
    const gap = connector(lis(below)[0]).getBoundingClientRect();
    await expect(gap.right).toBeLessThanOrEqual(under[0].left);
    await expect(gap.left).toBeGreaterThanOrEqual(under[1].right);
    // Vertical: the indicator column and its connector sit at the right edge.
    const dot = indicator(lis(column)[0]).getBoundingClientRect(), line = connector(lis(column)[0]).getBoundingClientRect();
    await expect(Math.abs((line.left + line.width / 2) - (dot.left + dot.width / 2))).toBeLessThan(1.5);
    await expect(labelOf(lis(column)[0])).toBe('Create your account');
    const text = lis(column)[0].querySelector<HTMLElement>('.label')!.getBoundingClientRect();
    await expect(text.right).toBeLessThanOrEqual(dot.left);
  },
};

export const NarrowViewport: Story = {
  render: () => html`<div style="inline-size:320px;max-inline-size:100%;display:grid;gap:var(--sp-space-section-gap);border:1px dashed currentColor;padding:var(--sp-space-surface-padding);box-sizing:border-box">
    <sp-stepper label="Checkout, compact" compact clickable .steps=${checkout} current="payment"></sp-stepper>
    <sp-stepper label="Onboarding, vertical" orientation="vertical" clickable .steps=${onboarding} current="verify"></sp-stepper>
    <sp-stepper label="Long labels, compact" compact .steps=${[{ value: 'a', label: 'Confirm your billing address and tax details' }, { value: 'b', label: 'Choose a plan' }, { value: 'c', label: 'Review' }]} current="a"></sp-stepper>
  </div>`,
  play: async ({ canvasElement }) => {
    const hosts = [...canvasElement.querySelectorAll<SpStepper>('sp-stepper')];
    for (const host of hosts) await ready(host);
    const frame = canvasElement.firstElementChild!.firstElementChild!.getBoundingClientRect();
    for (const host of hosts) {
      await expect(host.scrollWidth).toBeLessThanOrEqual(host.clientWidth + 1);
      const box = host.getBoundingClientRect();
      await expect(box.right).toBeLessThanOrEqual(frame.right + 1);
    }
    // Compact fits four indicators at 320px; the long label wraps in the summary instead of widening the row.
    await expect(lis(hosts[0]).length).toBe(4);
    await expect(hosts[2].shadowRoot!.querySelector<HTMLElement>('.summary')!.getBoundingClientRect().right).toBeLessThanOrEqual(frame.right + 1);
  },
};

export const ThemeContract: Story = {
  render: () => html`<section data-sp-mode-style="Helios" data-sp-mode-primary="Purple" data-sp-mode-color-scheme="Dark" data-sp-mode-contrast="High" data-sp-mode-density="Compact" dir="rtl" style="display:grid;gap:var(--sp-space-section-gap);padding:var(--sp-space-surface-padding);background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default);max-inline-size:100%;box-sizing:border-box">
    <p dir="ltr" style="margin:0">Helios · Compact · Dark · High contrast · RTL</p>
    <sp-stepper label="Horizontal" clickable linear .steps=${statusSteps} current="plan"></sp-stepper>
    <sp-stepper label="Vertical" orientation="vertical" clickable .steps=${onboarding} current="verify"></sp-stepper>
    <sp-stepper label="Compact" compact .steps=${checkout} current="shipping"></sp-stepper>
    <div dir="ltr" data-sp-mode-style="Ares" data-sp-mode-density="Relaxed" data-sp-mode-color-scheme="Light" style="background:var(--sp-color-surface-default);padding:var(--sp-space-surface-padding)"><sp-stepper label="Nested" label-placement="below" .steps=${checkout} current="shipping"></sp-stepper></div>
  </section>`,
  play: async ({ canvasElement }) => {
    const [dark, , , nested] = [...canvasElement.querySelectorAll<SpStepper>('sp-stepper')];
    await ready(dark); await ready(nested);
    // Nested modes resolve independently: Ares is square, Helios is a pill, and the density differs.
    await expect(parseFloat(getComputedStyle(indicator(lis(dark)[0])).borderTopLeftRadius)).toBeGreaterThan(0);
    await expect(parseFloat(getComputedStyle(indicator(lis(nested)[0])).borderTopLeftRadius)).toBe(0);
    await expect(indicator(lis(nested)[0]).getBoundingClientRect().width).toBe(32);
    await expect(indicator(lis(dark)[0]).getBoundingClientRect().width).toBe(28);
    // RTL: the first step is at the right.
    await expect(indicator(lis(dark)[1]).getBoundingClientRect().left).toBeLessThan(indicator(lis(dark)[0]).getBoundingClientRect().left);
  },
};
