import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, userEvent, waitFor } from 'storybook/test';
import { SpComments } from './define.js';
import type { CommentItem, CommentPerson, CommentsSubmitDetail } from './sp-comments.js';

const PEOPLE: CommentPerson[] = [
  { id: 'u1', name: 'Maya Chen', description: 'Product lead' },
  { id: 'u2', name: 'Jonas Weber', description: 'Billing engineer' },
  { id: 'u3', name: 'Priya Natarajan', description: 'Design' },
  { id: 'u4', name: 'Leo Martins', description: 'Finance' },
  { id: 'u5', name: 'Ana Souza', description: 'Support' },
];
const ME: CommentPerson = { id: 'me', name: 'Alex Rivera' };
const THREAD = (): CommentItem[] => [
  {
    id: 'c1', author: PEOPLE[0], time: '-3h',
    body: 'Annual plans should show the discount next to the monthly price. @Leo Martins can you confirm the 15% figure?',
    reactions: [{ emoji: '👍', count: 3, reacted: true }, { emoji: '👀', count: 1 }],
    replies: [
      { id: 'c1r1', author: PEOPLE[3], time: '-2h', body: 'Confirmed. Finance signed off on 15% for this quarter.', reactions: [{ emoji: '🎉', count: 2 }] },
      { id: 'c1r2', author: PEOPLE[1], time: '-90m', body: 'Proration needs a follow-up ticket, I will open one.', edited: true },
    ],
  },
  { id: 'c2', author: PEOPLE[2], time: '-40m', body: 'Updated the plan cards. The toggle now sits above the grid.', reactions: [{ emoji: '🚀', count: 1 }] },
  { id: 'c3', author: PEOPLE[4], time: '-12m', body: '', deleted: true },
];

/** The host app's job: save what the composer sends, then add it to the thread. */
const echo = (e: Event) => {
  const host = e.currentTarget as SpComments;
  const { body, parentId } = (e as CustomEvent<CommentsSubmitDetail>).detail;
  host.add({ id: `new-${Date.now()}`, author: ME, time: Date.now(), body }, parentId);
};

// package.json marks only src/components/**/define.ts as side effects, so a production build would drop a bare
// `import './define.js'` of a template. Registering here keeps the element in the static Storybook.

type Args = { label: string; resolved: boolean; animate: boolean };
const meta: Meta<Args> = {
  title: 'Templates/Comments',
  component: 'sp-comments',
  args: { label: 'Comments on Pricing page refresh', resolved: false, animate: true },
  render: a => html`<div style=${box}><sp-comments label=${a.label} ?resolved=${a.resolved} ?animate=${a.animate} .items=${THREAD()} .people=${PEOPLE} .currentUser=${ME} @sp-comments-submit=${echo}></sp-comments></div>`,
  parameters: {
    layout: 'padded',
    docs: { description: { component: 'A comment thread built from Avatar, Button, Icon Button, Popover, Textarea and Kbd. Replies nest one level. Reactions are pressed toggles that pop with a short scale. Typing @ opens a mention listbox that the textarea drives through aria-activedescendant, so the caret never leaves the field; Cmd or Ctrl+Enter sends. The element fires `sp-comments-submit` and the app calls `add()`, which enters the comment at the bottom. A resolved thread collapses behind a "Show N comments" expander that opens with grid-template-rows.' } },
  },
};
export default meta;
type Story = StoryObj<Args>;
const box = 'inline-size:34rem;max-inline-size:100%';
const stack = 'display:grid;gap:var(--sp-space-section-gap);grid-template-columns:repeat(auto-fit,minmax(20rem,1fr));inline-size:100%';

const ready = async (host: SpComments) => {
  await host.updateComplete;
  await waitFor(() => expect(host.shadowRoot!.querySelector('sp-textarea')?.shadowRoot?.querySelector('textarea')).toBeTruthy());
  return host;
};
const control = (host: SpComments) => host.shadowRoot!.querySelector('sp-textarea')!.shadowRoot!.querySelector('textarea')!;
const comments = (host: SpComments) => [...host.shadowRoot!.querySelectorAll<HTMLElement>('.comment')].map(c => c.dataset.id);

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const host = await ready(canvasElement.querySelector('sp-comments')!);
    await expect(comments(host)).toEqual(['c1', 'c1r1', 'c1r2', 'c2', 'c3']);
    await expect(host.shadowRoot!.querySelector('[data-id="c1r2"] .edited')!.textContent).toBe('(edited)');
    await expect(host.shadowRoot!.querySelector('[data-id="c3"] .deleted')).not.toBeNull();
    await expect(host.shadowRoot!.querySelector('[data-id="c1"] .mention')!.textContent).toBe('@Leo Martins');

    // Reaction toggle: count and pressed state change, the emoji pops, the event reports it.
    const reacts: unknown[] = [];
    host.addEventListener('sp-comments-react', e => reacts.push((e as CustomEvent).detail));
    const thumbs = host.shadowRoot!.querySelector<HTMLButtonElement>('[data-id="c1"] .reaction[data-emoji="👍"]')!;
    await userEvent.click(thumbs);
    await waitFor(() => expect(thumbs.getAttribute('aria-pressed')).toBe('false'));
    await expect(thumbs.textContent!.replace(/\s+/g, '')).toBe('👍2');
    await expect(thumbs.hasAttribute('data-pop')).toBe(true);
    await expect(reacts).toEqual([{ id: 'c1', emoji: '👍', reacted: false }]);

    // Mention: @ opens the list, ArrowDown and Enter insert, the textbox points at the active option.
    const field = control(host);
    await userEvent.click(field);
    await userEvent.keyboard('Thanks @jo');
    await waitFor(() => expect(host.shadowRoot!.querySelectorAll('[role="option"]').length).toBe(1));
    await expect((field as any).ariaActiveDescendantElement?.textContent).toContain('Jonas Weber');
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(field.value).toBe('Thanks @Jonas Weber '));
    await expect(host.shadowRoot!.querySelector('[role="listbox"]')).toBeNull();
    // user-event keeps its own copy of a field it typed into, so the rest is written natively here; the real
    // keyboard path after an insertion is covered in e2e/templates-comments.e2e.ts.
    field.setRangeText('please review', field.value.length, field.value.length, 'end');
    field.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));

    // Ctrl+Enter sends; the host adds the comment at the bottom.
    const sent: CommentsSubmitDetail[] = [];
    host.addEventListener('sp-comments-submit', e => sent.push((e as CustomEvent).detail));
    await userEvent.keyboard('{Control>}{Enter}{/Control}');
    await waitFor(() => expect(sent.length).toBe(1));
    await expect(sent[0]).toEqual({ body: 'Thanks @Jonas Weber please review', mentions: ['u2'], parentId: null });
    await waitFor(() => expect(comments(host).at(-1)).toMatch(/^new-/));
    await expect(host.shadowRoot!.querySelector('.comment[data-id^="new-"]')!.hasAttribute('data-enter')).toBe(true);
    await expect(field.value).toBe('');
  },
};

export const Reply: Story = {
  play: async ({ canvasElement }) => {
    const host = await ready(canvasElement.querySelector('sp-comments')!);
    const reply = host.shadowRoot!.querySelector<HTMLElement>('[data-id="c2"] .reply')!;
    await userEvent.click(reply);
    await waitFor(() => expect(host.shadowRoot!.querySelector('.replying')!.textContent).toContain('Priya Natarajan'));
    await expect(control(host).getAttribute('aria-label')).toBe('Reply to Priya Natarajan');
    await userEvent.keyboard('On it');
    const sent: CommentsSubmitDetail[] = [];
    host.addEventListener('sp-comments-submit', e => sent.push((e as CustomEvent).detail));
    await userEvent.click(host.shadowRoot!.querySelector<HTMLElement>('.send')!);
    await waitFor(() => expect(sent[0]?.parentId).toBe('c2'));
    await waitFor(() => expect(host.items.find(i => i.id === 'c2')!.replies!.length).toBe(1));
    await expect(host.shadowRoot!.querySelector('.replying')).toBeNull();
  },
};

export const Resolved: Story = {
  args: { resolved: true },
  render: a => html`<div style=${box}><sp-comments label=${a.label} resolved resolved-by="Maya Chen" .items=${THREAD().slice(0, 2)} .people=${PEOPLE}></sp-comments></div>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpComments>('sp-comments')!;
    await host.updateComplete;
    const expander = host.shadowRoot!.querySelector<HTMLButtonElement>('.expander')!;
    await expect(expander.textContent!.trim()).toBe('Show 4 comments');
    await expect(expander.getAttribute('aria-expanded')).toBe('false');
    await expect(host.shadowRoot!.querySelector('#region')!.hasAttribute('inert')).toBe(true);
    await expect(host.shadowRoot!.querySelector('sp-textarea')).toBeNull();
    await userEvent.click(expander);
    await waitFor(() => expect(host.expanded).toBe(true));
    await expect(expander.getAttribute('aria-expanded')).toBe('true');
    await expect(host.shadowRoot!.querySelector('#region')!.hasAttribute('inert')).toBe(false);
  },
};

export const Empty: Story = {
  render: () => html`<div style=${box}><sp-comments .people=${PEOPLE} .currentUser=${ME} @sp-comments-submit=${echo}></sp-comments></div>`,
  play: async ({ canvasElement }) => {
    const host = await ready(canvasElement.querySelector('sp-comments')!);
    await expect(host.shadowRoot!.querySelector('.empty-title')!.textContent).toBe('No comments yet');
    await expect(host.shadowRoot!.querySelector<HTMLElement>('.send')!.hasAttribute('disabled')).toBe(true);
  },
};

export const Styles: Story = {
  render: () => html`<div style=${stack}>${['Atlas', 'Selene', 'Helios', 'Ares'].map(style => html`<section data-sp-mode-style=${style}><sp-comments label=${style} .items=${THREAD().slice(0, 2)} .people=${PEOPLE} .currentUser=${ME}></sp-comments></section>`)}</div>`,
};

export const Dark: Story = {
  render: () => html`<div data-sp-mode-color-scheme="Dark" style="padding:var(--sp-density-space-6);background:var(--sp-color-background-default);${box}"><sp-comments .items=${THREAD()} .people=${PEOPLE} .currentUser=${ME}></sp-comments></div>`,
};

export const Density: Story = {
  render: () => html`<div style=${stack}>${['Relaxed', 'Compact'].map(density => html`<section data-sp-mode-density=${density}><sp-comments label=${density} .items=${THREAD().slice(0, 1)} .people=${PEOPLE} .currentUser=${ME}></sp-comments></section>`)}</div>`,
  play: async ({ canvasElement }) => {
    for (const host of canvasElement.querySelectorAll<SpComments>('sp-comments')) {
      await ready(host);
      for (const button of host.shadowRoot!.querySelectorAll<HTMLElement>('.reaction')) {
        const hit = getComputedStyle(button, '::before');
        const r = button.getBoundingClientRect();
        await expect(Math.max(r.height, parseFloat(hit.blockSize) || 0) >= 44 || hit.insetBlockStart.startsWith('-')).toBe(true);
      }
    }
  },
};

export const RTL: Story = {
  render: () => html`<div dir="rtl" style=${box}><sp-comments label="تعليقات" .items=${THREAD().slice(0, 1)} .people=${PEOPLE} .currentUser=${ME}></sp-comments></div>`,
  play: async ({ canvasElement }) => {
    const host = await ready(canvasElement.querySelector('sp-comments')!);
    const replies = host.shadowRoot!.querySelector('.replies')!.getBoundingClientRect();
    const parent = host.shadowRoot!.querySelector('.card')!.getBoundingClientRect();
    await expect(replies.right < parent.right).toBe(true);
  },
};
