import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { iconNode } from '../../../.storybook/icons.js';
import './define.js';
import '../button/define.js';
import type { BreadcrumbItem, BreadcrumbNavigateDetail, BreadcrumbSeparator, BreadcrumbSize, SpBreadcrumb } from './sp-breadcrumb.js';

type Args = { size: BreadcrumbSize; separator: BreadcrumbSeparator; maxItems: number; itemsBeforeCollapse: number; label: string; onNavigate: (event: Event) => void };

// Links go nowhere real: every story cancels `sp-breadcrumb-navigate`, which is also how an app routes.
const route = (log?: (event: Event) => void) => (event: Event) => { event.preventDefault(); log?.(event); };

const trail: BreadcrumbItem[] = [
  { label: 'Workspace', href: '#/workspace', value: 'workspace' },
  { label: 'Projects', href: '#/workspace/projects', value: 'projects' },
  { label: 'Aurora redesign', href: '#/workspace/projects/aurora', value: 'aurora' },
  { label: 'Settings', value: 'settings' },
];
const deep: BreadcrumbItem[] = [
  { label: 'Workspace', href: '#/workspace', value: 'workspace' },
  { label: 'Projects', href: '#/workspace/projects', value: 'projects' },
  { label: 'Customer research', href: '#/workspace/projects/research', value: 'research' },
  { label: 'Interview round 4', href: '#/workspace/projects/research/round-4', value: 'round-4' },
  { label: 'Participants', href: '#/workspace/projects/research/round-4/participants', value: 'participants' },
  { label: 'Settings', value: 'settings' },
];
const long: BreadcrumbItem[] = [
  { label: 'Northwind Traders international wholesale accounts workspace', href: '#/a', value: 'a' },
  { label: 'Quarterly enterprise renewal and expansion planning for the EMEA region', href: '#/b', value: 'b' },
  { label: 'Procurement committee review notes and open follow-up questions from legal', value: 'c' },
];

const meta: Meta<Args> = {
  title: 'Components/Breadcrumb', component: 'sp-breadcrumb',
  args: { size: 'md', separator: 'chevron', maxItems: 0, itemsBeforeCollapse: 1, label: 'Breadcrumb', onNavigate: fn() },
  argTypes: {
    size: { control: 'inline-radio', options: ['md', 'sm'] },
    separator: { control: 'inline-radio', options: ['chevron', 'slash', '>', '|'] },
    maxItems: { control: { type: 'number', min: 0, max: 8 }, description: 'Most steps shown before the middle collapses into the ellipsis menu. 0 never collapses.' },
    itemsBeforeCollapse: { control: { type: 'number', min: 0, max: 4 } },
    onNavigate: { table: { disable: true } },
  },
  render: a => html`<sp-breadcrumb label=${a.label} size=${a.size} separator=${a.separator} max-items=${a.maxItems} items-before-collapse=${a.itemsBeforeCollapse} .items=${deep} @sp-breadcrumb-navigate=${route(a.onNavigate)}></sp-breadcrumb>`,
  parameters: { layout: 'padded', docs: { description: { component: 'The page hierarchy of an app: a labelled `nav` with an ordered list. Steps come from the `items` property or `sp-breadcrumb-item` children, and the whole trail renders in one shadow root so ui-sdk Menu can bind the overflow menu. Every step with an `href` is a real link, and the last step (or the one marked `current`) is the current page with `aria-current="page"`, not a link. A plain click fires the cancelable `sp-breadcrumb-navigate` so an SPA router can take over; modifier clicks, middle click and `target` links stay with the browser. `max-items` collapses the middle into an ellipsis button that opens a menu of the hidden steps as links; Escape closes it and returns focus to the button. Long labels truncate and a native `title` shows the full text while clipped. Leading icons go in `slot="icon-<value>"`, and `separator` takes `chevron`, `slash`, any text, or a `slot="separator"` template. Style sets the link radius and focus shape, density sets type and spacing, and the chevron and slash mirror in right-to-left text.' } } },
};
export default meta;
type Story = StoryObj<Args>;

const stack = 'display:grid;gap:var(--sp-space-section-gap);max-inline-size:100%';
const ready = async (host: SpBreadcrumb) => { await host.updateComplete; await waitFor(() => expect(host.shadowRoot!.querySelectorAll('li').length).toBeGreaterThan(0)); };
const readyMenu = async (host: SpBreadcrumb) => { await ready(host); await customElements.whenDefined('ui-menu'); await waitFor(() => expect(trigger(host).getAttribute('aria-haspopup')).toBe('menu')); };
const rows = (host: SpBreadcrumb) => [...host.shadowRoot!.querySelectorAll<HTMLElement>('ol > li')];
const links = (host: SpBreadcrumb) => [...host.shadowRoot!.querySelectorAll<HTMLAnchorElement>('ol a.link')];
const labels = (host: SpBreadcrumb) => [...host.shadowRoot!.querySelectorAll<HTMLElement>('ol .label')].map(el => el.textContent!.trim());
const trigger = (host: SpBreadcrumb) => host.shadowRoot!.querySelector<HTMLButtonElement>('button.ellipsis')!;
const menuOf = (host: SpBreadcrumb) => host.shadowRoot!.querySelector<HTMLElement>('ui-menu-content')!;
const menuLinks = (host: SpBreadcrumb) => [...menuOf(host).querySelectorAll<HTMLAnchorElement>('a')];
const separators = (host: SpBreadcrumb) => [...host.shadowRoot!.querySelectorAll<HTMLElement>('.separator')];
// "Open" is what a person sees: laid out, painted, opaque.
const shown = (el: HTMLElement) => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0.9; };
const px = (value: string) => parseFloat(value);
// The spy is shared by every story in the file, so each play function starts from zero calls.
const fresh = (args: Args) => (args.onNavigate as ReturnType<typeof fn>).mockClear();

export const Playground: Story = { play: async ({ canvasElement, args }) => {
  fresh(args);
  const host = canvasElement.querySelector<SpBreadcrumb>('sp-breadcrumb')!;
  await ready(host);
  const nav = host.shadowRoot!.querySelector('nav')!;
  await expect(nav.getAttribute('aria-label')).toBe('Breadcrumb');
  await expect(nav.querySelector('ol')).toBeTruthy();
  await expect(rows(host).length).toBe(6);
  // The last item is the current page: marked, visible and not a link.
  const last = rows(host).at(-1)!;
  const page = last.querySelector('[aria-current="page"]')!;
  await expect(page.textContent!.trim()).toBe('Settings');
  await expect(last.querySelector('a')).toBeNull();
  await expect(host.shadowRoot!.querySelectorAll('[aria-current]').length).toBe(1);
  await expect(links(host).map(a => a.getAttribute('href'))).toEqual(['#/workspace', '#/workspace/projects', '#/workspace/projects/research', '#/workspace/projects/research/round-4', '#/workspace/projects/research/round-4/participants']);
  // A plain click reports the step and lets the app route.
  await userEvent.click(links(host)[1]);
  await expect(args.onNavigate).toHaveBeenCalledTimes(1);
  const detail = (args.onNavigate as ReturnType<typeof fn>).mock.calls[0][0].detail as BreadcrumbNavigateDetail;
  await expect(detail.href).toBe('#/workspace/projects');
  await expect(detail.index).toBe(1);
  await expect(detail.source).toBe('link');
} };

export const Routing: Story = {
  parameters: { docs: { description: { story: 'A plain click or Enter on a link fires `sp-breadcrumb-navigate`; cancel it to route in an SPA. A click with Ctrl, Meta, Shift or Alt, a non-primary button, or a link with `target="_blank"` is left to the browser, so new tab and middle click work.' } } },
  render: a => html`<sp-breadcrumb .items=${[...trail.slice(0, 2), { label: 'Docs', href: '#/docs', target: '_blank' }, trail[3]]} @sp-breadcrumb-navigate=${a.onNavigate}></sp-breadcrumb>`,
  play: async ({ canvasElement, args }) => {
    fresh(args);
    // The browser would follow an unprevented link, so cancel the default after the component has decided.
    const stop = (event: Event) => event.preventDefault();
    canvasElement.addEventListener('click', stop);
    const host = canvasElement.querySelector<SpBreadcrumb>('sp-breadcrumb')!;
    await ready(host);
    const [first, , docs] = links(host);
    await userEvent.click(first);
    await expect(args.onNavigate).toHaveBeenCalledTimes(1);
    // Modifier click and `target="_blank"` links are not intercepted.
    // user-event does not hold a modifier across separate calls, so dispatch the clicks a browser would send.
    const click = (init: MouseEventInit) => first.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, cancelable: true, ...init }));
    click({ ctrlKey: true }); click({ metaKey: true }); click({ shiftKey: true }); click({ button: 1 });
    await userEvent.click(docs);
    await expect(args.onNavigate).toHaveBeenCalledTimes(1);
    // Enter on a focused link is a click.
    first.focus();
    await userEvent.keyboard('{Enter}');
    await expect(args.onNavigate).toHaveBeenCalledTimes(2);
    canvasElement.removeEventListener('click', stop);
  },
};

export const Sizes: Story = {
  render: () => html`<div style=${stack}><sp-breadcrumb label="Medium" size="md" .items=${trail}></sp-breadcrumb><sp-breadcrumb label="Small" size="sm" .items=${trail}></sp-breadcrumb></div>`,
  play: async ({ canvasElement }) => {
    const [md, sm] = [...canvasElement.querySelectorAll<SpBreadcrumb>('sp-breadcrumb')];
    await ready(md); await ready(sm);
    const font = (host: SpBreadcrumb) => px(getComputedStyle(host.shadowRoot!.querySelector('.label')!).fontSize);
    await expect(font(sm)).toBeLessThan(font(md));
    await expect(sm.getBoundingClientRect().height).toBeLessThan(md.getBoundingClientRect().height);
  },
};

export const WithIcons: Story = {
  parameters: { docs: { description: { story: 'A leading icon is a child with `slot="icon-<value>"`, where `value` is the item value or its index. Icons are decorative and hidden from assistive technology. This example reads `sp-breadcrumb-item` carriers.' } } },
  render: () => html`<sp-breadcrumb label="Project">
    ${iconNode('IconHome', 'icon-workspace')}${iconNode('IconFolder1', 'icon-projects')}${iconNode('IconSettingsGear1', 'icon-settings')}
    <sp-breadcrumb-item value="workspace" label="Workspace" href="#/workspace"></sp-breadcrumb-item>
    <sp-breadcrumb-item value="projects" label="Projects" href="#/workspace/projects"></sp-breadcrumb-item>
    <sp-breadcrumb-item value="aurora" href="#/workspace/projects/aurora">Aurora redesign</sp-breadcrumb-item>
    <sp-breadcrumb-item value="settings" label="Settings"></sp-breadcrumb-item>
  </sp-breadcrumb>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpBreadcrumb>('sp-breadcrumb')!;
    await ready(host);
    await expect(labels(host)).toEqual(['Workspace', 'Projects', 'Aurora redesign', 'Settings']);
    // The carriers are hidden: the trail is rendered by the parent, never twice.
    for (const item of host.querySelectorAll('sp-breadcrumb-item')) await expect(item.getClientRects().length).toBe(0);
    const icons = [...host.shadowRoot!.querySelectorAll<HTMLElement>('.icon')];
    await waitFor(() => expect(icons.map(i => i.hasAttribute('data-filled'))).toEqual([true, true, false, true]));
    for (const icon of icons.filter(i => i.hasAttribute('data-filled'))) {
      await expect(icon.getAttribute('aria-hidden')).toBe('true');
      const svg = host.querySelector<SVGElement>(`svg[slot="${(icon.firstElementChild as HTMLSlotElement).name}"]`)!;
      await expect(svg.getBoundingClientRect().width).toBeGreaterThan(8);
    }
  },
};

export const Collapsed: Story = {
  parameters: { docs: { description: { story: '`max-items` keeps that many steps and hides the middle behind an ellipsis button. `items-before-collapse` (default 1) steps stay at the start. The menu lists the hidden steps as real links. Open it with click, Enter, Space or Arrow Down; Arrow keys move, Enter follows a link, Escape closes and returns focus to the button.' } } },
  render: a => html`<sp-breadcrumb label="Participants" max-items="4" .items=${deep} @sp-breadcrumb-navigate=${route(a.onNavigate)}></sp-breadcrumb>`,
  play: async ({ canvasElement, args }) => {
    fresh(args);
    const host = canvasElement.querySelector<SpBreadcrumb>('sp-breadcrumb')!;
    await readyMenu(host);
    // Six steps, four allowed: the first, an ellipsis, then the last three.
    await expect(labels(host)).toEqual(['Workspace', 'Interview round 4', 'Participants', 'Settings']);
    await expect(rows(host).length).toBe(5);
    await expect(trigger(host).getAttribute('aria-label')).toBe('Show hidden pages');
    await expect(trigger(host).getAttribute('aria-haspopup')).toBe('menu');
    await expect(shown(menuOf(host))).toBe(false);
    // The ellipsis opens a menu of the hidden steps.
    await userEvent.click(trigger(host));
    await waitFor(() => expect(shown(menuOf(host))).toBe(true));
    await expect(trigger(host).getAttribute('aria-expanded')).toBe('true');
    await expect(menuLinks(host).map(a => a.textContent!.trim())).toEqual(['Projects', 'Customer research']);
    await expect(menuLinks(host).map(a => a.getAttribute('href'))).toEqual(['#/workspace/projects', '#/workspace/projects/research']);
    // Choosing one reports the step at its place in the full trail.
    await userEvent.click(menuLinks(host)[1]);
    await expect(args.onNavigate).toHaveBeenCalledTimes(1);
    const detail = (args.onNavigate as ReturnType<typeof fn>).mock.calls[0][0].detail as BreadcrumbNavigateDetail;
    await expect([detail.href, detail.index, detail.source]).toEqual(['#/workspace/projects/research', 2, 'menu']);
    await waitFor(() => expect(shown(menuOf(host))).toBe(false));
  },
};

export const CollapsedKeyboard: Story = {
  parameters: { docs: { description: { story: 'Focus is on the ellipsis button. Enter opens the menu with the first hidden step highlighted, Arrow keys move, Escape closes and focus returns to the button. A real Tab traversal across the shadow boundary is covered by the end-to-end suite.' } } },
  render: a => html`<sp-breadcrumb label="Participants" max-items="3" .items=${deep} @sp-breadcrumb-navigate=${route(a.onNavigate)}></sp-breadcrumb>`,
  play: async ({ canvasElement, args }) => {
    fresh(args);
    const host = canvasElement.querySelector<SpBreadcrumb>('sp-breadcrumb')!;
    await readyMenu(host);
    trigger(host).focus();
    await expect(host.shadowRoot!.activeElement).toBe(trigger(host));
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(shown(menuOf(host))).toBe(true));
    await expect(menuLinks(host).length).toBe(3);
    // Escape closes and focus returns to the button.
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(shown(menuOf(host))).toBe(false));
    await waitFor(() => expect(host.shadowRoot!.activeElement).toBe(trigger(host)));
    // Arrow Down opens too, and the arrows move through the hidden steps.
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(shown(menuOf(host))).toBe(true));
    await waitFor(() => expect(host.shadowRoot!.activeElement?.closest('ui-menu-item')).toBeTruthy());
    const first = host.shadowRoot!.activeElement!;
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(host.shadowRoot!.activeElement).not.toBe(first));
    // Enter follows the highlighted link and the menu closes.
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(args.onNavigate).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(shown(menuOf(host))).toBe(false));
  },
};

export const EllipsisHitArea: Story = {
  parameters: { docs: { description: { story: 'The ellipsis is a small control with an invisible 44px hit area, so a touch just above or below it still opens the menu. Links get the same enlargement in height.' } } },
  render: () => html`<div style="${stack};padding:var(--sp-density-space-6)"><sp-breadcrumb label="Medium" max-items="3" .items=${deep}></sp-breadcrumb><sp-breadcrumb label="Small" size="sm" max-items="3" .items=${deep}></sp-breadcrumb></div>`,
  play: async ({ canvasElement }) => {
    for (const host of canvasElement.querySelectorAll<SpBreadcrumb>('sp-breadcrumb')) {
      await ready(host);
      const button = trigger(host), box = button.getBoundingClientRect();
      const x = box.left + box.width / 2;
      await expect(host.shadowRoot!.elementFromPoint(x, box.top - 8)).toBe(button);
      await expect(host.shadowRoot!.elementFromPoint(x, box.bottom + 8)).toBe(button);
      await expect(host.shadowRoot!.elementFromPoint(box.left - 8, box.top + box.height / 2)).toBe(button);
      const link = links(host)[0], lbox = link.getBoundingClientRect();
      await expect(host.shadowRoot!.elementFromPoint(lbox.left + lbox.width / 2, lbox.top - 8)).toBe(link);
    }
  },
};

export const Separators: Story = {
  parameters: { docs: { description: { story: '`separator` is `chevron` (default), `slash`, or any text. A child with `slot="separator"` is a template that is cloned into every separator. Separators are decorative: `aria-hidden`, not in the list item count, and the chevron and slash mirror in right-to-left text.' } } },
  render: () => html`<div style=${stack}>
    <sp-breadcrumb label="Chevron" .items=${trail}></sp-breadcrumb>
    <sp-breadcrumb label="Slash" separator="slash" .items=${trail}></sp-breadcrumb>
    <sp-breadcrumb label="Text" separator=">" .items=${trail}></sp-breadcrumb>
    <sp-breadcrumb label="Custom" .items=${trail}><span slot="separator">•</span></sp-breadcrumb>
  </div>`,
  play: async ({ canvasElement }) => {
    const [chevron, slash, text, custom] = [...canvasElement.querySelectorAll<SpBreadcrumb>('sp-breadcrumb')];
    for (const host of [chevron, slash, text, custom]) {
      await ready(host);
      await expect(separators(host).length).toBe(3);
      for (const sep of separators(host)) await expect(sep.getAttribute('aria-hidden')).toBe('true');
      // A list item is a step, so separators add no items.
      await expect(rows(host).length).toBe(4);
    }
    await expect(separators(chevron)[0].dataset.kind).toBe('chevron');
    await expect(shown(separators(chevron)[0])).toBe(true);
    await expect(getComputedStyle(separators(chevron)[0], '::before').maskImage).not.toBe('none');
    await expect(separators(slash)[0].dataset.kind).toBe('slash');
    await expect(getComputedStyle(separators(slash)[0], '::before').content).toContain('/');
    await expect(separators(text).map(s => s.textContent!.trim())).toEqual(['>', '>', '>']);
    await expect(separators(custom).map(s => s.textContent!.trim())).toEqual(['•', '•', '•']);
    // The template itself is not shown.
    await expect(custom.querySelector<HTMLElement>('[slot="separator"]')!.getBoundingClientRect().width).toBe(0);
  },
};

export const LongLabels: Story = {
  parameters: { docs: { description: { story: 'Labels never wrap or push the trail out of its container. They truncate with an ellipsis and, only while clipped, carry a native `title` with the full text. Combine with `max-items` for deep trails.' } } },
  render: () => html`<div style="max-inline-size:420px"><sp-breadcrumb label="Procurement" .items=${long}></sp-breadcrumb></div>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpBreadcrumb>('sp-breadcrumb')!;
    await ready(host);
    const box = host.getBoundingClientRect();
    const list = host.shadowRoot!.querySelector('ol')!;
    await expect(list.scrollWidth).toBeLessThanOrEqual(Math.ceil(box.width));
    const clipped = [...host.shadowRoot!.querySelectorAll<HTMLElement>('.label')];
    await waitFor(() => { for (const el of clipped) expect(el.getAttribute('title')).toBe(el.textContent!.trim()); });
    for (const el of clipped) {
      await expect(el.scrollWidth).toBeGreaterThan(el.clientWidth);
      await expect(getComputedStyle(el).textOverflow).toBe('ellipsis');
    }
    // A label that fits has no title.
    host.items = [{ label: 'Home', href: '#/' }, { label: 'Settings' }];
    await host.updateComplete;
    await waitFor(() => expect(host.shadowRoot!.querySelectorAll('.label[title]').length).toBe(0));
  },
};

const styleNames = ['Atlas', 'Selene', 'Helios', 'Ares'];
export const Styles: Story = {
  render: () => html`<div style=${stack}>${styleNames.map(style => html`<section data-sp-mode-style=${style} style="display:grid;gap:var(--sp-space-stack-gap)"><span>${style}</span><sp-breadcrumb label=${style} max-items="3" .items=${deep}></sp-breadcrumb></section>`)}</div>`,
  play: async ({ canvasElement }) => {
    const hosts = [...canvasElement.querySelectorAll<SpBreadcrumb>('sp-breadcrumb')];
    for (const host of hosts) await ready(host);
    // The link and the ellipsis follow the Style Button radius: 8, 12, pill, 0.
    const radius = (host: SpBreadcrumb) => px(getComputedStyle(links(host)[0]).borderTopLeftRadius);
    await expect(radius(hosts[0])).toBe(8);
    await expect(radius(hosts[1])).toBe(12);
    await expect(radius(hosts[2])).toBeGreaterThan(100);
    await expect(radius(hosts[3])).toBe(0);
    await expect(px(getComputedStyle(trigger(hosts[1])).borderTopLeftRadius)).toBe(12);
  },
};

export const Density: Story = {
  render: () => html`<div style=${stack}>${['Relaxed', 'Compact'].map(density => html`<section data-sp-mode-density=${density} style="display:grid;gap:var(--sp-space-stack-gap)"><span>${density}</span><sp-breadcrumb label=${density} max-items="3" .items=${deep}></sp-breadcrumb><sp-breadcrumb label=${density + ' small'} size="sm" .items=${trail}></sp-breadcrumb></section>`)}</div>`,
  play: async ({ canvasElement }) => {
    const [relaxed, , compact] = [...canvasElement.querySelectorAll<SpBreadcrumb>('sp-breadcrumb')];
    await ready(relaxed); await ready(compact);
    const metric = (host: SpBreadcrumb) => { const cs = getComputedStyle(host.shadowRoot!.querySelector('ol')!); return { gap: px(cs.columnGap), font: px(getComputedStyle(host.shadowRoot!.querySelector('.label')!).fontSize) }; };
    await expect(metric(relaxed).gap).toBeGreaterThan(metric(compact).gap);
    await expect(metric(relaxed).font).toBeGreaterThan(metric(compact).font);
  },
};

export const Composition: Story = {
  parameters: { docs: { description: { story: 'A page header: the breadcrumb above the title and the page actions. The current page repeats the title, so assistive technology hears the full path before the heading.' } } },
  render: a => html`<header style="display:grid;gap:var(--sp-space-stack-gap);padding-block-end:var(--sp-space-section-gap);border-block-end:var(--sp-border-width-default) solid var(--sp-color-border-default)">
    <sp-breadcrumb label="Page hierarchy" @sp-breadcrumb-navigate=${route(a.onNavigate)}>
      <sp-breadcrumb-item value="workspace" label="Workspace" href="#/workspace"></sp-breadcrumb-item>
      <sp-breadcrumb-item value="projects" label="Projects" href="#/workspace/projects"></sp-breadcrumb-item>
      <sp-breadcrumb-item value="aurora" label="Aurora redesign" href="#/workspace/projects/aurora"></sp-breadcrumb-item>
      <sp-breadcrumb-item value="settings" label="Settings"></sp-breadcrumb-item>
    </sp-breadcrumb>
    <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:var(--sp-space-control-gap)">
      <h1 style="margin:0;font:var(--sp-type-title-weight) var(--sp-type-title-size)/var(--sp-type-title-line-height) var(--sp-type-title-family),sans-serif;color:var(--sp-color-foreground-default)">Project settings</h1>
      <div style="display:flex;gap:var(--sp-space-control-gap)"><sp-button variant="secondary">Share</sp-button><sp-button>Save changes</sp-button></div>
    </div>
  </header>`,
  play: async ({ canvasElement, args }) => {
    fresh(args);
    const host = canvasElement.querySelector<SpBreadcrumb>('sp-breadcrumb')!;
    await ready(host);
    await expect(host.shadowRoot!.querySelector('nav')!.getAttribute('aria-label')).toBe('Page hierarchy');
    await expect(labels(host)).toEqual(['Workspace', 'Projects', 'Aurora redesign', 'Settings']);
    await userEvent.click(links(host)[0]);
    await expect(args.onNavigate).toHaveBeenCalledTimes(1);
  },
};

export const RTL: Story = {
  parameters: { docs: { description: { story: 'In right-to-left text the trail runs from the right, the chevron and slash mirror, and the overflow menu opens from the logical start.' } } },
  render: () => html`<div dir="rtl" style=${stack}><sp-breadcrumb label="مسار الصفحة" max-items="3" .items=${deep}></sp-breadcrumb><sp-breadcrumb label="Slash" separator="slash" .items=${trail}></sp-breadcrumb></div>`,
  play: async ({ canvasElement }) => {
    const [collapsed, slash] = [...canvasElement.querySelectorAll<SpBreadcrumb>('sp-breadcrumb')];
    await readyMenu(collapsed); await ready(slash);
    const [first, ...others] = rows(collapsed);
    await expect(first.getBoundingClientRect().left).toBeGreaterThan(others.at(-1)!.getBoundingClientRect().left);
    for (const host of [collapsed, slash]) await expect(getComputedStyle(separators(host)[0]).transform).toBe('matrix(-1, 0, 0, 1, 0, 0)');
    await userEvent.click(trigger(collapsed));
    await waitFor(() => expect(shown(menuOf(collapsed))).toBe(true));
    // The menu opens from the start edge of the button, which is its right edge in right-to-left text.
    await expect(Math.abs(menuOf(collapsed).getBoundingClientRect().right - trigger(collapsed).getBoundingClientRect().right)).toBeLessThan(40);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(shown(menuOf(collapsed))).toBe(false));
  },
};

export const NarrowViewport: Story = {
  parameters: { docs: { description: { story: 'A 320px column. The trail collapses, labels truncate, and nothing scrolls horizontally.' } } },
  render: a => html`<div style="inline-size:320px;max-inline-size:100%;outline:var(--sp-border-width-default) dashed var(--sp-color-border-default)"><sp-breadcrumb label="Procurement" max-items="3" .items=${[...deep.slice(0, 3), ...long.slice(0, 1), { label: 'Quarterly enterprise renewal and expansion planning for the EMEA region' }]} @sp-breadcrumb-navigate=${route(a.onNavigate)}></sp-breadcrumb></div>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpBreadcrumb>('sp-breadcrumb')!;
    await readyMenu(host);
    const box = host.getBoundingClientRect(), list = host.shadowRoot!.querySelector('ol')!;
    await expect(box.width).toBeLessThanOrEqual(320);
    await expect(list.scrollWidth).toBeLessThanOrEqual(Math.ceil(box.width));
    await expect(trigger(host)).toBeTruthy();
    await userEvent.click(trigger(host));
    await waitFor(() => expect(shown(menuOf(host))).toBe(true));
    // The menu stays inside the viewport.
    const menu = menuOf(host).getBoundingClientRect();
    await expect(menu.left).toBeGreaterThanOrEqual(0);
    await expect(menu.right).toBeLessThanOrEqual(window.innerWidth);
    await userEvent.keyboard('{Escape}');
  },
};

export const ThemeContract: Story = { render: () => html`<section data-sp-mode-style="Helios" data-sp-mode-primary="Purple" data-sp-mode-color-scheme="Dark" data-sp-mode-contrast="High" data-sp-mode-density="Compact" dir="rtl" style="display:grid;gap:var(--sp-space-section-gap);padding:var(--sp-space-surface-padding);background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default);max-inline-size:100%;box-sizing:border-box"><p dir="ltr" style="margin:0">Helios · Compact · Dark · High contrast · RTL</p><sp-breadcrumb label="Full" .items=${trail}></sp-breadcrumb><sp-breadcrumb label="Collapsed" max-items="3" .items=${deep}></sp-breadcrumb><div dir="ltr" data-sp-mode-style="Ares" data-sp-mode-density="Relaxed" data-sp-mode-color-scheme="Light" style="background:var(--sp-color-surface-default);padding:var(--sp-space-surface-padding)"><sp-breadcrumb label="Nested" size="sm" separator="slash" max-items="3" .items=${deep}></sp-breadcrumb></div></section>`,
  play: async ({ canvasElement }) => {
    const [full, collapsed, nested] = [...canvasElement.querySelectorAll<SpBreadcrumb>('sp-breadcrumb')];
    await readyMenu(collapsed); await ready(full); await ready(nested);
    await expect(getComputedStyle(links(full)[0]).borderTopLeftRadius).not.toBe('0px');
    await expect(px(getComputedStyle(links(nested)[0]).borderTopLeftRadius)).toBe(0);
    // Dark scheme: the current page is light text, and it differs from the muted links.
    await expect(getComputedStyle(full.shadowRoot!.querySelector('.page')!).color).not.toBe(getComputedStyle(links(full)[0]).color);
    await userEvent.click(trigger(collapsed));
    await waitFor(() => expect(shown(menuOf(collapsed))).toBe(true));
    // The menu is in the top layer but still takes the dark surface of the surrounding theme.
    await expect(getComputedStyle(menuOf(collapsed)).backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
    await userEvent.keyboard('{Escape}');
  } };
