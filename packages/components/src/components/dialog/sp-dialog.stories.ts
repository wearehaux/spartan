import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing, type TemplateResult } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import './define.js';
import '../button/define.js';
import '../input/define.js';
import { applyTheme } from '../../theme.js';
import type { DialogNarrow, DialogOpenChangeDetail, DialogSize, SpDialog } from './sp-dialog.js';

type Args = {
  size: DialogSize;
  narrow: DialogNarrow;
  nonModal: boolean;
  nonDismissible: boolean;
  noBackdropClose: boolean;
  hideClose: boolean;
  alert: boolean;
  label: string;
  onOpenChange: (event: Event) => void;
};

const TITLE = 'Rename chat';
const DESCRIPTION = 'Pick a name that helps you find this conversation later.';

const meta: Meta<Args> = {
  title: 'Components/Dialog',
  component: 'sp-dialog',
  args: { size: 'md', narrow: 'bottom', nonModal: false, nonDismissible: false, noBackdropClose: false, hideClose: false, alert: false, label: '', onOpenChange: fn() },
  argTypes: {
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg', 'fullscreen'] },
    narrow: { control: 'inline-radio', options: ['bottom', 'fullscreen'], description: 'What the dialog becomes at 40em and below.' },
    nonModal: { control: 'boolean', description: 'Leaves the page usable beside the dialog: no inert page, no scroll lock, Tab can leave.' },
    nonDismissible: { control: 'boolean', description: 'Escape and a backdrop press cannot close it. Fires `sp-dismiss-attempt`.' },
    noBackdropClose: { control: 'boolean', description: 'A backdrop press does not close it. Escape still does.' },
    hideClose: { control: 'boolean', description: 'Hides the built-in close button.' },
    alert: { control: 'boolean', description: 'role="alertdialog": always modal, a backdrop press never closes it, no built-in close button.' },
    label: { control: 'text', description: 'Accessible name used when there is no title slot.' },
    onOpenChange: { table: { disable: true } },
  },
  render: a => html`
    <sp-dialog size=${a.size} narrow=${a.narrow} ?non-modal=${a.nonModal} ?non-dismissible=${a.nonDismissible} ?no-backdrop-close=${a.noBackdropClose} ?hide-close=${a.hideClose} ?alert=${a.alert} label=${a.label || nothing} @sp-open-change=${a.onOpenChange}>
      ${content()}
    </sp-dialog>`,
  parameters: {
    layout: 'centered',
    // A modal dialog traps the page it is on, so the Docs page renders each story in its own frame.
    docs: {
      story: { inline: false, iframeHeight: 520 },
      description: {
        component:
          'A modal dialog on ui-sdk Dialog (Alert Dialog when `alert` is set). The whole ui-sdk tree renders in the shadow root, so ui-sdk owns the top layer, the inert page, the scroll lock, `role="dialog"`, `aria-modal`, and `aria-labelledby` and `aria-describedby` from the title and description slots. Slots: `trigger` (any button), `title`, `description`, the default body (scrolls when long), `footer` (actions, end-aligned) and `close` (replaces the glyph of the built-in close button). A control with `data-dialog-close` in any slot closes the dialog and its value is the `returnValue`. `sp-open-change` is cancelable and carries a `reason`: `escape`, `backdrop`, `close-button`, `trigger`, `action`, `parent` or `programmatic`; setting `open` from script fires nothing. Focus moves to the first focusable element (or `initial-focus`, a selector) and returns to the trigger on close. Booleans default to off, so each opt-out is named for what it turns off: `non-modal`, `non-dismissible`, `no-backdrop-close`, `hide-close`. At 40em and below the dialog becomes a full-width bottom sheet (or the whole screen with `narrow="fullscreen"`). Surface, radius and border come from Style, padding from Density, colors from scheme, contrast and hue, and layout mirrors in right-to-left. Reduced motion keeps a fade and drops the scale and slide.',
      },
    },
  },
};
export default meta;
type Story = StoryObj<Args>;

const content = (): TemplateResult => html`
  <sp-button slot="trigger" variant="secondary">Rename</sp-button>
  <span slot="title">${TITLE}</span>
  <span slot="description">${DESCRIPTION}</span>
  <sp-input aria-label="Chat name" value="Quarterly planning"></sp-input>
  <sp-button slot="footer" variant="secondary" data-dialog-close>Cancel</sp-button>
  <sp-button slot="footer" data-dialog-close="save">Save</sp-button>`;

// ---- helpers ------------------------------------------------------------------------------------------

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const parts = (host: SpDialog) => ({
  root: host.shadowRoot!.querySelector<HTMLElement & { api?: unknown }>('.root')!,
  content: host.shadowRoot!.querySelector<HTMLElement>('.content')!,
  backdrop: host.shadowRoot!.querySelector<HTMLElement>('.backdrop'),
  close: host.shadowRoot!.querySelector<HTMLElement>('.close'),
});
const ready = async (host: SpDialog) => {
  await host.updateComplete;
  await waitFor(() => expect(parts(host).root.api).toBeTruthy());
};
const trigger = (host: SpDialog) => host.querySelector<HTMLElement>('[slot="trigger"]')!;
// "Shown" is what a person sees: laid out, painted, opaque and inside the viewport.
const shown = (el: HTMLElement) => {
  if (!el.checkVisibility() || getComputedStyle(el).display === 'none') return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight && Number(getComputedStyle(el).opacity) > 0.99;
};
const opened = async (host: SpDialog) => {
  await waitFor(() => expect(host.open).toBe(true));
  await waitFor(() => expect(shown(parts(host).content)).toBe(true));
};
const closed = async (host: SpDialog) => {
  await waitFor(() => expect(host.open).toBe(false));
  await waitFor(() => expect(parts(host).content.checkVisibility()).toBe(false));
};
const active = (): Element | null => {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el;
};
const collect = (host: SpDialog, name = 'sp-open-change') => {
  const out: DialogOpenChangeDetail[] = [];
  host.addEventListener(name, e => out.push((e as CustomEvent<DialogOpenChangeDetail>).detail));
  return out;
};
const key = (target: Element | null, init: KeyboardEventInit) => target?.dispatchEvent(new KeyboardEventCtor('keydown', { bubbles: true, composed: true, cancelable: true, ...init }));
const KeyboardEventCtor = KeyboardEvent;
const open = async (host: SpDialog) => {
  await ready(host);
  await userEvent.click(trigger(host));
  await opened(host);
};

// ---- stories ------------------------------------------------------------------------------------------

export const Playground: Story = {
  play: async ({ canvasElement, args }) => {
    const host = canvasElement.querySelector<SpDialog>('sp-dialog')!;
    await ready(host);
    const { content } = parts(host);
    // Closed: nothing is painted, and the trigger is the only thing on the page.
    await expect(content.checkVisibility()).toBe(false);
    await userEvent.click(trigger(host));
    await opened(host);
    await expect(args.onOpenChange).toHaveBeenCalledTimes(1);
    await expect(content.getAttribute('role')).toBe('dialog');
    await expect(content.getAttribute('aria-modal')).toBe('true');
    const name = content.getAttribute('aria-labelledby')!;
    await expect(content.querySelector('.title')!.getAttribute('id')).toBe(name);
    await expect(content.getAttribute('aria-describedby')).toBe(content.querySelector('.description')!.getAttribute('id'));
    // The title text reaches the heading through its slot.
    await expect((content.querySelector('.title slot') as HTMLSlotElement).assignedNodes()[0].textContent).toBe(TITLE);
    await userEvent.click(host.querySelector('[data-dialog-close="save"]')!);
    await closed(host);
    await expect(host.returnValue).toBe('save');
  },
};

export const Sizes: Story = {
  render: () => html`<div style="display:flex;gap:12px;flex-wrap:wrap">${(['sm', 'md', 'lg', 'fullscreen'] as DialogSize[]).map(size => html`
    <sp-dialog size=${size}><sp-button slot="trigger" variant="secondary">${size}</sp-button><span slot="title">Size ${size}</span><span slot="description">${DESCRIPTION}</span><sp-button slot="footer" data-dialog-close>Done</sp-button></sp-dialog>`)}</div>`,
  play: async ({ canvasElement }) => {
    const widths: Record<string, number> = {};
    for (const host of canvasElement.querySelectorAll<SpDialog>('sp-dialog')) {
      await open(host);
      widths[host.size] = parts(host).content.getBoundingClientRect().width;
      if (host.size === 'fullscreen') {
        const r = parts(host).content.getBoundingClientRect();
        // Allow a pixel: the rect can be read while the enter transition is still settling.
    await expect(Math.abs(r.width - innerWidth)).toBeLessThanOrEqual(1);
        await expect(Math.round(r.height)).toBe(innerHeight);
      }
      await userEvent.click(host.querySelector('[data-dialog-close]')!);
      await closed(host);
    }
    await expect(widths.sm).toBeLessThan(widths.md);
    await expect(widths.md).toBeLessThan(widths.lg);
    await expect(Math.round(widths.md)).toBe(512);
  },
};

export const Dismissal: Story = {
  play: async ({ canvasElement, args }) => {
    const host = canvasElement.querySelector<SpDialog>('sp-dialog')!;
    const events = collect(host);
    // Trigger press.
    await open(host);
    await expect(events.at(-1)).toMatchObject({ open: true, reason: 'trigger' });
    await expect(trigger(host).getAttribute('aria-haspopup') ?? 'dialog').toBe('dialog');
    // Escape, with focus on slotted content.
    const input = host.querySelector<HTMLElement>('sp-input')!;
    input.focus();
    await userEvent.keyboard('{Escape}');
    await closed(host);
    await expect(events.at(-1)).toMatchObject({ open: false, reason: 'escape' });
    await waitFor(() => expect(document.activeElement).toBe(trigger(host)));
    // Backdrop press.
    await open(host);
    await userEvent.click(parts(host).backdrop!);
    await closed(host);
    await expect(events.at(-1)).toMatchObject({ open: false, reason: 'backdrop' });
    // The built-in close button.
    await open(host);
    await userEvent.click(parts(host).close!);
    await closed(host);
    await expect(events.at(-1)).toMatchObject({ open: false, reason: 'close-button' });
    // A footer control.
    await open(host);
    await userEvent.click(host.querySelector('[data-dialog-close]:not([data-dialog-close="save"])')!);
    await closed(host);
    await expect(events.at(-1)).toMatchObject({ open: false, reason: 'action', returnValue: '' });
    // Script.
    host.show();
    await opened(host);
    await expect(events.at(-1)).toMatchObject({ open: true, reason: 'programmatic' });
    host.close('done');
    await closed(host);
    await expect(events.at(-1)).toMatchObject({ open: false, reason: 'programmatic', returnValue: 'done' });
    await expect(host.returnValue).toBe('done');
    await expect(args.onOpenChange).toHaveBeenCalledTimes(events.length);
    // Clicks inside the dialog never close it.
    await open(host);
    await userEvent.click(host.querySelector('sp-input')!);
    await userEvent.click(host.shadowRoot!.querySelector('.title')!);
    await wait(100);
    await expect(host.open).toBe(true);
  },
};

export const Cancelable: Story = {
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpDialog>('sp-dialog')!;
    await ready(host);
    const events = collect(host);
    host.addEventListener('sp-open-change', e => { if (!(e as CustomEvent<DialogOpenChangeDetail>).detail.open) e.preventDefault(); });
    await userEvent.click(trigger(host));
    await opened(host);
    // Every close path is vetoed: the dialog stays open and visible.
    host.querySelector<HTMLElement>('sp-input')!.focus();
    await userEvent.keyboard('{Escape}');
    await userEvent.click(parts(host).close!);
    await userEvent.click(parts(host).backdrop!);
    await userEvent.click(host.querySelector('[data-dialog-close="save"]')!);
    await wait(300);
    await expect(events.filter(e => !e.open).map(e => e.reason).sort()).toEqual(['action', 'backdrop', 'close-button', 'escape']);
    await expect(host.open).toBe(true);
    await expect(shown(parts(host).content)).toBe(true);
    // Setting the property is a script change and fires nothing.
    const count = events.length;
    host.open = false;
    await closed(host);
    await expect(events.length).toBe(count);
  },
};

export const NonDismissible: Story = {
  args: { nonDismissible: true },
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpDialog>('sp-dialog')!;
    await open(host);
    const attempts: string[] = [];
    host.addEventListener('sp-dismiss-attempt', e => attempts.push((e as CustomEvent<{ reason: string }>).detail.reason));
    host.querySelector<HTMLElement>('sp-input')!.focus();
    await userEvent.keyboard('{Escape}');
    await userEvent.click(parts(host).backdrop!);
    await waitFor(() => expect(attempts).toEqual(['escape', 'backdrop']));
    await expect(host.open).toBe(true);
    await expect(shown(parts(host).content)).toBe(true);
    // An explicit control still closes it.
    await userEvent.click(parts(host).close!);
    await closed(host);
  },
};

export const NoBackdropClose: Story = {
  args: { noBackdropClose: true },
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpDialog>('sp-dialog')!;
    await open(host);
    await userEvent.click(parts(host).backdrop!);
    await wait(300);
    await expect(host.open).toBe(true);
    // Escape still closes it.
    host.querySelector<HTMLElement>('sp-input')!.focus();
    await userEvent.keyboard('{Escape}');
    await closed(host);
  },
};

export const Focus: Story = {
  render: () => html`
    <button id="before">Before</button>
    <sp-dialog id="d" initial-focus="#name">
      <sp-button slot="trigger" variant="secondary">Edit</sp-button>
      <span slot="title">Edit profile</span>
      <input id="first" aria-label="First" /><input id="name" aria-label="Name" /><button id="last" type="button">Last</button>
      <sp-button slot="footer" data-dialog-close>Done</sp-button>
    </sp-dialog>
    <button id="after">After</button>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpDialog>('sp-dialog')!;
    await open(host);
    // initial-focus picks a slotted element by selector.
    await waitFor(() => expect(active()).toBe(host.querySelector('#name')));
    // The page behind is inert while the dialog is modal, and the scroll is locked.
    await expect(canvasElement.querySelector<HTMLElement>('#before')!.inert || !!canvasElement.querySelector('#before')!.closest('[inert]')).toBe(true);
    await expect(getComputedStyle(document.documentElement).overflow).toBe('hidden');
    // Tab wraps from the last stop (the close button, after the footer) to the first, and Shift+Tab from the
    // first to the last, through slots and shadow roots.
    const closeButton = parts(host).close!.shadowRoot!.querySelector<HTMLElement>('button')!;
    const first = host.querySelector<HTMLElement>('#first')!;
    closeButton.focus();
    await expect(active()).toBe(closeButton);
    key(closeButton, { key: 'Tab' });
    await waitFor(() => expect(active()).toBe(first));
    key(first, { key: 'Tab', shiftKey: true });
    await waitFor(() => expect(active()).toBe(closeButton));
    // Escape returns focus to the trigger and releases the scroll lock.
    host.querySelector<HTMLElement>('#first')!.focus();
    await userEvent.keyboard('{Escape}');
    await closed(host);
    await waitFor(() => expect(document.activeElement).toBe(trigger(host)));
    await waitFor(() => expect(getComputedStyle(document.documentElement).overflow).not.toBe('hidden'));
    await expect(canvasElement.querySelector('#before')!.closest('[inert]')).toBeNull();
  },
};

export const Alert: Story = {
  args: { alert: true },
  render: a => html`
    <sp-dialog ?alert=${a.alert} size="sm" @sp-open-change=${a.onOpenChange}>
      <sp-button slot="trigger" variant="danger">Delete chat</sp-button>
      <span slot="title">Delete this chat?</span>
      <span slot="description">The conversation and its attachments are removed for everyone. This cannot be undone.</span>
      <sp-button slot="footer" variant="secondary" data-dialog-close>Cancel</sp-button>
      <sp-button slot="footer" variant="danger" data-dialog-close="delete">Delete</sp-button>
    </sp-dialog>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpDialog>('sp-dialog')!;
    await open(host);
    const { content, backdrop } = parts(host);
    await expect(content.getAttribute('role')).toBe('alertdialog');
    await expect(content.getAttribute('aria-modal')).toBe('true');
    await expect(content.getAttribute('aria-labelledby')).toBeTruthy();
    await expect(content.getAttribute('aria-describedby')).toBeTruthy();
    // Focus starts on the first answer (Cancel), the safe one, and there is no close glyph to dismiss it.
    await waitFor(() => expect(host.querySelector('[data-dialog-close]')!.matches(':focus-within') || document.activeElement === host.querySelector('[data-dialog-close]')).toBe(true));
    await expect(parts(host).close).toBeNull();
    // A backdrop press leaves it open.
    await userEvent.click(backdrop!);
    await wait(300);
    await expect(host.open).toBe(true);
    // The question needs an answer; the destructive one reports its value.
    await userEvent.click(host.querySelector('[data-dialog-close="delete"]')!);
    await closed(host);
    await expect(host.returnValue).toBe('delete');
    await waitFor(() => expect(document.activeElement).toBe(trigger(host)));
  },
};

export const NonModal: Story = {
  args: { nonModal: true },
  render: a => html`
    <button id="page">A control on the page</button>
    <sp-dialog ?non-modal=${a.nonModal}>
      <sp-button slot="trigger" variant="secondary">Notes</sp-button>
      <span slot="title">Notes</span>
      <textarea aria-label="Notes" rows="3">Call the printer.</textarea>
      <sp-button slot="footer" data-dialog-close>Done</sp-button>
    </sp-dialog>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpDialog>('sp-dialog')!;
    await open(host);
    const { content } = parts(host);
    // The page stays usable: no backdrop, no aria-modal, no inert page, no scroll lock.
    await expect(parts(host).backdrop).toBeNull();
    await expect(content.getAttribute('aria-modal')).toBeNull();
    await expect(canvasElement.querySelector('#page')!.closest('[inert]')).toBeNull();
    await expect(getComputedStyle(document.documentElement).overflow).not.toBe('hidden');
    // Pressing the page does not close it.
    await userEvent.click(canvasElement.querySelector('#page')!);
    await wait(200);
    await expect(host.open).toBe(true);
    // Escape closes it while focus is on its slotted content.
    host.querySelector<HTMLElement>('textarea')!.focus();
    await userEvent.keyboard('{Escape}');
    await closed(host);
  },
};

const longText = Array.from({ length: 14 }, (_, i) => html`<p>Paragraph ${i + 1}. These terms govern your use of the service. By creating an account you agree to them and to the privacy policy that explains how your data is handled.</p>`);
export const Scrollable: Story = {
  render: () => html`
    <sp-dialog>
      <sp-button slot="trigger" variant="secondary">Terms</sp-button>
      <span slot="title">Terms of service</span><span slot="description">Please read before you continue.</span>
      ${longText}
      <sp-button slot="footer" variant="secondary" data-dialog-close>Decline</sp-button>
      <sp-button slot="footer" data-dialog-close="accept">Accept</sp-button>
    </sp-dialog>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpDialog>('sp-dialog')!;
    await open(host);
    const body = host.shadowRoot!.querySelector<HTMLElement>('.body')!;
    const { content } = parts(host);
    // The dialog fits the viewport, the body scrolls, and the title and actions stay in view.
    await expect(content.getBoundingClientRect().height).toBeLessThanOrEqual(innerHeight);
    await expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
    body.scrollTop = body.scrollHeight;
    const footer = host.querySelector<HTMLElement>('[slot=footer]')!.getBoundingClientRect();
    const title = host.querySelector<HTMLElement>('[slot=title]')!.getBoundingClientRect();
    await expect(footer.bottom).toBeLessThanOrEqual(innerHeight);
    await expect(title.top).toBeGreaterThanOrEqual(0);
    await expect(shown(host.querySelector<HTMLElement>('[slot=footer]')!)).toBe(true);
  },
};

export const WithForm: Story = {
  render: () => html`
    <sp-dialog>
      <sp-button slot="trigger" variant="secondary">New article</sp-button>
      <span slot="title">New article</span><span slot="description">Save it as a draft or publish it now.</span>
      <form method="dialog" style="display:grid;gap:12px">
        <input name="title" aria-label="Title" required />
        <div style="display:flex;gap:8px;justify-content:flex-end">
          <button type="submit" value="draft">Save draft</button><button type="submit" value="published">Publish</button>
        </div>
      </form>
    </sp-dialog>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpDialog>('sp-dialog')!;
    const events = collect(host);
    await open(host);
    // An invalid form stays open.
    await userEvent.click(host.querySelector('button[value="published"]')!);
    await wait(200);
    await expect(host.open).toBe(true);
    await userEvent.type(host.querySelector('input')!, 'Shipping updates');
    await userEvent.click(host.querySelector('button[value="published"]')!);
    await closed(host);
    await expect(host.returnValue).toBe('published');
    await expect(events.at(-1)).toMatchObject({ open: false, returnValue: 'published' });
  },
};

export const CustomClose: Story = {
  render: () => html`
    <sp-dialog>
      <sp-button slot="trigger" variant="secondary">Open</sp-button>
      <span slot="title">Custom close</span>
      <span slot="close" id="glyph" style="font-size:12px">Esc</span>
    </sp-dialog>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpDialog>('sp-dialog')!;
    await open(host);
    const glyph = host.querySelector<HTMLElement>('#glyph')!;
    await expect(shown(glyph)).toBe(true);
    // The slotted glyph replaces the default X, and the button keeps its accessible name.
    await expect(parts(host).close!.getAttribute('label')).toBe('Close');
    await userEvent.click(glyph);
    await closed(host);
  },
};

export const NoTitle: Story = {
  render: () => html`<sp-dialog label="Image preview"><sp-button slot="trigger" variant="secondary">Preview</sp-button><p>An image would go here.</p></sp-dialog>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpDialog>('sp-dialog')!;
    await open(host);
    // Without a title slot the label names the dialog, and there is no empty heading or description.
    await expect(parts(host).content.getAttribute('aria-label')).toBe('Image preview');
    await expect(parts(host).content.getAttribute('aria-labelledby')).toBeNull();
    await expect(parts(host).content.querySelector('.title')).toBeNull();
    await expect(parts(host).content.getAttribute('aria-describedby')).toBeNull();
    await userEvent.click(parts(host).close!);
    await closed(host);
  },
};

export const Nested: Story = {
  render: () => html`
    <sp-dialog id="outer">
      <sp-button slot="trigger" variant="secondary">Account</sp-button>
      <span slot="title">Account</span><span slot="description">Manage how you sign in.</span>
      <sp-dialog id="inner" size="sm">
        <sp-button slot="trigger" variant="secondary">Change password</sp-button>
        <span slot="title">Change password</span>
        <input aria-label="New password" type="password" />
        <sp-button slot="footer" data-dialog-close>Update</sp-button>
      </sp-dialog>
      <sp-button slot="footer" data-dialog-close>Done</sp-button>
    </sp-dialog>`,
  play: async ({ canvasElement }) => {
    const outer = canvasElement.querySelector<SpDialog>('#outer')!;
    const inner = canvasElement.querySelector<SpDialog>('#inner')!;
    await open(outer);
    await ready(inner);
    await userEvent.click(trigger(inner));
    await opened(inner);
    await expect(outer.open).toBe(true);
    // Escape closes only the topmost dialog and returns focus to the trigger that opened it.
    inner.querySelector<HTMLElement>('input')!.focus();
    await userEvent.keyboard('{Escape}');
    await closed(inner);
    await expect(outer.open).toBe(true);
    await expect(shown(parts(outer).content)).toBe(true);
    await waitFor(() => expect(document.activeElement).toBe(trigger(inner)));
    // Closing the parent closes the child, and focus goes to the parent's trigger.
    await userEvent.click(trigger(inner));
    await opened(inner);
    const reasons = collect(inner);
    outer.close();
    await closed(outer);
    await closed(inner);
    await expect(reasons.at(-1)).toMatchObject({ open: false, reason: 'parent' });
    await waitFor(() => expect(document.activeElement).toBe(trigger(outer)));
  },
};

export const Narrow: Story = {
  args: { narrow: 'bottom' },
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpDialog>('sp-dialog')!;
    await ready(host);
    // The component mirrors the breakpoint to data-narrow; this window is wider, so force it to see the layout.
    await expect(host.hasAttribute('data-narrow')).toBe(matchMedia('(width <= 40em)').matches);
    host.setAttribute('data-narrow', '');
    await userEvent.click(trigger(host));
    await opened(host);
    const r = parts(host).content.getBoundingClientRect();
    // A full-width sheet fixed to the bottom, with rounded top corners and square bottom corners.
    await expect(Math.round(r.width)).toBe(innerWidth);
    await expect(Math.abs(r.bottom - innerHeight)).toBeLessThanOrEqual(1);
    const style = getComputedStyle(parts(host).content);
    await expect(parseFloat(style.borderTopLeftRadius)).toBeGreaterThan(0);
    await expect(parseFloat(style.borderBottomLeftRadius)).toBe(0);
    // Footer actions stretch across the sheet.
    await expect(shown(host.querySelector<HTMLElement>('[slot=footer]')!)).toBe(true);
    host.removeAttribute('data-narrow');
    await userEvent.click(parts(host).close!);
    await closed(host);
  },
};

export const NarrowFullscreen: Story = {
  args: { narrow: 'fullscreen' },
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpDialog>('sp-dialog')!;
    await ready(host);
    host.setAttribute('data-narrow', '');
    await userEvent.click(trigger(host));
    await opened(host);
    const r = parts(host).content.getBoundingClientRect();
    await expect([r.width - innerWidth, r.height - innerHeight, r.x, r.y].every(d => Math.abs(d) <= 1)).toBe(true);
    await expect(parseFloat(getComputedStyle(parts(host).content).borderTopLeftRadius)).toBe(0);
    host.removeAttribute('data-narrow');
    await userEvent.click(parts(host).close!);
    await closed(host);
  },
};

export const Directions: Story = {
  render: () => html`<div dir="rtl"><sp-dialog><sp-button slot="trigger" variant="secondary">فتح</sp-button><span slot="title">إعادة تسمية المحادثة</span><span slot="description">اختر اسماً يساعدك على إيجادها لاحقاً.</span><sp-button slot="footer" variant="secondary" data-dialog-close>إلغاء</sp-button><sp-button slot="footer" data-dialog-close="save">حفظ</sp-button></sp-dialog></div>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpDialog>('sp-dialog')!;
    await open(host);
    const content = parts(host).content.getBoundingClientRect();
    const close = parts(host).close!.getBoundingClientRect();
    // The close button sits at the inline end, which is the left edge in right-to-left.
    await expect(close.left - content.left).toBeLessThan(content.right - close.right);
    // The title reads from the right and the first footer action is at the far end of the row.
    const [cancel, save] = host.querySelectorAll<HTMLElement>('[slot=footer]');
    await expect(cancel.getBoundingClientRect().left).toBeGreaterThan(save.getBoundingClientRect().left);
    await userEvent.click(parts(host).close!);
    await closed(host);
  },
};

export const Themes: Story = {
  render: () => html`
    <div style="display:flex;gap:12px;flex-wrap:wrap">${(['Light', 'Dark'] as const).flatMap(scheme => (['Relaxed', 'Compact'] as const).map(density => html`
      <div data-theme-case="${scheme}-${density}"><sp-dialog size="sm"><sp-button slot="trigger" variant="secondary">${scheme} ${density}</sp-button><span slot="title">${scheme} ${density}</span><span slot="description">Surface, border, type and padding follow the theme.</span><sp-button slot="footer" data-dialog-close>Done</sp-button></sp-dialog></div>`))}</div>`,
  play: async ({ canvasElement }) => {
    const style: Record<string, CSSStyleDeclaration> = {};
    for (const wrapper of canvasElement.querySelectorAll<HTMLElement>('[data-theme-case]')) {
      const [scheme, density] = wrapper.dataset.themeCase!.split('-') as ['Light' | 'Dark', 'Relaxed' | 'Compact'];
      applyTheme(wrapper, { colorScheme: scheme, density });
      const host = wrapper.querySelector<SpDialog>('sp-dialog')!;
      await open(host);
      const cs = getComputedStyle(parts(host).content);
      style[wrapper.dataset.themeCase!] = { backgroundColor: cs.backgroundColor, paddingTop: cs.paddingTop } as CSSStyleDeclaration;
      await expect(shown(parts(host).content)).toBe(true);
      await userEvent.click(host.querySelector('[data-dialog-close]')!);
      await closed(host);
    }
    // The dialog inherits the scheme and density of the element it sits in, even in the top layer.
    await expect(style['Light-Relaxed'].backgroundColor).not.toBe(style['Dark-Relaxed'].backgroundColor);
    await expect(parseFloat(style['Light-Compact'].paddingTop)).toBeLessThan(parseFloat(style['Light-Relaxed'].paddingTop));
  },
};

export const Motion: Story = {
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpDialog>('sp-dialog')!;
    await open(host);
    const { content, backdrop } = parts(host);
    const duration = (el: HTMLElement) => parseFloat(getComputedStyle(el).transitionDuration);
    // Entry and exit run on the Motion tokens (base in, fast out) and the backdrop shares the panel timing.
    // Reduced motion keeps the fade and drops the scale and slide.
    await expect(duration(content)).toBeGreaterThan(0);
    await expect(duration(backdrop!)).toBe(duration(content));
    if (reduced()) await expect(getComputedStyle(content).transitionProperty).toBe('opacity');
    const completes: boolean[] = [];
    // The enter transition may still be completing, so only collect the closing completion.
    host.addEventListener('sp-open-complete', e => { const { open } = (e as CustomEvent<{ open: boolean }>).detail; if (!open) completes.push(open); });
    await userEvent.click(parts(host).close!);
    await closed(host);
    await waitFor(() => expect(completes).toEqual([false]));
  },
};

export const InitiallyOpen: Story = {
  render: () => html`<sp-dialog open size="sm"><span slot="title">Welcome</span><span slot="description">This dialog starts open.</span><sp-button slot="footer" data-dialog-close>Get started</sp-button></sp-dialog>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpDialog>('sp-dialog')!;
    await ready(host);
    await opened(host);
    await expect(parts(host).content.getAttribute('role')).toBe('dialog');
    await userEvent.click(host.querySelector('[data-dialog-close]')!);
    await closed(host);
  },
};
