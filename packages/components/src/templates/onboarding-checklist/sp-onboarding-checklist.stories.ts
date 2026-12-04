import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import './define.js';
import type { OnboardingStep, SpOnboardingChecklist } from './sp-onboarding-checklist.js';

type Args = { heading: string; description: string; variant: 'default' | 'compact'; dismissible: boolean; animate: boolean; onChange: (e: Event) => void; onAction: (e: Event) => void; onComplete: (e: Event) => void; onDismiss: (e: Event) => void };

const steps = (done = 2): OnboardingStep[] => [
  { id: 'workspace', title: 'Create your workspace', description: 'Name the workspace and choose its default region.', action: 'Open settings', estimate: '1 min' },
  { id: 'invite', title: 'Invite your team', description: 'Teammates get access to every shared project once they accept.', action: 'Invite people', estimate: '2 min' },
  { id: 'project', title: 'Start your first project', description: 'Projects group tasks, files and reports for one goal.', action: 'New project', estimate: '3 min' },
  { id: 'integrations', title: 'Connect an integration', description: 'Sync issues and calendars from the tools you already use.', action: 'Browse integrations', estimate: '2 min' },
  { id: 'billing', title: 'Add a billing method', description: 'Keep projects running after the trial ends.', action: 'Add card', estimate: '1 min' },
].map((s, i) => ({ ...s, done: i < done }));


const meta: Meta<Args> = {
  title: 'Templates/Onboarding Checklist',
  component: 'sp-onboarding-checklist',
  args: { heading: 'Get started', description: 'Finish setup to get the most out of your workspace.', variant: 'default', dismissible: true, animate: false, onChange: fn(), onAction: fn(), onComplete: fn(), onDismiss: fn() },
  argTypes: { variant: { options: ['default', 'compact'], control: 'inline-radio' }, onChange: { table: { disable: true } }, onAction: { table: { disable: true } }, onComplete: { table: { disable: true } }, onDismiss: { table: { disable: true } } },
  render: a => html`<div style="max-inline-size:${a.variant === 'compact' ? '20rem' : '32rem'}"><sp-onboarding-checklist heading=${a.heading} description=${a.description} variant=${a.variant} ?dismissible=${a.dismissible} ?animate=${a.animate} .steps=${steps()}
    @sp-onboarding-checklist-change=${a.onChange} @sp-onboarding-checklist-action=${a.onAction} @sp-onboarding-checklist-complete=${a.onComplete} @sp-onboarding-checklist-dismiss=${a.onDismiss}></sp-onboarding-checklist></div>`,
  parameters: {
    layout: 'padded',
    docs: { description: { component: 'A "Get started" card for general SaaS setup. A progress ring (a bar when compact) reads "3 of 5 done". Each step has a check (System selection role) that draws in, strikes and mutes the title and advances the progress; the next open step expands. The list collapses, the card dismisses (collapse and fade), and the last completion plays a short celebration. With `animate`, the header and rows enter staggered. Keyboard changes are instant; reduced motion keeps only fades.' } },
  },
};
export default meta;
type Story = StoryObj<Args>;

const host = (root: HTMLElement) => root.querySelector<SpOnboardingChecklist>('sp-onboarding-checklist')!;
const sr = (el: SpOnboardingChecklist) => el.shadowRoot!;
const stack = 'display:grid;gap:var(--sp-density-space-4);max-inline-size:100%;min-inline-size:0';

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    await expect(sr(el).querySelector('.summary')!.textContent).toBe('2 of 5 done');
    // The first open step is expanded.
    await expect(sr(el).querySelector('.step[data-open] .title')!.textContent).toBe('Start your first project');
    const checks = [...sr(el).querySelectorAll<HTMLButtonElement>('.check')];
    await userEvent.click(checks[2]);
    await expect(args.onChange).toHaveBeenCalledTimes(1);
    await expect(el.steps[2].done).toBe(true);
    await expect(checks[2].getAttribute('aria-checked')).toBe('true');
    await expect(sr(el).querySelector('.summary')!.textContent).toBe('3 of 5 done');
    await expect(sr(el).querySelector('.step[data-open] .title')!.textContent).toBe('Connect an integration');
    // The action reports its step.
    await userEvent.click(sr(el).querySelector<HTMLElement>('.step[data-open] sp-button')!);
    await expect(args.onAction).toHaveBeenCalledTimes(1);
    // Expanding another step from its title.
    await userEvent.click(sr(el).querySelectorAll<HTMLElement>('.step-toggle')[0]);
    await expect(sr(el).querySelector('.step[data-open] .title')!.textContent).toBe('Create your workspace');
  },
};

export const Compact: Story = {
  args: { variant: 'compact', heading: 'Setup', description: '' },
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    await expect(sr(el).querySelector('sp-progress')!.getAttribute('shape')).toBe('linear');
    await expect(sr(el).querySelector('.summary')!.textContent).toBe('2 of 5 done');
  },
};

export const Completed: Story = {
  render: a => html`<div style="max-inline-size:32rem"><sp-onboarding-checklist heading="Get started" dismissible .steps=${steps(5)} @sp-onboarding-checklist-dismiss=${a.onDismiss}></sp-onboarding-checklist></div>`,
  play: async ({ canvasElement, args }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    await expect(sr(el).querySelector('.complete')!.hasAttribute('data-open')).toBe(true);
    await expect(sr(el).querySelector('.card')!.hasAttribute('data-celebrate')).toBe(false);
    await userEvent.click(sr(el).querySelector<HTMLElement>('.dismiss')!);
    await expect(args.onDismiss).toHaveBeenCalledTimes(1);
    await expect(el.dismissed).toBe(true);
  },
};

/** Completing the last step plays the celebration and fires `sp-onboarding-checklist-complete`. */
export const FinishSetup: Story = {
  render: a => html`<div style="max-inline-size:32rem"><sp-onboarding-checklist heading="Get started" .steps=${steps(4)} @sp-onboarding-checklist-complete=${a.onComplete}></sp-onboarding-checklist></div>`,
  play: async ({ canvasElement, args }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    await userEvent.click(sr(el).querySelectorAll<HTMLElement>('.check')[4]);
    await expect(args.onComplete).toHaveBeenCalledTimes(1);
    await expect(sr(el).querySelector('.complete')!.hasAttribute('data-open')).toBe(true);
    await expect(sr(el).querySelector('.card')!.hasAttribute('data-celebrate')).toBe(true);
  },
};

export const Collapse: Story = {
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    const collapse = sr(el).querySelector<HTMLElement>('.collapse')!;
    collapse.focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(el.collapsed).toBe(true));
    await expect(sr(el).querySelector('.body-inner')!.hasAttribute('inert')).toBe(true);
    await expect(collapse.getAttribute('aria-expanded')).toBe('false');
  },
};

export const Entrance: Story = { args: { animate: true } };

export const Styles: Story = {
  render: () => html`<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,20rem),1fr));gap:var(--sp-density-space-4)">${['Atlas', 'Selene', 'Helios', 'Ares'].map(style => html`<section data-sp-mode-style=${style} style=${stack}><strong>${style}</strong><sp-onboarding-checklist heading="Get started" dismissible .steps=${steps(2)}></sp-onboarding-checklist></section>`)}</div>`,
};

export const Dark: Story = {
  render: () => html`<section data-sp-mode-color-scheme="Dark" style="${stack};padding:var(--sp-density-space-6);background:var(--sp-color-background-default);color:var(--sp-color-foreground-default)"><sp-onboarding-checklist heading="Get started" dismissible .steps=${steps(3)}></sp-onboarding-checklist><div style="max-inline-size:20rem"><sp-onboarding-checklist variant="compact" heading="Setup" .steps=${steps(1)}></sp-onboarding-checklist></div></section>`,
};

export const Density: Story = {
  render: () => html`<div style=${stack}>${['Relaxed', 'Compact'].map(density => html`<section data-sp-mode-density=${density} style=${stack}><strong>${density}</strong><sp-onboarding-checklist heading="Get started" .steps=${steps(2)}></sp-onboarding-checklist></section>`)}</div>`,
};

export const RTL: Story = {
  render: () => html`<section dir="rtl" style=${stack}><sp-onboarding-checklist heading="ابدأ" description="أكمل الإعداد" dismissible .steps=${[
    { id: 'a', title: 'أنشئ مساحة العمل', description: 'اختر اسمًا ومنطقة.', action: 'افتح الإعدادات', estimate: '1 د', done: true },
    { id: 'b', title: 'ادعُ فريقك', description: 'يحصل الزملاء على الوصول.', action: 'ادعُ', estimate: '2 د' },
    { id: 'c', title: 'ابدأ مشروعك الأول', estimate: '3 د' },
  ]}></sp-onboarding-checklist><div style="max-inline-size:20rem"><sp-onboarding-checklist variant="compact" heading="الإعداد" .steps=${steps(2)}></sp-onboarding-checklist></div></section>`,
};
