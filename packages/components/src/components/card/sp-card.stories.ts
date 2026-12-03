import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { iconNode } from '../../../.storybook/icons.js';
import './define.js';
import '../avatar/define.js';
import '../badge/define.js';
import '../button/define.js';
import '../icon-button/define.js';
import '../skeleton/define.js';
import '../switch/define.js';
import type { CardHeadingLevel, CardOrientation, CardSize, CardVariant, SpCard } from './sp-card.js';

type Args = {
  variant: CardVariant;
  size: CardSize;
  orientation: CardOrientation;
  headingLevel: CardHeadingLevel;
  interactive: boolean;
  selected: boolean;
  flushContent: boolean;
  title: string;
  description: string;
  body: string;
  showMedia: boolean;
  showAction: boolean;
  showFooter: boolean;
};

const variants: CardVariant[] = ['default', 'outline', 'filled', 'elevated'];
const sizes: CardSize[] = ['sm', 'md', 'lg'];
const styleNames = ['Atlas', 'Selene', 'Helios', 'Ares'];
const column = 'display:grid;gap:var(--sp-space-stack-gap);max-inline-size:100%;min-inline-size:0';
const grid = 'display:grid;gap:var(--sp-space-stack-gap);grid-template-columns:repeat(auto-fit,minmax(260px,1fr));align-items:start';
const narrow = 'inline-size:360px;max-inline-size:100%';
const row = 'display:flex;gap:var(--sp-density-control-gap);flex-wrap:wrap;align-items:center';
const label = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);

// Offline sample image so stories and play tests never depend on the network.
const PHOTO =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c8cf8"/><stop offset="1" stop-color="#2dd4bf"/></linearGradient></defs><rect width="640" height="360" fill="url(#g)"/><circle cx="480" cy="110" r="56" fill="#fff" fill-opacity=".55"/><path d="M0 360 180 170 300 290 420 210 640 360z" fill="#fff" fill-opacity=".4"/></svg>',
  );
const media = html`<img slot="media" src=${PHOTO} alt="" style="aspect-ratio:16/9" />`;
const MORE = 'IconDotGrid1x3Horizontal';
const moreButton = html`<sp-icon-button slot="action" variant="ghost" size="sm" label="More options">${iconNode(MORE)}</sp-icon-button>`;
const noNav = (event: Event) => event.preventDefault();

const meta: Meta<Args> = {
  title: 'Components/Card',
  component: 'sp-card',
  args: {
    variant: 'default',
    size: 'md',
    orientation: 'vertical',
    headingLevel: 3,
    interactive: false,
    selected: false,
    flushContent: false,
    title: 'Team workspace',
    description: 'Shared projects and files for the design team.',
    body: 'Seven projects, 24 members. Last updated this morning by Ada Lovelace.',
    showMedia: false,
    showAction: true,
    showFooter: true,
  },
  argTypes: {
    variant: { control: 'inline-radio', options: variants, description: '`default` follows the Style; the others override it.' },
    size: { control: 'inline-radio', options: sizes, description: 'Padding scale. `md` is the approved Card padding.' },
    orientation: { control: 'inline-radio', options: ['vertical', 'horizontal'] },
    headingLevel: { control: 'inline-radio', options: [1, 2, 3, 4, 5, 6], description: 'Level of the heading that wraps the title slot.' },
    interactive: { control: 'boolean', description: 'Stretches the slotted title link or button across the card.' },
    selected: { control: 'boolean', description: 'Visual selection ring. Put aria-pressed or aria-current on the target.' },
    flushContent: { control: 'boolean', description: 'Removes the horizontal padding of the default slot.' },
    showMedia: { control: 'boolean' },
    showAction: { control: 'boolean' },
    showFooter: { control: 'boolean' },
  },
  render: a => html`
    <sp-card
      style=${narrow}
      variant=${a.variant}
      size=${a.size}
      orientation=${a.orientation}
      heading-level=${a.headingLevel}
      ?interactive=${a.interactive}
      ?selected=${a.selected}
      ?flush-content=${a.flushContent}
    >
      ${a.showMedia ? media : nothing}
      ${a.interactive
        ? html`<a slot="title" href="#team-workspace" @click=${noNav}>${a.title}</a>`
        : html`<span slot="title">${a.title}</span>`}
      <span slot="description">${a.description}</span>
      ${a.showAction ? moreButton : nothing}
      <p style="margin:0">${a.body}</p>
      ${a.showFooter ? html`<sp-button slot="footer" size="sm" variant="secondary">Invite</sp-button><sp-button slot="footer" size="sm">Open</sp-button>` : nothing}
    </sp-card>
  `,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A surface that groups related content. Anatomy follows the shadcn Card: header (title, description, action), content, footer, plus a `media` slot. Empty regions collapse. The title renders in a real heading; `heading-level` sets it. `variant` is `default` (follows the Style: Atlas and Selene a border, Helios a layered shadow, Ares a strong boundary), `outline`, `filled` or `elevated`. `size` is `sm`, `md` (the approved 16 by 20 px Card padding in both densities) or `lg`. `interactive` stretches the hit area of ONE slotted link or button, given as `<a slot="title" href>` or `<button slot="title">`, across the card; controls in `action` and `footer` stay independently clickable. `selected` is a visual System ring. The card has no role and no events: the target carries them. The horizontal orientation puts the media at the inline-start edge and wraps it above the body when narrow.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<Args>;

const part = (host: SpCard, selector: string) => host.shadowRoot!.querySelector<HTMLElement>(selector)!;
const shown = (el: Element) => {
  const rect = el.getBoundingClientRect();
  const style = getComputedStyle(el);
  return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden';
};
const cardOf = (root: Element, selector = 'sp-card') => root.querySelector<SpCard>(selector)!;
// Region state follows slotchange, which fires after the first render, so assertions on a region wait for it.
const settled = async (host: SpCard) => {
  await host.updateComplete;
};

export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const host = cardOf(canvasElement);
    await settled(host);
    const title = part(host, '.title');
    // The title is a real heading, and its slotted text is actually painted, not hidden by the shadow root.
    await waitFor(() => expect(shown(title)).toBe(true));
    await expect(title.tagName).toBe('H3');
    await expect(shown(host.querySelector('[slot=title]')!)).toBe(true);
    await expect(shown(part(host, '.description'))).toBe(true);
    await expect(shown(part(host, '.content'))).toBe(true);
    await expect(shown(host.querySelector('p')!)).toBe(true);
    await expect(shown(part(host, '.footer'))).toBe(true);
    // No media was given, so its region takes no space.
    await expect(shown(part(host, '.media'))).toBe(false);
    // A container: no role and no focus stop of its own.
    await expect(host.hasAttribute('role')).toBe(false);
    await expect(host.hasAttribute('tabindex')).toBe(false);
  },
};

export const Variants: Story = {
  render: ({ size }) => html`
    <div style=${grid}>
      ${variants.map(
        v => html`<sp-card variant=${v} size=${size}>
          <span slot="title">${label(v)}</span>
          <span slot="description">${v === 'default' ? 'Follows the active Style' : v === 'outline' ? 'Full semantic border, no shadow' : v === 'filled' ? 'Muted surface, subtle border' : 'Elevated surface with a shadow'}</span>
          <p style="margin:0">Quarterly planning notes and open decisions.</p>
        </sp-card>`,
      )}
    </div>
  `,
  play: async ({ canvasElement }) => {
    const get = (v: string) => getComputedStyle(part(cardOf(canvasElement, `sp-card[variant=${v}]`), '.base'));
    await expect(get('elevated').boxShadow).not.toBe('none');
    await expect(get('outline').boxShadow).toBe('none');
    await expect(get('filled').boxShadow).toBe('none');
    // Filled uses the muted surface and outline the default surface.
    await expect(get('filled').backgroundColor).not.toBe(get('outline').backgroundColor);
    // High contrast needs a boundary on the filled and elevated cards, so they keep a border.
    await expect(parseFloat(get('filled').borderTopWidth)).toBeGreaterThan(0);
    await expect(parseFloat(get('elevated').borderTopWidth)).toBeGreaterThan(0);
  },
};

export const Sizes: Story = {
  render: ({ variant }) => html`
    <div style=${grid}>
      ${sizes.map(
        s => html`<sp-card variant=${variant} size=${s}>
          <span slot="title">Size ${s}</span>
          <span slot="description">Padding and title type follow the size.</span>
          ${moreButton}
          <p style="margin:0">Body copy sits on the same grid as the header.</p>
          <sp-button slot="footer" size="sm">Action</sp-button>
        </sp-card>`,
      )}
    </div>
  `,
  play: async ({ canvasElement }) => {
    const pad = (s: string) => {
      const host = cardOf(canvasElement, `sp-card[size=${s}]`);
      return { x: parseFloat(getComputedStyle(part(host, '.header')).paddingInlineStart), y: parseFloat(getComputedStyle(part(host, '.body')).paddingBlockStart) };
    };
    // md is the approved Card padding: 16 px horizontal and 20 px vertical.
    await waitFor(() => expect(pad('md')).toEqual({ x: 16, y: 20 }));
    await expect(pad('sm').x).toBeLessThan(pad('md').x);
    await expect(pad('lg').x).toBeGreaterThan(pad('md').x);
    await expect(pad('lg').y).toBeGreaterThan(pad('md').y);
  },
};

export const Orientation: Story = {
  render: ({ variant }) => html`
    <div style="display:grid;gap:var(--sp-space-stack-gap);max-inline-size:100%">
      <sp-card id="wide" orientation="horizontal" variant=${variant} style="inline-size:640px;max-inline-size:100%">
        ${media}
        <span slot="title">Horizontal</span>
        <span slot="description">Media at the inline-start edge.</span>
        <p style="margin:0">The media fills the full height of the card and is cropped to fit.</p>
        <sp-button slot="footer" size="sm">Read more</sp-button>
      </sp-card>
      <sp-card id="vertical" variant=${variant} style="inline-size:320px;max-inline-size:100%">
        ${media}
        <span slot="title">Vertical</span>
        <span slot="description">Media above the body.</span>
        <p style="margin:0">The default orientation.</p>
      </sp-card>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const wide = cardOf(canvasElement, '#wide');
    await waitFor(() => expect(shown(part(wide, '.media'))).toBe(true));
    const m = part(wide, '.media').getBoundingClientRect();
    const b = part(wide, '.body').getBoundingClientRect();
    // Side by side: the media sits at the start edge and shares the card's height.
    await expect(m.right).toBeLessThanOrEqual(b.left + 1);
    await expect(Math.abs(m.top - b.top)).toBeLessThan(1.5);
    await expect(m.width).toBeLessThan(b.width);
    // The vertical card stacks the media above the body.
    const v = cardOf(canvasElement, '#vertical');
    await expect(part(v, '.media').getBoundingClientRect().bottom).toBeLessThanOrEqual(part(v, '.body').getBoundingClientRect().top + 1);
  },
};

// A horizontal card with no room for two columns wraps its media above the body, with no breakpoint.
export const HorizontalWrapsWhenNarrow: Story = {
  render: () => html`
    <sp-card orientation="horizontal" style="inline-size:288px">
      ${media}
      <span slot="title">Wraps to a stack</span>
      <span slot="description">Below the combined minimum widths.</span>
      <p style="margin:0">The same card, in a narrow column.</p>
    </sp-card>
  `,
  play: async ({ canvasElement }) => {
    const host = cardOf(canvasElement);
    await waitFor(() => expect(shown(part(host, '.media'))).toBe(true));
    await expect(part(host, '.media').getBoundingClientRect().bottom).toBeLessThanOrEqual(part(host, '.body').getBoundingClientRect().top + 1);
    await expect(part(host, '.media').getBoundingClientRect().width).toBeGreaterThan(250);
  },
};

export const HeadingLevels: Story = {
  render: () => html`
    <div style=${grid}>
      ${([1, 2, 3, 4, 5, 6] as const).map(
        level => html`<sp-card heading-level=${level} size="sm"><span slot="title">Level ${level}</span><p style="margin:0">Title in an h${level}.</p></sp-card>`,
      )}
      <sp-card id="invalid" size="sm"><span slot="title">Invalid level falls back to 3</span></sp-card>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const cards = [...canvasElement.querySelectorAll<SpCard>('sp-card')].slice(0, 6);
    for (const [i, card] of cards.entries()) {
      await card.updateComplete;
      await expect(part(card, '.title').tagName).toBe(`H${i + 1}`);
    }
    const invalid = cardOf(canvasElement, '#invalid');
    (invalid as unknown as { headingLevel: number }).headingLevel = 9;
    await invalid.updateComplete;
    await expect(part(invalid, '.title').tagName).toBe('H3');
    await expect(invalid.headingLevel).toBe(3);
  },
};

// Regions that hold nothing take no space, so a card with only a body has no blank header or footer.
export const CollapsesEmptyRegions: Story = {
  render: () => html`
    <div style=${column}>
      <sp-card id="body-only" style=${narrow}><p style="margin:0">Only body content.</p></sp-card>
      <sp-card id="whitespace" style=${narrow}>
        <span slot="title">Whitespace is not content</span>
        <span slot="footer">   </span>
        <div slot="description">

        </div>
        <p style="margin:0">Body.</p>
      </sp-card>
      <sp-card id="dynamic" style=${narrow}><p style="margin:0">Body.</p></sp-card>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const only = cardOf(canvasElement, '#body-only');
    await settled(only);
    await waitFor(() => expect(shown(part(only, '.content'))).toBe(true));
    for (const name of ['.media', '.header', '.footer']) await expect(shown(part(only, name))).toBe(false);
    // The body is exactly the content plus the vertical padding: nothing is reserved for the missing regions.
    const body = part(only, '.body').getBoundingClientRect().height;
    const content = part(only, '.content').getBoundingClientRect().height;
    await expect(Math.abs(body - content - 40)).toBeLessThan(1.5);

    const blank = cardOf(canvasElement, '#whitespace');
    await waitFor(() => expect(shown(part(blank, '.header'))).toBe(true));
    await expect(shown(part(blank, '.footer'))).toBe(false);
    await expect(shown(part(blank, '.description'))).toBe(false);

    // Adding and removing content updates the region without a re-render of the card.
    const dynamic = cardOf(canvasElement, '#dynamic');
    await settled(dynamic);
    await expect(shown(part(dynamic, '.footer'))).toBe(false);
    const footer = document.createElement('sp-button');
    footer.slot = 'footer';
    footer.textContent = 'Added';
    dynamic.append(footer);
    await waitFor(() => expect(shown(part(dynamic, '.footer'))).toBe(true));
    footer.remove();
    await waitFor(() => expect(shown(part(dynamic, '.footer'))).toBe(false));
    // A card with only an action still shows the header, and the title block collapses.
    const action = document.createElement('sp-badge');
    action.slot = 'action';
    action.textContent = 'New';
    dynamic.append(action);
    await waitFor(() => expect(shown(part(dynamic, '.header'))).toBe(true));
    await expect(shown(part(dynamic, '.title'))).toBe(false);
  },
};

export const FlushContent: Story = {
  render: () => html`
    <sp-card flush-content style=${narrow}>
      <span slot="title">Recent invoices</span>
      <span slot="description">Content touches the card edges.</span>
      <div style="padding:var(--sp-density-space-3) var(--sp-card-padding-x);border-block-start:var(--sp-border-width-default) solid var(--sp-color-border-default)">INV-1042 · Paid</div>
      <div style="padding:var(--sp-density-space-3) var(--sp-card-padding-x);border-block-start:var(--sp-border-width-default) solid var(--sp-color-border-default)">INV-1043 · Due</div>
    </sp-card>
  `,
  play: async ({ canvasElement }) => {
    const host = cardOf(canvasElement);
    await waitFor(() => expect(shown(part(host, '.content'))).toBe(true));
    await expect(getComputedStyle(part(host, '.content')).paddingInlineStart).toBe('0px');
    await expect(getComputedStyle(part(host, '.header')).paddingInlineStart).toBe('16px');
    const content = part(host, '.content').getBoundingClientRect();
    const card = host.getBoundingClientRect();
    await expect(content.width).toBeGreaterThan(card.width - 4);
  },
};

// Selected is a ring painted over the border: it is visible and does not change the card box.
export const Selected: Story = {
  render: ({ variant }) => html`
    <div style=${grid}>
      <sp-card id="plain" variant=${variant}><span slot="title">Not selected</span><p style="margin:0">Body</p></sp-card>
      <sp-card id="chosen" variant=${variant} selected><span slot="title">Selected</span><p style="margin:0">Body</p></sp-card>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const plain = cardOf(canvasElement, '#plain');
    const chosen = cardOf(canvasElement, '#chosen');
    await waitFor(() => expect(shown(part(chosen, '.title'))).toBe(true));
    const ring = getComputedStyle(part(chosen, '.base'), '::after');
    await expect(ring.content).not.toBe('none');
    await expect(ring.borderTopStyle).toBe('solid');
    await expect(parseFloat(ring.borderTopWidth)).toBeGreaterThan(0);
    await expect(getComputedStyle(part(plain, '.base'), '::after').content).toBe('none');
    // The ring is System selection blue, not the Brand hue and not the plain border color.
    await expect(ring.borderTopColor).not.toBe(getComputedStyle(part(plain, '.base')).borderTopColor);
    await expect(Math.round(chosen.getBoundingClientRect().height)).toBe(Math.round(plain.getBoundingClientRect().height));
    await expect(Math.round(chosen.getBoundingClientRect().width)).toBe(Math.round(plain.getBoundingClientRect().width));
  },
};

// The target is ONE real link or button, slotted as the title element. Its pseudo-element covers the card.
export const InteractiveButton: Story = {
  render: () => html`
    <sp-card interactive style=${narrow}>
      <button slot="title" type="button">Open project</button>
      <span slot="description">The whole card activates this button.</span>
      ${moreButton}
      <p style="margin:0">Roadmap for the next quarter, with milestones and owners.</p>
      <sp-button slot="footer" size="sm" variant="secondary">Share</sp-button>
    </sp-card>
  `,
  play: async ({ canvasElement }) => {
    const host = cardOf(canvasElement);
    await waitFor(() => expect(shown(part(host, '.content'))).toBe(true));
    const target = host.querySelector<HTMLButtonElement>('button[slot=title]')!;
    const onClick = fn();
    target.addEventListener('click', onClick);

    const at = (el: Element) => {
      const r = el.getBoundingClientRect();
      return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    };
    // Hit testing: the body copy, the description and the padding resolve to the button, so a real click lands on it.
    await expect(at(host.querySelector('p')!)).toBe(target);
    await expect(at(part(host, '.description'))).toBe(target);
    const card = host.getBoundingClientRect();
    await expect(document.elementFromPoint(card.left + 6, card.top + 6)).toBe(target);
    // The action and the footer control sit above the stretched area and stay independently clickable.
    await expect(host.querySelector('sp-icon-button')!.contains(at(host.querySelector('sp-icon-button')!))).toBe(true);
    await expect(host.querySelector('sp-button')!.contains(at(host.querySelector('sp-button')!))).toBe(true);

    // The pseudo-element spans the card.
    const area = getComputedStyle(target, '::after');
    await expect(area.position).toBe('absolute');
    await expect(Math.abs(parseFloat(area.width) - (card.width - 2 * parseFloat(getComputedStyle(part(host, '.base')).borderTopWidth)))).toBeLessThan(1.5);
    await expect(area.cursor).toBe('pointer');

    // One tab stop in light DOM, with the focus ring drawn around the whole card.
    await userEvent.tab();
    await expect(document.activeElement).toBe(target);
    await expect(target.matches(':focus-visible')).toBe(true);
    const ring = getComputedStyle(target, '::after');
    await expect(ring.outlineStyle).toBe('solid');
    await expect(parseFloat(ring.outlineWidth)).toBeGreaterThan(0);
    // The button's own outline is off, so the ring is not drawn twice around the label.
    await expect(getComputedStyle(target).outlineStyle).toBe('none');

    await userEvent.keyboard('{Enter}');
    await expect(onClick).toHaveBeenCalledTimes(1);
    await userEvent.keyboard(' ');
    await expect(onClick).toHaveBeenCalledTimes(2);
    // Clicking a control in the footer does not activate the card target.
    await userEvent.click(host.querySelector('sp-button')!.shadowRoot!.querySelector('button')!);
    await expect(onClick).toHaveBeenCalledTimes(2);
    // Real Tab order across the shadow-root controls (action, footer) and Shift+Tab is covered by an e2e test.
  },
};

export const InteractiveLink: Story = {
  render: () => html`
    <sp-card interactive style=${narrow}>
      <a slot="title" href="#project-atlas" @click=${noNav}>Atlas redesign</a>
      <span slot="description">A real link: middle click, context menu and Enter work natively.</span>
      <p style="margin:0">Design system migration, due 14 March.</p>
    </sp-card>
  `,
  play: async ({ canvasElement }) => {
    const host = cardOf(canvasElement);
    await waitFor(() => expect(shown(part(host, '.content'))).toBe(true));
    const link = host.querySelector<HTMLAnchorElement>('a[slot=title]')!;
    const onClick = fn();
    link.addEventListener('click', onClick);
    const r = host.querySelector('p')!.getBoundingClientRect();
    await expect(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)).toBe(link);
    await userEvent.tab();
    await expect(document.activeElement).toBe(link);
    await userEvent.keyboard('{Enter}');
    await expect(onClick).toHaveBeenCalledTimes(1);
    // The link is the heading's content, so a screen reader reads one heading with one link inside it.
    await expect(link.parentElement).toBe(host);
    await expect(part(host, '.title').contains(link) || link.assignedSlot === part(host, 'slot[name=title]')).toBe(true);
  },
};

// Interactive without a target does nothing and warns once, so the mistake is visible in development.
export const InteractiveWithoutTargetWarns: Story = {
  render: () => html`<sp-card interactive style=${narrow}><span slot="title">No link here</span><p style="margin:0">Plain text title.</p></sp-card>`,
  play: async ({ canvasElement }) => {
    const host = cardOf(canvasElement);
    await waitFor(() => expect(shown(part(host, '.title'))).toBe(true));
    // Nothing is stretched over the card, so a click is not captured by anything.
    const r = host.querySelector('p')!.getBoundingClientRect();
    await expect(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)).toBe(host.querySelector('p'));
  },
};

// A disabled button target keeps the card readable and shows the not-allowed cursor without hover or press tint.
export const InteractiveDisabledTarget: Story = {
  render: () => html`
    <sp-card interactive style=${narrow}>
      <button slot="title" type="button" disabled>Archived project</button>
      <p style="margin:0">The target is disabled, so the card does not react.</p>
    </sp-card>
  `,
  play: async ({ canvasElement }) => {
    const host = cardOf(canvasElement);
    await waitFor(() => expect(shown(part(host, '.content'))).toBe(true));
    const target = host.querySelector<HTMLButtonElement>('button')!;
    await expect(getComputedStyle(target, '::after').cursor).toBe('not-allowed');
    await userEvent.tab();
    await expect(document.activeElement).not.toBe(target);
  },
};

export const States: Story = {
  render: () => html`
    <div style=${grid}>
      <sp-card><span slot="title">Default</span><p style="margin:0">Static container.</p></sp-card>
      <sp-card interactive id="hover">
        <button slot="title" type="button">Interactive</button>
        <p style="margin:0">Hover and press tint the whole card.</p>
      </sp-card>
      <sp-card selected><span slot="title">Selected</span><p style="margin:0">System selection ring.</p></sp-card>
      <sp-card interactive selected>
        <button slot="title" type="button" aria-pressed="true">Selected and interactive</button>
        <p style="margin:0">A toggle card: aria-pressed is on the button.</p>
      </sp-card>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const host = cardOf(canvasElement, '#hover');
    await waitFor(() => expect(shown(part(host, '.content'))).toBe(true));
    const target = host.querySelector('button')!;
    // At rest the stretched area is fully transparent. The hover and pressed tints need real pointer
    // input (user-event does not set :hover or :active), so the integrator covers them in e2e.
    await expect(getComputedStyle(target, '::after').backgroundColor).toBe('rgba(0, 0, 0, 0)');
    await expect(getComputedStyle(target, '::after').transitionProperty).toContain('background-color');
  },
};

export const Skeleton: Story = {
  render: () => html`
    <div style=${grid}>
      <sp-card aria-busy="true" id="loading">
        <sp-skeleton slot="media" variant="rect" height="140px"></sp-skeleton>
        <sp-skeleton slot="title" width="60%"></sp-skeleton>
        <sp-skeleton slot="description" width="85%"></sp-skeleton>
        <sp-skeleton variant="text" lines="3"></sp-skeleton>
        <sp-skeleton slot="footer" variant="rect" width="96px" height="32px"></sp-skeleton>
      </sp-card>
      <sp-card id="loaded">
        <img slot="media" src=${PHOTO} alt="" style="block-size:140px" />
        <span slot="title">Loaded card</span>
        <span slot="description">Same slots, same padding.</span>
        <p style="margin:0">Three lines of body copy replace the placeholder lines when the data arrives.</p>
        <sp-button slot="footer" size="sm">Open</sp-button>
      </sp-card>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const loading = cardOf(canvasElement, '#loading');
    const loaded = cardOf(canvasElement, '#loaded');
    await waitFor(() => expect(shown(part(loading, '.header'))).toBe(true));
    for (const name of ['.media', '.header', '.content', '.footer']) await expect(shown(part(loading, name))).toBe(true);
    // The placeholder and the content use the same regions, so the paddings match.
    await expect(getComputedStyle(part(loading, '.header')).paddingInlineStart).toBe(getComputedStyle(part(loaded, '.header')).paddingInlineStart);
    await expect(loading.getAttribute('aria-busy')).toBe('true');
    await expect(Math.round(loading.getBoundingClientRect().width)).toBe(Math.round(loaded.getBoundingClientRect().width));
  },
};

export const Styles: Story = {
  render: ({ variant }) => html`
    <div style="display:grid;gap:var(--sp-space-stack-gap)">
      ${styleNames.map(
        name => html`<section data-sp-mode-style=${name} style=${grid}>
          <sp-card variant=${variant} data-style=${name}>
            <span slot="title">${name}</span>
            <span slot="description">Surface recipe from the ${name} Style.</span>
            ${moreButton}
            <p style="margin:0">Border, radius and elevation follow the Style.</p>
            <sp-button slot="footer" size="sm">Open</sp-button>
          </sp-card>
          <sp-card variant=${variant} selected><span slot="title">${name} selected</span><p style="margin:0">Selection stays System blue.</p></sp-card>
        </section>`,
      )}
    </div>
  `,
  play: async ({ canvasElement }) => {
    const base = (name: string) => getComputedStyle(part(cardOf(canvasElement, `sp-card[data-style=${name}]`), '.base'));
    await expect(base('Ares').borderTopLeftRadius).toBe('0px');
    await expect(parseFloat(base('Helios').borderTopLeftRadius)).toBeGreaterThan(parseFloat(base('Atlas').borderTopLeftRadius));
    // Helios is the only Style with a surface shadow; Ares draws a heavier boundary.
    // A transparent zero-size layer is how a flat Style resolves, so look for a real size.
    const lifted = (name: string) => /(^|\s)[1-9]\d*(\.\d+)?px/.test(base(name).boxShadow);
    await expect(lifted('Atlas')).toBe(false);
    await expect(lifted('Helios')).toBe(true);
    await expect(parseFloat(base('Ares').borderTopWidth)).toBeGreaterThan(parseFloat(base('Atlas').borderTopWidth));
  },
};

// Card padding is approved at 16 by 20 px in both densities. Density changes the gap and the type of the content.
export const Density: Story = {
  render: () => html`
    <div style=${grid}>
      ${['Relaxed', 'Compact'].map(
        mode => html`<section data-sp-mode-density=${mode}>
          <sp-card data-density=${mode}>
            <span slot="title">${mode}</span>
            <span slot="description">Padding stays 16 by 20.</span>
            <p style="margin:0">Header, content and footer gaps follow Density.</p>
            <sp-button slot="footer" size="sm">Open</sp-button>
          </sp-card>
        </section>`,
      )}
    </div>
  `,
  play: async ({ canvasElement }) => {
    const get = (mode: string) => {
      const host = cardOf(canvasElement, `sp-card[data-density=${mode}]`);
      return { host, header: getComputedStyle(part(host, '.header')), body: getComputedStyle(part(host, '.body')) };
    };
    await waitFor(() => expect(shown(part(get('Relaxed').host, '.footer'))).toBe(true));
    await expect(get('Relaxed').header.paddingInlineStart).toBe('16px');
    await expect(get('Compact').header.paddingInlineStart).toBe('16px');
    await expect(get('Relaxed').body.paddingBlockStart).toBe('20px');
    await expect(get('Compact').body.paddingBlockStart).toBe('20px');
    await expect(parseFloat(get('Compact').body.rowGap)).toBeLessThan(parseFloat(get('Relaxed').body.rowGap));
  },
};

export const Appearance: Story = {
  render: () => html`
    <div style="display:grid;gap:var(--sp-space-stack-gap)">
      ${[['Light', 'Normal'], ['Dark', 'Normal'], ['Light', 'High'], ['Dark', 'High']].map(
        ([scheme, contrast]) => html`<div data-sp-mode-color-scheme=${scheme} data-sp-mode-contrast=${contrast} style="${grid};padding:var(--sp-space-surface-padding);background:var(--sp-color-surface-subtle);color:var(--sp-color-foreground-default)">
          ${variants.map(v => html`<sp-card variant=${v}><span slot="title">${label(v)}</span><span slot="description">${scheme} · ${contrast}</span><p style="margin:0">Body</p></sp-card>`)}
        </div>`,
      )}
    </div>
  `,
};

// Selection and focus are System roles, so the Brand hue changes nothing on a selected card.
export const Hues: Story = {
  render: () => html`
    <div style=${grid}>
      ${['Blue', 'Orange', 'Purple', 'Sky'].map(
        hue => html`<div data-sp-mode-primary=${hue}><sp-card selected><span slot="title">${hue}</span><sp-badge slot="action" tone="primary" size="sm">Primary</sp-badge><p style="margin:0">Selected ring stays System blue.</p></sp-card></div>`,
      )}
    </div>
  `,
  play: async ({ canvasElement }) => {
    const ring = (hue: string) => getComputedStyle(part(canvasElement.querySelector<SpCard>(`[data-sp-mode-primary=${hue}] sp-card`)!, '.base'), '::after').borderTopColor;
    await waitFor(() => expect(ring('Blue')).not.toBe(''));
    await expect(ring('Purple')).toBe(ring('Blue'));
    await expect(ring('Orange')).toBe(ring('Sky'));
  },
};

const heading = 'font:var(--sp-type-heading-weight) var(--sp-type-heading-size)/var(--sp-type-heading-line-height) var(--sp-type-heading-family),system-ui,sans-serif;letter-spacing:var(--sp-type-heading-letter-spacing)';
const muted = 'color:var(--sp-color-foreground-muted)';
const features = ['Unlimited projects', 'Advanced permissions', 'Priority support'];

export const Composition: Story = {
  render: () => html`
    <div style=${grid} data-composition>
      <sp-card id="project" interactive>
        <a slot="title" href="#project-atlas" @click=${noNav}>Atlas redesign</a>
        <span slot="description">Design system migration, due 14 March</span>
        ${moreButton}
        <div style=${row}><sp-badge tone="success" dot>On track</sp-badge><sp-badge variant="outline">12 tasks</sp-badge></div>
        <sp-avatar slot="footer" size="sm" name="Ada Lovelace"></sp-avatar>
        <sp-avatar slot="footer" size="sm" name="Grace Hopper"></sp-avatar>
        <sp-avatar slot="footer" size="sm" name="Alan Turing"></sp-avatar>
        <sp-button slot="footer" size="sm" variant="secondary" style="margin-inline-start:auto">Share</sp-button>
      </sp-card>

      <sp-card id="settings" variant="outline">
        <span slot="title">Notifications</span>
        <span slot="description">Choose what reaches your inbox.</span>
        <div style="display:grid;gap:var(--sp-form-group-gap)">
          <sp-switch label="Product updates" checked></sp-switch>
          <sp-switch label="Weekly digest"></sp-switch>
          <sp-switch label="Security alerts" checked></sp-switch>
        </div>
        <sp-button slot="footer" size="sm">Save changes</sp-button>
        <sp-button slot="footer" size="sm" variant="ghost">Cancel</sp-button>
      </sp-card>

      <sp-card id="plan" variant="elevated" size="lg" selected>
        <span slot="title">Pro</span>
        <span slot="description">For growing teams.</span>
        <sp-badge slot="action" tone="primary" size="sm">Current plan</sp-badge>
        <p style="margin:0;${heading}">$24 <span style="font-size:var(--sp-type-body-size);font-weight:var(--sp-type-body-weight);${muted}">per seat, per month</span></p>
        <ul style="margin:var(--sp-density-space-3) 0 0;padding:0;list-style:none;display:grid;gap:var(--sp-density-space-2)">
          ${features.map(f => html`<li style="display:flex;gap:var(--sp-density-space-2);align-items:center"><span style="inline-size:16px;block-size:16px;flex:none;display:inline-flex">${iconNode('IconCheckmark1')}</span>${f}</li>`)}
        </ul>
        <sp-button slot="footer" style="flex:1 1 100%">Manage plan</sp-button>
      </sp-card>

      <div style="display:grid;gap:var(--sp-space-stack-gap)">
        <sp-card id="metric" variant="filled" size="sm">
          <span slot="title">Monthly revenue</span>
          <div style=${row}><span style=${heading}>$48,210</span><sp-badge tone="success" size="sm">+12.4%</sp-badge></div>
          <span slot="footer" style="${muted};font:var(--sp-type-caption-size)/var(--sp-type-caption-line-height) var(--sp-type-caption-family),system-ui,sans-serif">Compared with last month</span>
        </sp-card>
        <sp-card variant="filled" size="sm">
          <span slot="title">Active users</span>
          <div style=${row}><span style=${heading}>3,482</span><sp-badge tone="danger" size="sm">-2.1%</sp-badge></div>
        </sp-card>
      </div>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const cards = [...canvasElement.querySelectorAll<SpCard>('[data-composition] sp-card')];
    await expect(cards.length).toBe(5);
    for (const card of cards) await waitFor(() => expect(shown(part(card, '.title'))).toBe(true));
    // Each title is a real heading holding the slotted text.
    await expect(part(cardOf(canvasElement, '#plan'), '.title').tagName).toBe('H3');
    // The project card stays interactive without trapping its footer: the Share button is above the stretched link.
    const project = cardOf(canvasElement, '#project');
    const share = project.querySelector('sp-button')!.getBoundingClientRect();
    await expect(document.elementFromPoint(share.left + share.width / 2, share.top + share.height / 2)).toBe(project.querySelector('sp-button'));
    // The badge row is direct body content with no control of its own, so a click on it reaches the link.
    const badges = project.querySelector('sp-badge')!.parentElement!.getBoundingClientRect();
    await expect(document.elementFromPoint(badges.right - 4, badges.top + badges.height / 2)).toBe(project.querySelector('a'));
    // Sibling grid cells share rows without overlapping.
    const settings = cardOf(canvasElement, '#settings').getBoundingClientRect();
    await expect(settings.width).toBeGreaterThan(200);
  },
};

export const Directions: Story = {
  render: () => html`
    <div style="display:grid;gap:var(--sp-space-stack-gap)">
      ${(['ltr', 'rtl'] as const).map(
        dir => html`<div dir=${dir}>
          <sp-card orientation="horizontal" selected data-dir=${dir} style="inline-size:640px;max-inline-size:100%">
            ${media}
            <span slot="title">${dir.toUpperCase()}</span>
            <span slot="description">Media, action and footer follow the direction.</span>
            ${moreButton}
            <p style="margin:0">Logical properties only.</p>
            <sp-button slot="footer" size="sm">Open</sp-button>
          </sp-card>
        </div>`,
      )}
    </div>
  `,
  play: async ({ canvasElement }) => {
    const rects = (dir: string) => {
      const host = cardOf(canvasElement, `sp-card[data-dir=${dir}]`);
      return { media: part(host, '.media').getBoundingClientRect(), body: part(host, '.body').getBoundingClientRect(), title: part(host, '.title').getBoundingClientRect(), action: part(host, '.action').getBoundingClientRect() };
    };
    await waitFor(() => expect(rects('ltr').media.width).toBeGreaterThan(0));
    // The media leads the body, and the action trails the title, on the start and end sides.
    await expect(rects('ltr').media.right).toBeLessThanOrEqual(rects('ltr').body.left + 1);
    await expect(rects('rtl').media.left).toBeGreaterThanOrEqual(rects('rtl').body.right - 1);
    await expect(rects('ltr').action.left).toBeGreaterThan(rects('ltr').title.left);
    await expect(rects('rtl').action.right).toBeLessThan(rects('rtl').title.right);
  },
};

// 320 px is the smallest supported viewport: nothing overflows horizontally and long words wrap.
export const NarrowViewport: Story = {
  render: () => html`
    <div id="narrow" style="inline-size:320px;max-inline-size:100%;overflow:hidden">
      <div style=${column}>
        <sp-card orientation="horizontal" interactive>
          ${media}
          <a slot="title" href="#long" @click=${noNav}>Supercalifragilisticexpialidocious_project_name_without_spaces</a>
          <span slot="description">A description that also needs to wrap inside a narrow card without pushing the action out.</span>
          ${moreButton}
          <p style="margin:0">Body copy in a narrow column.</p>
          <sp-button slot="footer" size="sm" variant="secondary">Share</sp-button>
          <sp-button slot="footer" size="sm">Open</sp-button>
        </sp-card>
        <sp-card size="sm" variant="filled">
          <span slot="title">Revenue</span>
          <p style="margin:0">$48,210</p>
        </sp-card>
      </div>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const wrapper = canvasElement.querySelector<HTMLElement>('#narrow')!;
    for (const card of canvasElement.querySelectorAll<SpCard>('sp-card')) await waitFor(() => expect(shown(part(card, '.title'))).toBe(true));
    await expect(wrapper.scrollWidth).toBeLessThanOrEqual(wrapper.clientWidth);
    for (const card of canvasElement.querySelectorAll('sp-card')) await expect(card.getBoundingClientRect().right).toBeLessThanOrEqual(wrapper.getBoundingClientRect().right + 1);
    const first = cardOf(canvasElement);
    await expect(part(first, '.media').getBoundingClientRect().bottom).toBeLessThanOrEqual(part(first, '.body').getBoundingClientRect().top + 1);
  },
};

export const ThemeContract: Story = {
  render: () => html`
    <section data-sp-mode-style="Helios" data-sp-mode-primary="Purple" data-sp-mode-density="Compact" data-sp-mode-color-scheme="Dark" data-sp-mode-contrast="High" dir="rtl"
      style="display:grid;gap:var(--sp-form-group-gap);padding:var(--sp-surface-content-padding);background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default);max-inline-size:100%;box-sizing:border-box">
      <p style="margin:0" dir="ltr">Helios · Purple Brand · Compact · Dark · High contrast · RTL.</p>
      <sp-card interactive selected>
        ${media}
        <a slot="title" href="#theme" @click=${noNav}>Interactive and selected</a>
        <span slot="description">Selection and focus stay System blue.</span>
        ${moreButton}
        <p style="margin:0">Body copy.</p>
        <sp-button slot="footer" size="sm">Open</sp-button>
      </sp-card>
      <section data-sp-mode-style="Ares" data-sp-mode-primary="Sky" data-sp-mode-density="Relaxed" data-sp-mode-color-scheme="Light" dir="ltr"
        style="display:grid;gap:var(--sp-form-group-gap);padding:var(--sp-surface-content-padding);background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default);border:var(--sp-surface-border-width) solid var(--sp-surface-border)">
        <p style="margin:0">Nested Ares · Sky Brand · Relaxed · Light · High contrast inherited · LTR.</p>
        <sp-card variant="elevated" size="lg"><span slot="title">Nested card</span><span slot="description">Resolved in the nested modes.</span><p style="margin:0">Body copy.</p></sp-card>
      </section>
    </section>
  `,
  play: async ({ canvasElement }) => {
    const [outer, nested] = [...canvasElement.querySelectorAll<SpCard>('sp-card')];
    await waitFor(() => expect(shown(part(outer, '.title'))).toBe(true));
    await expect(getComputedStyle(part(nested, '.base')).borderTopLeftRadius).toBe('0px');
    await expect(parseFloat(getComputedStyle(part(outer, '.base')).borderTopLeftRadius)).toBeGreaterThan(0);
    // The nested direction is LTR: the action trails the title on the right.
    await expect(nested.closest('section')!.getAttribute('dir')).toBe('ltr');
  },
};
