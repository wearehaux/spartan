import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import './define.js';
import type { PaginationChangeDetail, PaginationSize, PaginationVariant, SpPagination } from './define.js';

type Args = { page: number; count: number; siblings: number; boundaries: number; size: PaginationSize; variant: PaginationVariant; firstLast: boolean; stepLabels: boolean; disabled: boolean; onChange: (event: Event) => void };
const meta: Meta<Args> = {
  title: 'Components/Pagination', component: 'sp-pagination',
  args: { page: 3, count: 10, siblings: 1, boundaries: 1, size: 'base', variant: 'auto', firstLast: false, stepLabels: false, disabled: false, onChange: fn() },
  argTypes: {
    size: { control: 'inline-radio', options: ['base', 'sm'] }, variant: { control: 'inline-radio', options: ['auto', 'full', 'compact'] },
    page: { control: { type: 'number', min: 1 } }, count: { control: { type: 'number', min: 1 } }, onChange: { table: { disable: true } },
  },
  render: a => html`<sp-pagination .page=${a.page} .count=${a.count} .siblings=${a.siblings} .boundaries=${a.boundaries} size=${a.size} variant=${a.variant} ?first-last=${a.firstLast} ?step-labels=${a.stepLabels} ?disabled=${a.disabled} @sp-page-change=${a.onChange}></sp-pagination>`,
  parameters: { layout: 'padded', docs: { description: { component: 'Page navigation on ui-sdk Pagination. The whole ui-pagination tree renders in the shadow root, so ui-sdk owns the navigation landmark, the list, aria-current="page", the disabled ends (focusable buttons) and the range with its gaps. Give it `count`, or `total` and `page-size`. Pages are buttons; set `href` (a function) or `href-template` ("?page={page}") for real links. A person\'s choice fires the cancelable, bubbling `sp-page-change` with `{ page, reason, source }`, also in link mode; cancel it to control the page or to route yourself, then set `page`. `variant="auto"` collapses to "Page 3 of 20" when the list does not fit. Names are properties: label, previous-label, next-label, first-label, last-label, status-label. Slot: summary. Parts: base, summary, nav, list, page, step, ellipsis, status.' } } },
};
export default meta;
type Story = StoryObj<Args>;

const stack = 'display:grid;gap:var(--sp-space-section-gap);max-inline-size:100%';
const detailOf = (event: unknown) => (event as CustomEvent<PaginationChangeDetail>).detail;
const shown = (el: Element | null | undefined) => !!el && el.getClientRects().length > 0;
const parts = (host: SpPagination) => {
  const root = host.shadowRoot!;
  const all = (selector: string) => [...root.querySelectorAll<HTMLElement>(selector)];
  return {
    nav: root.querySelector<HTMLElement>('ui-pagination')!,
    pages: all('.control.page'),
    current: root.querySelector<HTMLElement>('.control.page[aria-current="page"]'),
    ellipses: all('ui-pagination-ellipsis'),
    step: (name: string) => root.querySelector<HTMLElement>(`[data-step="${name}"]`),
    status: root.querySelector<HTMLElement>('.status')!,
    entries: all('ui-pagination-item').filter(item => shown(item) && item.querySelector('ui-pagination-link, ui-pagination-ellipsis')),
  };
};
const labels = (host: SpPagination) => parts(host).pages.filter(shown).map(el => el.textContent!.trim());
const currentOf = (host: SpPagination) => parts(host).current?.textContent?.trim();
/** Waits until ui-sdk upgraded the parts, rendered the range and marked the current page. */
const ready = async (host: SpPagination) => {
  await customElements.whenDefined('ui-pagination'); await host.updateComplete;
  await waitFor(() => expect(parts(host).pages.length).toBeGreaterThan(0));
  await waitFor(() => expect(parts(host).current).toBeTruthy());
};
const centre = (el: Element) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r }; };

export const Playground: Story = {
  play: async ({ canvasElement, args }) => {
    const host = canvasElement.querySelector<SpPagination>('sp-pagination')!; await ready(host);
    // A named navigation landmark with a list of pages. The ends of the range are 1 and the page count.
    await expect(parts(host).nav.getAttribute('role')).toBe('navigation');
    await expect(parts(host).nav.getAttribute('aria-label')).toBe('Pagination');
    await expect(parts(host).nav.querySelector('ui-pagination-list')!.getAttribute('role')).toBe('list');
    await expect(host.collapsed).toBe(false);
    await expect(labels(host)).toEqual(['1', '2', '3', '4', '5', '10']);
    await expect(currentOf(host)).toBe('3');
    await expect(parts(host).current!.getAttribute('aria-current')).toBe('page');
    // Next steps one page and reports why.
    await userEvent.click(parts(host).step('next')!);
    await waitFor(() => expect(currentOf(host)).toBe('4'));
    await expect(host.page).toBe(4);
    await expect(args.onChange).toHaveBeenCalledTimes(1);
    await expect(detailOf((args.onChange as ReturnType<typeof fn>).mock.calls[0][0])).toMatchObject({ page: 4, reason: 'next-press' });
    // A number goes straight there.
    await userEvent.click(parts(host).pages.find(el => el.textContent!.trim() === '5')!);
    await waitFor(() => expect(currentOf(host)).toBe('5'));
    await expect(detailOf((args.onChange as ReturnType<typeof fn>).mock.calls[1][0])).toMatchObject({ page: 5, reason: 'item-press' });
    // Enter on a focused page, with the keyboard.
    const six = parts(host).pages.find(el => el.textContent!.trim() === '6')!;
    six.focus(); await expect(host.shadowRoot!.activeElement).toBe(six);
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(currentOf(host)).toBe('6'));
    await expect(detailOf((args.onChange as ReturnType<typeof fn>).mock.calls[2][0])).toMatchObject({ page: 6, reason: 'item-press' });
    // The page and the event stay in step, and the focused page keeps focus while the range moves.
    await expect(args.onChange).toHaveBeenCalledTimes(3);
    // Setting `page` from script moves the page and fires nothing, like a native input.
    host.page = 2; await host.updateComplete;
    await waitFor(() => expect(currentOf(host)).toBe('2'));
    await expect(args.onChange).toHaveBeenCalledTimes(3);
    // A page past the end reads as the last page.
    host.page = 99; await host.updateComplete;
    await waitFor(() => expect(currentOf(host)).toBe('10'));
    await expect(host.currentPage).toBe(10);
  },
};

export const Edges: Story = {
  args: { page: 1 },
  play: async ({ canvasElement, args }) => {
    const host = canvasElement.querySelector<SpPagination>('sp-pagination')!; await ready(host);
    const prev = parts(host).step('previous')!, next = parts(host).step('next')!;
    // The disabled end says so, stays focusable as a button and does nothing.
    await expect(prev.getAttribute('aria-disabled')).toBe('true');
    await expect(prev.hasAttribute('data-disabled')).toBe(true);
    await expect(prev.tabIndex).toBe(0);
    await expect(next.getAttribute('aria-disabled')).toBeNull();
    await userEvent.click(prev);
    await expect(args.onChange).not.toHaveBeenCalled();
    prev.focus(); await expect(host.shadowRoot!.activeElement).toBe(prev);
    await userEvent.keyboard('{Enter}');
    await expect(args.onChange).not.toHaveBeenCalled();
    host.page = 10; await host.updateComplete;
    await waitFor(() => expect(next.getAttribute('aria-disabled')).toBe('true'));
    await expect(prev.getAttribute('aria-disabled')).toBeNull();
    // Stepping onto the last page keeps focus on Next.
    host.page = 9; await host.updateComplete;
    await waitFor(() => expect(currentOf(host)).toBe('9'));
    next.focus(); await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(currentOf(host)).toBe('10'));
    await expect(host.shadowRoot!.activeElement).toBe(next);
    // A single page has nothing to step to.
    host.count = 1; host.page = 1; await host.updateComplete;
    await waitFor(() => expect(prev.getAttribute('aria-disabled')).toBe('true'));
    await expect(next.getAttribute('aria-disabled')).toBe('true');
  },
};

export const Sizes: Story = {
  render: () => html`<div style=${stack}>
    <sp-pagination label="Base" .count=${12} .page=${4}></sp-pagination>
    <sp-pagination label="Small" size="sm" .count=${12} .page=${4}></sp-pagination>
    <sp-pagination label="With step labels" step-labels previous-label="Previous" next-label="Next" .count=${12} .page=${4}></sp-pagination>
  </div>`,
  play: async ({ canvasElement }) => {
    const [base, small, labelled] = [...canvasElement.querySelectorAll<SpPagination>('sp-pagination')];
    for (const host of [base, small, labelled]) await ready(host);
    await expect(parts(small).current!.getBoundingClientRect().height).toBeLessThan(parts(base).current!.getBoundingClientRect().height);
    // The step text shows beside the arrow and is always the accessible name.
    const next = parts(labelled).step('next')!;
    await expect(shown(next.querySelector('.step-label'))).toBe(true);
    await expect(next).toHaveAccessibleName('Next');
    await expect(next.getBoundingClientRect().width).toBeGreaterThan(parts(labelled).step('previous')!.getBoundingClientRect().height);
    // Without step labels the arrow is a square control that still has a name.
    const plain = parts(base).step('next')!;
    await expect(plain.getBoundingClientRect().width).toBeCloseTo(plain.getBoundingClientRect().height, 0);
    await expect(plain).toHaveAccessibleName('Next page');
  },
};

export const SiblingsAndBoundaries: Story = {
  render: () => html`<div style=${stack}>
    <sp-pagination label="Default" .count=${50} .page=${25}></sp-pagination>
    <sp-pagination label="Siblings 2" .count=${50} .page=${25} .siblings=${2}></sp-pagination>
    <sp-pagination label="Boundaries 2" .count=${50} .page=${25} .boundaries=${2}></sp-pagination>
    <sp-pagination label="Near the start" .count=${50} .page=${2}></sp-pagination>
  </div>`,
  play: async ({ canvasElement }) => {
    const [plain, wide, edges, start] = [...canvasElement.querySelectorAll<SpPagination>('sp-pagination')];
    for (const host of [plain, wide, edges, start]) await ready(host);
    await expect(labels(plain)).toEqual(['1', '24', '25', '26', '50']);
    await expect(parts(plain).ellipses.length).toBe(2);
    await expect(labels(wide)).toEqual(['1', '23', '24', '25', '26', '27', '50']);
    await expect(labels(edges)).toEqual(['1', '2', '24', '25', '26', '49', '50']);
    // The range has the same length wherever the current page is, so nothing shifts under the pointer.
    await expect(parts(plain).entries.length).toBe(7);
    await expect(parts(start).entries.length).toBe(7);
    await expect(labels(start)).toEqual(['1', '2', '3', '4', '5', '50']);
    await expect(parts(start).ellipses.length).toBe(1);
    // Ellipses are decoration: hidden from assistive technology and not interactive.
    await expect(parts(plain).ellipses.every(el => el.getAttribute('aria-hidden') === 'true')).toBe(true);
    await expect(parts(plain).ellipses.some(el => el.querySelector('button, a'))).toBe(false);
  },
};

export const FirstLast: Story = {
  args: { count: 20, page: 10, firstLast: true },
  play: async ({ canvasElement, args }) => {
    const host = canvasElement.querySelector<SpPagination>('sp-pagination')!; await ready(host);
    await expect(parts(host).step('first')).toHaveAccessibleName('First page');
    await expect(parts(host).step('last')).toHaveAccessibleName('Last page');
    await userEvent.click(parts(host).step('last')!);
    await waitFor(() => expect(currentOf(host)).toBe('20'));
    await expect(detailOf((args.onChange as ReturnType<typeof fn>).mock.calls[0][0])).toMatchObject({ page: 20, reason: 'last-press' });
    await expect(parts(host).step('last')!.getAttribute('aria-disabled')).toBe('true');
    await expect(parts(host).step('next')!.getAttribute('aria-disabled')).toBe('true');
    await expect(parts(host).step('first')!.getAttribute('aria-disabled')).toBeNull();
    await userEvent.click(parts(host).step('first')!);
    await waitFor(() => expect(currentOf(host)).toBe('1'));
    await expect(detailOf((args.onChange as ReturnType<typeof fn>).mock.calls[1][0])).toMatchObject({ page: 1, reason: 'first-press' });
    await expect(parts(host).step('first')!.getAttribute('aria-disabled')).toBe('true');
  },
};

export const Links: Story = {
  args: { count: 8, page: 2 },
  render: a => html`<sp-pagination label="Members" .count=${a.count} .page=${a.page} .href=${(page: number) => `#/members?page=${page}`}
    @sp-page-change=${(event: CustomEvent<PaginationChangeDetail>) => {
      // A router: keep the browser on this page, navigate yourself, then set `page`.
      event.preventDefault();
      (event.currentTarget as SpPagination).page = event.detail.page;
      a.onChange(event);
    }}></sp-pagination>`,
  play: async ({ canvasElement, args }) => {
    const host = canvasElement.querySelector<SpPagination>('sp-pagination')!; await ready(host);
    // Pages and steps are real links, so middle-click and open in a new tab work.
    await waitFor(() => expect(parts(host).pages.every(el => el.localName === 'a' && el.getAttribute('href') !== null)).toBe(true));
    await expect(parts(host).pages.map(el => el.getAttribute('href'))).toContain('#/members?page=3');
    await expect(parts(host).step('next')!.getAttribute('href')).toBe('#/members?page=3');
    await expect(parts(host).step('previous')!.getAttribute('href')).toBe('#/members?page=1');
    await expect(parts(host).current!.getAttribute('aria-current')).toBe('page');
    // The event fires before the browser follows a link, and a canceled change stops the link.
    const link = parts(host).pages.find(el => el.textContent!.trim() === '5')!;
    await userEvent.click(link);
    await expect(args.onChange).toHaveBeenCalledTimes(1);
    await expect(detailOf((args.onChange as ReturnType<typeof fn>).mock.calls[0][0])).toMatchObject({ page: 5, reason: 'item-press' });
    await expect((args.onChange as ReturnType<typeof fn>).mock.calls[0][0].defaultPrevented).toBe(true);
    await waitFor(() => expect(currentOf(host)).toBe('5'));
    // A link at an end has no href and says it is disabled.
    host.page = 1; await host.updateComplete;
    const prev = parts(host).step('previous')!;
    await waitFor(() => expect(prev.getAttribute('aria-disabled')).toBe('true'));
    await expect(prev.hasAttribute('href')).toBe(false);
  },
};

export const HrefTemplate: Story = {
  render: () => html`<sp-pagination label="Invoices" href-template="/invoices?page={page}" .count=${6} .page=${3}></sp-pagination>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpPagination>('sp-pagination')!; await ready(host);
    await waitFor(() => expect(parts(host).step('next')!.getAttribute('href')).toBe('/invoices?page=4'));
    await expect(parts(host).pages.map(el => el.getAttribute('href'))).toEqual(['/invoices?page=1', '/invoices?page=2', '/invoices?page=3', '/invoices?page=4', '/invoices?page=5', '/invoices?page=6']);
  },
};

export const Compact: Story = {
  args: { count: 20, page: 3, variant: 'compact', firstLast: true },
  play: async ({ canvasElement, args }) => {
    const host = canvasElement.querySelector<SpPagination>('sp-pagination')!; await ready(host);
    await expect(host.collapsed).toBe(true);
    await waitFor(() => expect(shown(parts(host).status)).toBe(true));
    await expect(parts(host).status.textContent!.trim()).toBe('Page 3 of 20');
    // The page entries leave the layout and the accessibility tree.
    await expect(parts(host).pages.some(shown)).toBe(false);
    await userEvent.click(parts(host).step('next')!);
    await waitFor(() => expect(parts(host).status.textContent!.trim()).toBe('Page 4 of 20'));
    await expect(args.onChange).toHaveBeenCalledTimes(1);
    // The status is a polite live region so a screen reader hears the new page while focus stays on Next.
    await expect(parts(host).status.getAttribute('aria-live')).toBe('polite');
    await expect(parts(host).status.getAttribute('aria-current')).toBe('page');
    await expect(parts(host).step('next')).toHaveAccessibleName('Next page');
    host.focus(); await expect(shown(host.shadowRoot!.activeElement)).toBe(true);
  },
};

export const Localized: Story = {
  render: () => html`<sp-pagination label="Paginierung" previous-label="Vorherige Seite" next-label="Nächste Seite" first-label="Erste Seite" last-label="Letzte Seite" status-label="Seite {page} von {count}" variant="compact" first-last .count=${12} .page=${5}></sp-pagination>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpPagination>('sp-pagination')!; await ready(host);
    await expect(parts(host).nav.getAttribute('aria-label')).toBe('Paginierung');
    await expect(parts(host).step('previous')).toHaveAccessibleName('Vorherige Seite');
    await expect(parts(host).step('last')).toHaveAccessibleName('Letzte Seite');
    await waitFor(() => expect(parts(host).status.textContent!.trim()).toBe('Seite 5 von 12'));
  },
};

export const Disabled: Story = {
  args: { disabled: true, page: 4 },
  play: async ({ canvasElement, args }) => {
    const host = canvasElement.querySelector<SpPagination>('sp-pagination')!; await ready(host);
    const controls = [...host.shadowRoot!.querySelectorAll<HTMLElement>('.control')];
    await waitFor(() => expect(controls.every(el => el.getAttribute('aria-disabled') === 'true')).toBe(true));
    await userEvent.click(parts(host).step('next')!);
    await userEvent.click(parts(host).pages[0]);
    await expect(args.onChange).not.toHaveBeenCalled();
    await expect(currentOf(host)).toBe('4');
    // Disabled controls stay focusable, as buttons, so focus is not lost while results load.
    await expect(parts(host).step('next')!.tabIndex).toBe(0);
    await expect(getComputedStyle(parts(host).step('next')!).cursor).toBe('not-allowed');
    host.disabled = false; await host.updateComplete;
    await waitFor(() => expect(parts(host).step('next')!.getAttribute('aria-disabled')).toBeNull());
  },
};

export const Controlled: Story = {
  render: () => html`<div style=${stack}>
    <sp-pagination label="Projects" .count=${12} .page=${3}
      @sp-page-change=${(event: CustomEvent<PaginationChangeDetail>) => {
        // Keep the page, load, then move: the page changes only when the data is there.
        event.preventDefault();
        const host = event.currentTarget as SpPagination, next = event.detail.page;
        host.disabled = true;
        setTimeout(() => { host.page = next; host.disabled = false; }, 120);
      }}></sp-pagination>
    <button type="button" id="jump" @click=${(event: Event) => { ((event.currentTarget as HTMLElement).previousElementSibling as SpPagination).page = 8; }}>Jump to page 8</button>
  </div>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpPagination>('sp-pagination')!; await ready(host);
    await userEvent.click(parts(host).step('next')!);
    // The change was canceled, so the page has not moved yet and the controls wait.
    await expect(host.page).toBe(3);
    await expect(parts(host).step('next')!.getAttribute('aria-disabled')).toBe('true');
    await waitFor(() => expect(host.page).toBe(4));
    await waitFor(() => expect(currentOf(host)).toBe('4'));
    await waitFor(() => expect(parts(host).step('next')!.getAttribute('aria-disabled')).toBeNull());
    // The page can also be driven from anywhere, without an event.
    await userEvent.click(canvasElement.querySelector<HTMLButtonElement>('#jump')!);
    await waitFor(() => expect(currentOf(host)).toBe('8'));
  },
};

export const Styles: Story = {
  render: () => html`<div style=${stack}>${['Atlas', 'Selene', 'Helios', 'Ares'].map(style => html`<section data-sp-mode-style=${style} style="display:grid;gap:var(--sp-space-stack-gap)"><span>${style}</span><sp-pagination label=${style} first-last .count=${20} .page=${6}></sp-pagination></section>`)}</div>`,
  play: async ({ canvasElement }) => {
    const hosts = [...canvasElement.querySelectorAll<SpPagination>('sp-pagination')];
    for (const host of hosts) await ready(host);
    const radius = (host: SpPagination) => parseFloat(getComputedStyle(parts(host).current!).borderTopLeftRadius);
    const [atlas, selene, helios, ares] = hosts.map(radius);
    await expect(atlas).toBe(8); await expect(selene).toBe(12); await expect(ares).toBe(0);
    await expect(helios).toBeGreaterThan(12);
  },
};

export const Density: Story = {
  render: () => html`<div style=${stack}>${['Relaxed', 'Compact'].map(density => html`<section data-sp-mode-density=${density} style="display:grid;gap:var(--sp-space-stack-gap)"><span>${density}</span><sp-pagination label=${density} .count=${20} .page=${6}></sp-pagination><sp-pagination label=${density + ' small'} size="sm" .count=${20} .page=${6}></sp-pagination></section>`)}</div>`,
  play: async ({ canvasElement }) => {
    const [relaxed, , compact] = [...canvasElement.querySelectorAll<SpPagination>('sp-pagination')];
    await ready(relaxed); await ready(compact);
    const heightOf = (host: SpPagination) => parts(host).current!.getBoundingClientRect().height;
    await expect(heightOf(compact)).toBeLessThan(heightOf(relaxed));
    // Every control keeps a 44 px tall hit area, though it paints smaller.
    for (const host of [relaxed, compact]) {
      const page = parts(host).pages.find(el => el.getAttribute('aria-current') !== 'page' && shown(el))!;
      const { x, r } = centre(page);
      const root = host.shadowRoot!;
      await expect(root.elementFromPoint(x, r.top - 1.5)).toBe(page);
      await expect(root.elementFromPoint(x, r.bottom + 1.5)).toBe(page);
    }
    // Compact reaches the full 44 px: 6 px above and below a 32 px control.
    const { x, r } = centre(parts(compact).pages.find(el => el.getAttribute('aria-current') !== 'page' && shown(el))!);
    const target = compact.shadowRoot!.elementFromPoint(x, r.top - 5.5);
    await expect(target?.classList.contains('page')).toBe(true);
  },
};

const rows = Array.from({ length: 245 }, (_, i) => ({ id: i + 1, name: `Account ${String(i + 1).padStart(3, '0')}`, plan: ['Free', 'Team', 'Business'][i % 3] }));
export const Composition: Story = {
  render: () => {
    const size = 10;
    const draw = (host: SpPagination, page: number) => {
      const table = host.parentElement!.querySelector('tbody')!;
      const from = (page - 1) * size;
      table.replaceChildren(...rows.slice(from, from + size).map(row => { const tr = document.createElement('tr'); tr.innerHTML = `<td>${row.name}</td><td>${row.plan}</td>`; return tr; }));
      host.querySelector('[slot="summary"]')!.textContent = `${from + 1} to ${Math.min(from + size, rows.length)} of ${rows.length}`;
    };
    return html`<div style="display:grid;gap:var(--sp-space-stack-gap);max-inline-size:52rem">
      <table style="border-collapse:collapse;inline-size:100%;color:var(--sp-color-foreground-default);font-family:var(--sp-font-family-body)"><caption style="text-align:start;color:var(--sp-color-foreground-muted)">Accounts</caption><tbody>${rows.slice(20, 30).map(row => html`<tr><td>${row.name}</td><td>${row.plan}</td></tr>`)}</tbody></table>
      <sp-pagination label="Accounts" .total=${rows.length} .pageSize=${size} .page=${3} first-last
        @sp-page-change=${(event: CustomEvent<PaginationChangeDetail>) => draw(event.currentTarget as SpPagination, event.detail.page)}>
        <span slot="summary">21 to 30 of 245</span>
      </sp-pagination>
    </div>`;
  },
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpPagination>('sp-pagination')!; await ready(host);
    // 245 items at 10 a page is 25 pages.
    await expect(host.pageCount).toBe(25);
    const summary = host.querySelector<HTMLElement>('[slot="summary"]')!;
    await expect(shown(summary)).toBe(true);
    await expect(summary.textContent).toBe('21 to 30 of 245');
    // The summary sits at the start and the controls at the end of one row.
    await expect(Math.abs(summary.getBoundingClientRect().top - parts(host).nav.getBoundingClientRect().top)).toBeLessThan(parts(host).nav.getBoundingClientRect().height);
    await expect(parts(host).nav.getBoundingClientRect().right).toBeCloseTo(host.getBoundingClientRect().right, 0);
    await expect(summary.getBoundingClientRect().left).toBeLessThan(parts(host).nav.getBoundingClientRect().left);
    await userEvent.click(parts(host).step('next')!);
    await waitFor(() => expect(summary.textContent).toBe('31 to 40 of 245'));
    await expect(canvasElement.querySelector('tbody tr td')!.textContent).toBe('Account 031');
    await userEvent.click(parts(host).step('last')!);
    await waitFor(() => expect(summary.textContent).toBe('241 to 245 of 245'));
    await expect(parts(host).step('next')!.getAttribute('aria-disabled')).toBe('true');
  },
};

export const RightToLeft: Story = {
  render: () => html`<div dir="rtl" style=${stack}><sp-pagination label="التنقل بين الصفحات" previous-label="الصفحة السابقة" next-label="الصفحة التالية" .count=${20} .page=${6}><span slot="summary">٥١ إلى ٦٠ من ٢٠٠</span></sp-pagination></div>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpPagination>('sp-pagination')!; await ready(host);
    const prev = parts(host).step('previous')!, next = parts(host).step('next')!;
    // Previous sits at the inline start, which is the right in right-to-left text, and its arrow mirrors.
    await expect(prev.getBoundingClientRect().left).toBeGreaterThan(next.getBoundingClientRect().left);
    const flipped = (el: HTMLElement) => new DOMMatrix(getComputedStyle(el.querySelector('.glyph')!).transform).a;
    await expect(flipped(prev)).toBe(-1);
    await expect(flipped(next)).toBe(-1);
    const [first, second] = parts(host).pages;
    await expect(second.getBoundingClientRect().left).toBeLessThan(first.getBoundingClientRect().left);
    await userEvent.click(next);
    await waitFor(() => expect(currentOf(host)).toBe('7'));
  },
};

export const NarrowViewport: Story = {
  render: () => html`<div style=${stack}>
    <div id="narrow" style="inline-size:320px;max-inline-size:100%"><sp-pagination label="Narrow" first-last .count=${20} .page=${10}><span slot="summary">91 to 100 of 200</span></sp-pagination></div>
    <div id="few" style="inline-size:320px;max-inline-size:100%"><sp-pagination label="Few pages" .count=${3} .page=${2}></sp-pagination></div>
    <div id="wide" style="inline-size:720px;max-inline-size:100%"><sp-pagination label="Wide" first-last .count=${20} .page=${10}></sp-pagination></div>
  </div>`,
  play: async ({ canvasElement }) => {
    const [narrow, few, wide] = [...canvasElement.querySelectorAll<SpPagination>('sp-pagination')];
    for (const host of [narrow, few, wide]) await ready(host);
    // At 320 px the page list does not fit, so it collapses to Previous, "Page 10 of 20" and Next.
    await waitFor(() => expect(narrow.collapsed).toBe(true));
    await expect(shown(parts(narrow).status)).toBe(true);
    await expect(parts(narrow).status.textContent!.trim()).toBe('Page 10 of 20');
    await expect(parts(narrow).pages.some(shown)).toBe(false);
    const box = narrow.getBoundingClientRect(), nav = parts(narrow).nav.getBoundingClientRect();
    await expect(nav.right).toBeLessThanOrEqual(box.right + 1);
    await expect(nav.left).toBeGreaterThanOrEqual(box.left - 1);
    await expect(narrow.scrollWidth).toBeLessThanOrEqual(320);
    // A few pages fit at 320 px, and a wide container keeps the full list.
    await expect(few.collapsed).toBe(false);
    await expect(labels(few)).toEqual(['1', '2', '3']);
    await expect(wide.collapsed).toBe(false);
    await expect(labels(wide)).toEqual(['1', '9', '10', '11', '20']);
    // Resizing the container switches between the two without a reload.
    const holder = canvasElement.querySelector<HTMLElement>('#wide')!;
    holder.style.inlineSize = '320px';
    await waitFor(() => expect(wide.collapsed).toBe(true));
    holder.style.inlineSize = '720px';
    await waitFor(() => expect(wide.collapsed).toBe(false));
  },
};

export const ThemeContract: Story = {
  render: () => html`<section data-sp-mode-style="Helios" data-sp-mode-primary="Purple" data-sp-mode-color-scheme="Dark" data-sp-mode-contrast="High" data-sp-mode-density="Compact" dir="rtl" style="display:grid;gap:var(--sp-space-section-gap);padding:var(--sp-space-surface-padding);background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default);max-inline-size:100%;box-sizing:border-box"><p dir="ltr" style="margin:0">Helios · Compact · Dark · High contrast · RTL</p><sp-pagination label="Full" first-last .count=${20} .page=${8}><span slot="summary">71 to 80 of 200</span></sp-pagination><sp-pagination label="Compact" variant="compact" .count=${20} .page=${8}></sp-pagination><sp-pagination label="Disabled" disabled .count=${20} .page=${8}></sp-pagination><div dir="ltr" data-sp-mode-style="Ares" data-sp-mode-density="Relaxed" data-sp-mode-color-scheme="Light" style="background:var(--sp-color-surface-default);padding:var(--sp-space-surface-padding)"><sp-pagination label="Nested" .count=${20} .page=${8}></sp-pagination></div></section>`,
  play: async ({ canvasElement }) => {
    const [full, compact, disabled, nested] = [...canvasElement.querySelectorAll<SpPagination>('sp-pagination')];
    for (const host of [full, compact, disabled, nested]) await ready(host);
    // The current page is a filled, bordered control in every Style, scheme and contrast.
    // The fill eases in over the instant duration when ui-sdk marks the current page, so wait for it.
    for (const host of [full, nested]) await waitFor(() => expect(getComputedStyle(parts(host).current!).backgroundColor).not.toBe('rgba(0, 0, 0, 0)'));
    await expect(parseFloat(getComputedStyle(parts(full).current!).borderTopLeftRadius)).toBeGreaterThan(12);
    await expect(parseFloat(getComputedStyle(parts(nested).current!).borderTopLeftRadius)).toBe(0);
    await expect(parts(nested).current!.getBoundingClientRect().height).toBeGreaterThan(parts(full).current!.getBoundingClientRect().height);
    await expect(compact.collapsed).toBe(true);
    await expect(parts(disabled).step('next')!.getAttribute('aria-disabled')).toBe('true');
    // Right-to-left: page 2 sits left of page 1.
    const [first, second] = parts(full).pages;
    await expect(second.getBoundingClientRect().left).toBeLessThan(first.getBoundingClientRect().left);
  },
};
