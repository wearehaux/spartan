import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import './define.js';
import '../button/define.js';
import type { AvatarGroupItem, AvatarGroupOverflowDetail, AvatarGroupSize, AvatarGroupSpacing, AvatarGroupStackOrder, SpAvatarGroup } from './sp-avatar-group.js';

type Args = {
  label: string;
  size: AvatarGroupSize;
  spacing: AvatarGroupSpacing;
  stackOrder: AvatarGroupStackOrder;
  max: number;
  count: number;
  interactiveOverflow: boolean;
};

const sizes: AvatarGroupSize[] = ['sm', 'md', 'lg', 'xl'];
const spacings: AvatarGroupSpacing[] = ['tight', 'default', 'loose'];
const stackOrders: AvatarGroupStackOrder[] = ['last-on-top', 'first-on-top'];
const styleNames = ['Atlas', 'Selene', 'Helios', 'Ares'];
const row = 'display:flex;gap:var(--sp-form-group-gap);flex-wrap:wrap;align-items:center';
const PEOPLE = ['Ada Lovelace', 'Grace Hopper', 'Alan Turing', 'Katherine Johnson', 'Edsger Dijkstra', 'Margaret Hamilton', 'Linus Torvalds', 'Barbara Liskov'];
// Offline sample images, so stories and play tests never depend on the network.
const FILLS = ['#7c8cf8', '#f08a5d', '#4fb286', '#b86bd6'];
const photo = (index: number) =>
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="${FILLS[index % FILLS.length]}"/><circle cx="48" cy="38" r="16" fill="#fff"/><path d="M16 96c0-20 14-32 32-32s32 12 32 32z" fill="#fff"/></svg>`);
// Every other person has a photo, the rest fall back to initials.
const people = (count: number) => PEOPLE.slice(0, count).map((name, i) => html`<sp-avatar name=${name} src=${i % 2 === 0 ? photo(i) : ''}></sp-avatar>`);
const items = (count: number): AvatarGroupItem[] => PEOPLE.slice(0, count).map((name, i) => ({ name, src: i % 2 === 0 ? photo(i) : undefined }));

const meta: Meta<Args> = {
  title: 'Components/Avatar group',
  component: 'sp-avatar-group',
  args: { label: 'Collaborators', size: 'md', spacing: 'default', stackOrder: 'last-on-top', max: 3, count: 6, interactiveOverflow: false },
  argTypes: {
    size: { options: sizes, control: 'inline-radio' },
    spacing: { options: spacings, control: 'inline-radio' },
    stackOrder: { options: stackOrders, control: 'inline-radio' },
    max: { control: { type: 'number', min: 0, step: 1 }, description: 'Avatars to show. 0 shows all.' },
    count: { control: { type: 'number', min: 0, max: 8, step: 1 }, description: 'People rendered in the story.' },
  },
  render: a => html`<sp-avatar-group label=${a.label} size=${a.size} spacing=${a.spacing} stack-order=${a.stackOrder} max=${a.max} ?interactive-overflow=${a.interactiveOverflow}>${people(a.count)}</sp-avatar-group>`,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A row of overlapping avatars for the people attached to something: collaborators, assignees, team members, viewers. Fill it with slotted `sp-avatar` elements or pass an `items` array. `max` is the number of avatars shown; the rest are hidden and an overflow avatar shows `+N` with the accessible name "and N more". `size` (sm, md, lg, xl) is applied to slotted avatars that did not choose another size. `spacing` sets the overlap (tight, default, loose) as a share of the avatar size. Each avatar has a ring in the surface color, so overlaps read cleanly in every scheme and contrast, and the ring follows the avatar shape in every Style. Avatars are images, so a visually hidden summary ("Ada, Grace and 3 more") carries the names and the visual stack is hidden from assistive technology. With `interactive-overflow` the overflow avatar becomes a button (44px hit area) that fires `sp-avatar-group-overflow` so you can open a popover list. Set `--avatar-group-ring-color` when the group sits on a surface that is not the default surface.',
      },
    },
  },
};
export default meta;
type Story = StoryObj<Args>;

const groupAt = (canvas: HTMLElement, index = 0) => canvas.querySelectorAll<SpAvatarGroup>('sp-avatar-group')[index]!;
const isShown = (el: Element) => getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().width > 0;
const shownAvatars = (group: SpAvatarGroup) => Array.from(group.querySelectorAll('sp-avatar')).filter(isShown);
const summaryOf = (group: SpAvatarGroup) => group.shadowRoot!.querySelector('.sr')!.textContent!.trim();
const overflowText = (group: SpAvatarGroup) => group.shadowRoot!.querySelector('.overflow-text')?.textContent ?? null;
const overlapOf = (a: Element, b: Element) => {
  const [first, second] = [a.getBoundingClientRect(), b.getBoundingClientRect()];
  return first.right - second.left;
};

export const Playground: Story = {
  play: async ({ canvasElement, args }) => {
    const host = groupAt(canvasElement);
    await host.updateComplete;
    const root = host.shadowRoot!;
    // role="group" with the label, and a stack that assistive technology skips in favor of the summary.
    await expect(root.querySelector('.group')!.getAttribute('role')).toBe('group');
    await expect(root.querySelector('.group')!.getAttribute('aria-label')).toBe(args.label);
    await expect(root.querySelector('.stack')!.getAttribute('aria-hidden')).toBe('true');

    // max=3 of 6: three avatars really render, three do not, and the overflow avatar reads +3.
    await waitFor(() => expect(shownAvatars(host)).toHaveLength(3));
    await expect(host.querySelectorAll('sp-avatar[hidden]')).toHaveLength(3);
    await expect(overflowText(host)).toBe('+3');
    await expect(isShown(root.querySelector('.overflow sp-avatar')!)).toBe(true);
    await expect(summaryOf(host)).toBe('Ada Lovelace, Grace Hopper, Alan Turing and 3 more');
    await expect(root.querySelector('.overflow sp-avatar')!.getAttribute('alt')).toBe('and 3 more');

    // slotchange: a new child is counted and hidden, so the overflow grows.
    const extra = document.createElement('sp-avatar');
    extra.name = 'Edsger Dijkstra';
    host.append(extra);
    await waitFor(() => expect(overflowText(host)).toBe('+4'));
    await expect(shownAvatars(host)).toHaveLength(3);
    await expect(extra.hasAttribute('hidden')).toBe(true);

    // Removing children shrinks it again, and the avatar that was hidden last stays hidden.
    extra.remove();
    host.querySelector('sp-avatar:nth-child(2)')!.remove();
    await waitFor(() => expect(overflowText(host)).toBe('+2'));
    await expect(shownAvatars(host)).toHaveLength(3);

    // Raising max past the number of people removes the overflow and shows everyone.
    host.max = 0;
    await waitFor(() => expect(root.querySelector('.overflow')).toBeNull());
    await expect(shownAvatars(host)).toHaveLength(5);
    await expect(host.querySelectorAll('sp-avatar[hidden]')).toHaveLength(0);
  },
};

export const Sizes: Story = {
  render: () => html`<div style=${row}>${sizes.map(size => html`<sp-avatar-group label=${`Size ${size}`} size=${size} max="3">${people(5)}</sp-avatar-group>`)}</div>`,
  play: async ({ canvasElement }) => {
    const expected: Record<string, number> = { sm: 32, md: 40, lg: 48, xl: 64 };
    for (const [index, size] of sizes.entries()) {
      const host = groupAt(canvasElement, index);
      await host.updateComplete;
      const first = host.querySelector('sp-avatar')!;
      await waitFor(() => expect(first.getAttribute('size')).toBe(size));
      await expect(first.getBoundingClientRect().height).toBe(expected[size]);
      // The overflow avatar is the same size as the avatars it follows.
      await expect(host.shadowRoot!.querySelector('.overflow sp-avatar')!.getBoundingClientRect().height).toBe(expected[size]);
    }
  },
};

// An avatar that chose its own size keeps it. The group still applies its size to the rest.
export const ExplicitChildSize: Story = {
  render: () => html`<sp-avatar-group label="Mixed sizes" size="lg">
    <sp-avatar name="Ada Lovelace"></sp-avatar>
    <sp-avatar name="Grace Hopper" size="sm"></sp-avatar>
    <sp-avatar name="Alan Turing"></sp-avatar>
  </sp-avatar-group>`,
  play: async ({ canvasElement }) => {
    const host = groupAt(canvasElement);
    const [a, b, c] = Array.from(host.querySelectorAll('sp-avatar'));
    await waitFor(() => expect(a!.getAttribute('size')).toBe('lg'));
    await expect(b!.getAttribute('size')).toBe('sm');
    await expect(c!.getAttribute('size')).toBe('lg');
    await expect(b!.getBoundingClientRect().height).toBe(32);
    await expect(a!.getBoundingClientRect().height).toBe(48);
    // Changing the group size follows for the avatars it manages and still skips the explicit one.
    host.size = 'xl';
    await waitFor(() => expect(a!.getAttribute('size')).toBe('xl'));
    await expect(b!.getAttribute('size')).toBe('sm');
  },
};

export const Spacing: Story = {
  render: () => html`<div style="display:grid;gap:var(--sp-form-group-gap)">${spacings.map(spacing => html`<sp-avatar-group label=${`Spacing ${spacing}`} spacing=${spacing} size="lg">${people(4)}</sp-avatar-group>`)}</div>`,
  play: async ({ canvasElement }) => {
    const overlaps: number[] = [];
    for (const index of spacings.keys()) {
      const host = groupAt(canvasElement, index);
      await host.updateComplete;
      const [first, second] = Array.from(host.querySelectorAll('sp-avatar'));
      overlaps.push(overlapOf(first!, second!));
    }
    const [tight, normal, loose] = overlaps as [number, number, number];
    await expect(tight).toBeGreaterThan(normal);
    await expect(normal).toBeGreaterThan(loose);
    await expect(loose).toBeGreaterThan(0);
  },
};

export const Overflow: Story = {
  render: () => {
    const listed = (event: CustomEvent<AvatarGroupOverflowDetail>) => {
      const out = (event.currentTarget as HTMLElement).parentElement!.querySelector('[data-hidden-list]')!;
      out.textContent = `${event.detail.count} more: ${event.detail.items.map(item => item.name).join(', ')}`;
    };
    return html`<div style="display:grid;gap:var(--sp-form-group-gap);justify-items:start;padding:var(--sp-form-group-gap)">
      <sp-avatar-group label="Viewers" size="sm" max="3" interactive-overflow @sp-avatar-group-overflow=${listed}>${people(6)}</sp-avatar-group>
      <p data-hidden-list style="margin:0;color:var(--sp-color-foreground-muted)">Activate the +3 avatar to list who is hidden.</p>
      <sp-avatar-group label="Viewers, static" size="sm" max="3">${people(6)}</sp-avatar-group>
    </div>`;
  },
  play: async ({ canvasElement }) => {
    const [interactive, plain] = [groupAt(canvasElement, 0), groupAt(canvasElement, 1)];
    await interactive.updateComplete;
    await plain.updateComplete;
    const button = interactive.shadowRoot!.querySelector<HTMLButtonElement>('.overflow-button')!;
    await expect(button.getAttribute('aria-label')).toBe('and 3 more');
    await expect(button.type).toBe('button');
    // The visible avatar is 32px, but the target is at least 44px: a point 5px above the avatar still hits the button.
    const rect = button.getBoundingClientRect();
    await expect(rect.height).toBe(32);
    const above = interactive.shadowRoot!.elementFromPoint(rect.left + rect.width / 2, rect.top - 5);
    await expect(above?.closest('.overflow-button')).toBe(button);
    const below = interactive.shadowRoot!.elementFromPoint(rect.left + rect.width / 2, rect.bottom + 5);
    await expect(below?.closest('.overflow-button')).toBe(button);

    const spy = fn();
    interactive.addEventListener('sp-avatar-group-overflow', event => spy((event as CustomEvent<AvatarGroupOverflowDetail>).detail));
    await userEvent.click(button);
    await expect(spy).toHaveBeenCalledTimes(1);
    const detail = spy.mock.calls[0]![0] as AvatarGroupOverflowDetail;
    await expect(detail.count).toBe(3);
    await expect(detail.items.map(item => item.name)).toEqual(['Katherine Johnson', 'Edsger Dijkstra', 'Margaret Hamilton']);
    await expect(canvasElement.querySelector('[data-hidden-list]')!.textContent).toBe('3 more: Katherine Johnson, Edsger Dijkstra, Margaret Hamilton');
    // The button is a real tab stop.
    button.focus();
    await expect(interactive.shadowRoot!.activeElement).toBe(button);

    // Without interactive-overflow the overflow is a static avatar: no button, no tab stop.
    await expect(plain.shadowRoot!.querySelector('button')).toBeNull();
    await expect(plain.shadowRoot!.querySelector('.overflow sp-avatar')!.getAttribute('alt')).toBe('and 3 more');
  },
};

// The overflow slot replaces the default +N avatar, and shows only while avatars are hidden.
export const OverflowSlot: Story = {
  render: () => html`<div style=${row}>
    <sp-avatar-group label="Team" max="3">${people(5)}<sp-avatar slot="overflow" alt="Show all 5 people"><span style="font-size:var(--sp-type-caption-size)">All</span></sp-avatar></sp-avatar-group>
    <sp-avatar-group label="Team, everyone shown" max="3">${people(2)}<sp-avatar slot="overflow" alt="Show all 2 people"><span style="font-size:var(--sp-type-caption-size)">All</span></sp-avatar></sp-avatar-group>
  </div>`,
  play: async ({ canvasElement }) => {
    const [withOverflow, withoutOverflow] = [groupAt(canvasElement, 0), groupAt(canvasElement, 1)];
    await withOverflow.updateComplete;
    await withoutOverflow.updateComplete;
    const custom = withOverflow.querySelector('[slot=overflow]')!;
    await expect(isShown(custom)).toBe(true);
    // The default +N avatar is only slot fallback content, so it is in the DOM but not rendered.
    await expect(isShown(withOverflow.shadowRoot!.querySelector('.overflow-text')!)).toBe(false);
    await expect(isShown(withoutOverflow.querySelector('[slot=overflow]')!)).toBe(false);
    // The slotted overflow content is not counted as a person.
    await expect(shownAvatars(withOverflow).filter(el => !el.hasAttribute('slot'))).toHaveLength(3);
  },
};

export const ItemsProperty: Story = {
  render: () => html`<sp-avatar-group label="Reviewers" size="lg" max="4" .items=${items(6)}></sp-avatar-group>`,
  play: async ({ canvasElement }) => {
    const host = groupAt(canvasElement);
    await host.updateComplete;
    const root = host.shadowRoot!;
    // The avatars live in the shadow root and really render.
    const rendered = Array.from(root.querySelectorAll('sp-avatar.item'));
    await expect(rendered).toHaveLength(4);
    for (const avatar of rendered) await expect(isShown(avatar)).toBe(true);
    await expect(overflowText(host)).toBe('+2');
    await expect(summaryOf(host)).toBe('Ada Lovelace, Grace Hopper, Alan Turing, Katherine Johnson and 2 more');
    await expect(host.overflowCount).toBe(2);

    // A new array re-renders, with a status that passes through to the avatar.
    host.items = [{ name: 'Linus Torvalds', status: 'online' }, { name: 'Barbara Liskov' }];
    await host.updateComplete;
    await expect(root.querySelectorAll('sp-avatar.item')).toHaveLength(2);
    await expect(root.querySelector('.overflow')).toBeNull();
    await expect(summaryOf(host)).toBe('Linus Torvalds (Online) and Barbara Liskov');
    const first = root.querySelector<HTMLElement>('sp-avatar.item')!;
    await expect(first.shadowRoot!.querySelector('.status')).not.toBeNull();
  },
};

// Slotted avatars and items can be mixed: items come first, and max counts both.
export const SlottedAndItems: Story = {
  render: () => html`<sp-avatar-group label="Mixed" max="3" .items=${items(2)}>${people(4)}</sp-avatar-group>`,
  play: async ({ canvasElement }) => {
    const host = groupAt(canvasElement);
    await host.updateComplete;
    await expect(host.shadowRoot!.querySelectorAll('sp-avatar.item')).toHaveLength(2);
    await waitFor(() => expect(shownAvatars(host)).toHaveLength(1));
    await expect(overflowText(host)).toBe('+3');
  },
};

export const StackOrder: Story = {
  render: () => html`<div style="display:grid;gap:var(--sp-form-group-gap)">${stackOrders.map(order => html`<sp-avatar-group label=${order} stack-order=${order} size="lg" spacing="tight" max="4">${people(6)}</sp-avatar-group>`)}</div>`,
  play: async ({ canvasElement }) => {
    const z = (el: Element) => Number(getComputedStyle(el).zIndex);
    const [lastOnTop, firstOnTop] = [groupAt(canvasElement, 0), groupAt(canvasElement, 1)];
    await lastOnTop.updateComplete;
    await firstOnTop.updateComplete;
    const last = shownAvatars(lastOnTop);
    const first = shownAvatars(firstOnTop);
    await waitFor(() => expect(z(last[0]!)).toBeLessThan(z(last[1]!)));
    await expect(z(last[1]!)).toBeLessThan(z(last[3]!));
    await expect(z(first[0]!)).toBeGreaterThan(z(first[1]!));
    await expect(z(first[1]!)).toBeGreaterThan(z(first[3]!));
    // The overflow avatar is the last one: on top when last is on top, under the others when first is on top.
    const overflowZ = (host: SpAvatarGroup) => z(host.shadowRoot!.querySelector('.overflow')!);
    await expect(overflowZ(lastOnTop)).toBeGreaterThan(z(last[3]!));
    await expect(overflowZ(firstOnTop)).toBeLessThan(z(first[3]!));
    // The order of the avatars on screen does not change.
    await expect(first[0]!.getBoundingClientRect().left).toBeLessThan(first[1]!.getBoundingClientRect().left);
  },
};

export const WithStatus: Story = {
  render: () => html`<div style="display:grid;gap:var(--sp-form-group-gap)">
    <sp-avatar-group label="Online now" size="lg">
      <sp-avatar name="Ada Lovelace" status="online"></sp-avatar>
      <sp-avatar name="Grace Hopper" status="away"></sp-avatar>
      <sp-avatar name="Alan Turing" status="busy"></sp-avatar>
      <sp-avatar name="Katherine Johnson" status="offline"></sp-avatar>
    </sp-avatar-group>
    <sp-avatar-group label="Online now, from data" size="lg" .items=${PEOPLE.slice(0, 4).map((name, i): AvatarGroupItem => ({ name, status: (['online', 'away', 'busy', 'offline'] as const)[i] }))}></sp-avatar-group>
  </div>`,
  play: async ({ canvasElement }) => {
    const [slotted, fromData] = [groupAt(canvasElement, 0), groupAt(canvasElement, 1)];
    await slotted.updateComplete;
    await fromData.updateComplete;
    const dot = slotted.querySelector('sp-avatar')!.shadowRoot!.querySelector('.status')!;
    await expect(isShown(dot)).toBe(true);
    // Presence is part of the summary, since the stack itself is hidden from assistive technology.
    await expect(summaryOf(slotted)).toBe('Ada Lovelace (Online), Grace Hopper (Away), Alan Turing (Busy) and Katherine Johnson (Offline)');
    await expect(summaryOf(fromData)).toBe(summaryOf(slotted));
  },
};

// An avatar inside a link is not a plain sp-avatar: the stack stays exposed so the links keep their names,
// and the summary is left out so nothing is announced twice.
export const WrappedAvatars: Story = {
  render: () => html`<sp-avatar-group label="Profiles" max="2">
    ${PEOPLE.slice(0, 3).map(name => html`<a href=${`#${name}`} aria-label=${name} style="border-radius:var(--sp-radius-pill);display:inline-flex"><sp-avatar name=${name}></sp-avatar></a>`)}
  </sp-avatar-group>`,
  play: async ({ canvasElement }) => {
    const host = groupAt(canvasElement);
    await host.updateComplete;
    const root = host.shadowRoot!;
    await expect(root.querySelector('.sr')).toBeNull();
    await expect(root.querySelector('.stack')!.hasAttribute('aria-hidden')).toBe(false);
    const links = Array.from(host.querySelectorAll('a'));
    await expect(links.filter(isShown)).toHaveLength(2);
    links[0]!.focus();
    await expect(document.activeElement).toBe(links[0]);
    // The overflow avatar keeps its own accessible name, because the summary is not there to carry it.
    await expect(root.querySelector('.overflow sp-avatar')!.getAttribute('aria-hidden')).toBeNull();
    await expect(root.querySelector('.overflow sp-avatar')!.getAttribute('alt')).toBe('and 1 more');
  },
};

export const Styles: Story = {
  render: () => html`<div style="display:grid;gap:var(--sp-form-group-gap)">${styleNames.map(
    name => html`<section data-sp-mode-style=${name} style=${row}>
      <span style="inline-size:4.5rem">${name}</span>
      <sp-avatar-group label=${`${name} round`} max="3">${people(5)}</sp-avatar-group>
      <sp-avatar-group label=${`${name} square`} shape="square" max="3" .items=${items(5)}></sp-avatar-group>
      <sp-avatar-group label=${`${name} slotted square`} max="3">${PEOPLE.slice(0, 4).map(person => html`<sp-avatar shape="square" name=${person}></sp-avatar>`)}</sp-avatar-group>
    </section>`,
  )}</div>`,
  play: async ({ canvasElement }) => {
    const sections = Array.from(canvasElement.querySelectorAll('section'));
    const squareRadius = async (section: Element) => {
      const host = section.querySelectorAll<SpAvatarGroup>('sp-avatar-group')[2]!;
      await host.updateComplete;
      return getComputedStyle(host.querySelector('sp-avatar')!).borderTopLeftRadius;
    };
    // The ring exists in every Style, and follows the avatar shape: Ares squares are square, the others are rounded.
    for (const section of sections) {
      const avatar = section.querySelector('sp-avatar-group sp-avatar')!;
      await expect(getComputedStyle(avatar).boxShadow).not.toBe('none');
    }
    await expect(await squareRadius(sections[3]!)).toBe('0px');
    await expect(parseFloat(await squareRadius(sections[0]!))).toBeGreaterThan(0);
  },
};

export const Appearance: Story = {
  render: () => html`<div style="display:grid;gap:var(--sp-form-group-gap)">${[['Light', 'Normal'], ['Dark', 'Normal'], ['Light', 'High'], ['Dark', 'High']].map(
    ([scheme, contrast]) => html`<section data-sp-mode-color-scheme=${scheme} data-sp-mode-contrast=${contrast} style="${row};padding:var(--sp-surface-content-padding);background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default)">
      <span style="inline-size:8rem">${scheme} · ${contrast}</span>
      <sp-avatar-group label=${`${scheme} ${contrast}`} max="4" spacing="tight">${people(6)}</sp-avatar-group>
    </section>`,
  )}</div>`,
  play: async ({ canvasElement }) => {
    // The ring is the surface color of the section it sits on, so it is not a fixed white.
    const sections = Array.from(canvasElement.querySelectorAll('section'));
    const ring = (section: Element) => getComputedStyle(section.querySelector('sp-avatar-group sp-avatar')!).boxShadow;
    await expect(ring(sections[0]!)).not.toBe(ring(sections[1]!));
    // High contrast thickens the ring: the spread is the Emphasis border width.
    const spread = (section: Element) => /(\d+(?:\.\d+)?)px\s*$/.exec(ring(section).replace(/\)\s*$/, ''))?.[1];
    await expect(Number(spread(sections[2]!))).toBeGreaterThan(Number(spread(sections[0]!)));
  },
};

// The ring defaults to the page surface. On another surface, set --avatar-group-ring-color to match it.
export const RingColor: Story = {
  render: () => html`<div data-surface style="${row};padding:var(--sp-surface-content-padding);background:var(--sp-color-surface-muted);border-radius:var(--sp-radius-surface)">
    <sp-avatar-group label="On a muted surface" style="--avatar-group-ring-color:var(--sp-color-surface-muted)" max="3" spacing="tight">${people(5)}</sp-avatar-group>
  </div>`,
  play: async ({ canvasElement }) => {
    const host = groupAt(canvasElement);
    await host.updateComplete;
    const surface = getComputedStyle(canvasElement.querySelector('[data-surface]')!).backgroundColor;
    await expect(getComputedStyle(host.querySelector('sp-avatar')!).boxShadow.startsWith(surface)).toBe(true);
  },
};

export const Density: Story = {
  render: () => html`<div style="display:grid;gap:var(--sp-form-group-gap)">${['Relaxed', 'Compact'].map(
    density => html`<section data-sp-mode-density=${density} style=${row}><span style="inline-size:4.5rem">${density}</span>${sizes.map(size => html`<sp-avatar-group label=${`${density} ${size}`} size=${size} max="3">${people(5)}</sp-avatar-group>`)}</section>`,
  )}</div>`,
};

export const Composition: Story = {
  render: () => html`<div style="display:grid;gap:var(--sp-space-section-gap);max-inline-size:40rem">
    <header style="display:flex;align-items:center;justify-content:space-between;gap:var(--sp-form-group-gap);flex-wrap:wrap" data-header>
      <div>
        <h2 style="margin:0;font:var(--sp-type-subheading-weight) var(--sp-type-subheading-size)/var(--sp-type-subheading-line-height) var(--sp-type-subheading-family),sans-serif">Q3 planning</h2>
        <p style="margin:0;color:var(--sp-color-foreground-muted)">Edited 2 minutes ago</p>
      </div>
      <div style="${row}">
        <sp-avatar-group label="Collaborators on this document" max="3" interactive-overflow>
          <sp-avatar name="Ada Lovelace" src=${photo(0)} status="online"></sp-avatar>
          <sp-avatar name="Grace Hopper" status="away"></sp-avatar>
          <sp-avatar name="Alan Turing" src=${photo(2)}></sp-avatar>
          <sp-avatar name="Katherine Johnson"></sp-avatar>
          <sp-avatar name="Edsger Dijkstra"></sp-avatar>
        </sp-avatar-group>
        <sp-button>Share</sp-button>
      </div>
    </header>
    <ul style="list-style:none;margin:0;padding:0;display:grid;gap:var(--sp-form-group-gap)">
      ${[['Draft the launch checklist', ['Ada Lovelace', 'Grace Hopper']], ['Review pricing copy', ['Alan Turing', 'Katherine Johnson', 'Edsger Dijkstra', 'Margaret Hamilton']]].map(
        ([title, names]) => html`<li data-task style="display:flex;align-items:center;justify-content:space-between;gap:var(--sp-form-group-gap)">
          <span>${title}</span>
          <sp-avatar-group label=${`Assignees for ${title}`} size="sm" max="2">${(names as string[]).map(name => html`<sp-avatar name=${name}></sp-avatar>`)}</sp-avatar-group>
        </li>`,
      )}
    </ul>
  </div>`,
  play: async ({ canvasElement }) => {
    const header = canvasElement.querySelector('[data-header]')!;
    const collaborators = groupAt(canvasElement, 0);
    await collaborators.updateComplete;
    const button = header.querySelector('sp-button')!.getBoundingClientRect();
    const group = collaborators.getBoundingClientRect();
    // The group and the Share button sit side by side without overlapping.
    await expect(group.right <= button.left || button.right <= group.left).toBe(true);
    await expect(overflowText(collaborators)).toBe('+2');
    // The task rows have their own small groups, each limited to two avatars.
    const tasks = Array.from(canvasElement.querySelectorAll<SpAvatarGroup>('[data-task] sp-avatar-group'));
    await expect(tasks).toHaveLength(2);
    for (const task of tasks) await task.updateComplete;
    await expect(overflowText(tasks[0]!)).toBeNull();
    await expect(overflowText(tasks[1]!)).toBe('+2');
    await expect(shownAvatars(tasks[1]!)).toHaveLength(2);
  },
};

export const RTL: Story = {
  render: () => html`<div dir="rtl" style="display:grid;gap:var(--sp-form-group-gap)">
    <sp-avatar-group label="Collaborators (RTL)" max="3" size="lg">${people(5)}</sp-avatar-group>
    <sp-avatar-group label="Collaborators (RTL), interactive" max="3" size="lg" interactive-overflow .items=${items(5)}></sp-avatar-group>
  </div>`,
  play: async ({ canvasElement }) => {
    const host = groupAt(canvasElement);
    await host.updateComplete;
    const [first, second] = shownAvatars(host).map(el => el.getBoundingClientRect());
    // In RTL the first avatar is the rightmost one, the next overlaps it from the left, and the ring order flips with it.
    await expect(second!.left).toBeLessThan(first!.left);
    await expect(second!.right).toBeGreaterThan(first!.left);
    const overflow = host.shadowRoot!.querySelector('.overflow')!.getBoundingClientRect();
    await expect(overflow.left).toBeLessThan(shownAvatars(host)[2]!.getBoundingClientRect().left);
  },
};

export const NarrowViewport: Story = {
  render: () => html`<div data-frame style="inline-size:320px;max-inline-size:100%;outline:1px dashed var(--sp-color-border-default);padding:var(--sp-form-group-gap);box-sizing:border-box;display:grid;gap:var(--sp-form-group-gap)">
    <sp-avatar-group label="Large, limited" size="lg" max="5">${people(8)}</sp-avatar-group>
    <sp-avatar-group label="Extra large, interactive" size="xl" max="4" interactive-overflow spacing="tight">${people(8)}</sp-avatar-group>
  </div>`,
  play: async ({ canvasElement }) => {
    const frame = canvasElement.querySelector<HTMLElement>('[data-frame]')!.getBoundingClientRect();
    for (const index of [0, 1]) {
      const host = groupAt(canvasElement, index);
      await host.updateComplete;
      await expect(host.getBoundingClientRect().right).toBeLessThanOrEqual(frame.right);
      await expect(host.scrollWidth).toBeLessThanOrEqual(Math.ceil(host.clientWidth));
    }
  },
};

export const ThemeContract: Story = {
  render: () => html`<section data-sp-mode-style="Helios" data-sp-mode-primary="Purple" data-sp-mode-color-scheme="Dark" data-sp-mode-contrast="High" data-sp-mode-density="Compact" dir="rtl" style="display:grid;gap:var(--sp-form-group-gap);padding:var(--sp-surface-content-padding);background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default);max-inline-size:100%;box-sizing:border-box">
    <p dir="ltr" style="margin:0">Helios · Compact · Dark · High contrast · RTL</p>
    <div style=${row}>
      <sp-avatar-group label="Helios collaborators" max="3" interactive-overflow>${people(5)}</sp-avatar-group>
      <sp-avatar-group label="Helios squares" shape="square" size="lg" max="3" .items=${items(5)}></sp-avatar-group>
    </div>
    <div data-sp-mode-style="Ares" data-sp-mode-density="Relaxed" dir="ltr" style="${row};background:var(--sp-color-surface-default);padding:var(--sp-form-group-gap)">
      <sp-avatar-group label="Nested Ares" max="3" spacing="tight">${PEOPLE.slice(0, 5).map(name => html`<sp-avatar shape="square" name=${name}></sp-avatar>`)}</sp-avatar-group>
    </div>
  </section>`,
};
