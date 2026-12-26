import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import './define.js';
import type { SearchFilter, SearchFilterOption, SearchSuggestion, SpSearchInput } from './sp-search-input.js';

type Args = { placeholder: string; loading: boolean; disabled: boolean; shortcut: string; size: 'sm' | 'base'; onSearch: (e: Event) => void; onFilterChange: (e: Event) => void; onQuery: (e: Event) => void };

const recent = ['quarterly report', 'onboarding checklist', 'billing export'];
const filterOptions: SearchFilterOption[] = [
  { key: 'in', value: 'Projects' }, { key: 'in', value: 'Tasks' }, { key: 'in', value: 'Files' },
  { key: 'status', value: 'Open' }, { key: 'status', value: 'Closed' }, { key: 'owner', value: 'me' },
];
const suggestions: SearchSuggestion[] = [
  { value: 'quarterly report', description: 'Reports · Updated 2 days ago' },
  { value: 'quarterly planning', description: 'Projects · 12 tasks' },
  { value: 'quota usage', description: 'Billing · Usage' },
  { value: 'onboarding checklist', description: 'Tasks · Team' },
  { value: 'invoice template', description: 'Files · PDF' },
];


const meta: Meta<Args> = {
  title: 'Templates/Search Input',
  component: 'sp-search-input',
  args: { placeholder: 'Search projects, tasks and files', loading: false, disabled: false, shortcut: '/', size: 'base', onSearch: fn(), onFilterChange: fn(), onQuery: fn() },
  argTypes: { size: { options: ['sm', 'base'], control: 'inline-radio' }, onSearch: { table: { disable: true } }, onFilterChange: { table: { disable: true } }, onQuery: { table: { disable: true } } },
  render: a => html`<div style="max-inline-size:36rem;min-block-size:22rem"><sp-search-input placeholder=${a.placeholder} shortcut=${a.shortcut} size=${a.size} ?loading=${a.loading} ?disabled=${a.disabled}
    .recent=${recent} .filterOptions=${filterOptions} .suggestions=${suggestions}
    @sp-search-input-search=${a.onSearch} @sp-search-input-filter-change=${a.onFilterChange} @sp-search-input-query=${a.onQuery}></sp-search-input></div>`,
  parameters: {
    layout: 'padded',
    docs: { description: { component: 'A search field on ui-sdk Autocomplete: leading icon, scoped filter chips, a `/` shortcut hint that focuses it, a clear button and a loading state. Focus opens Recent searches and the filters it can add; typing narrows to matching filters and Suggestions. Arrow keys move the highlight while focus stays in the input; Enter searches or chooses. Chips fade and scale in; the icon and spinner swap with a deep scale and blur.' } },
  },
};
export default meta;
type Story = StoryObj<Args>;

const host = (root: HTMLElement) => root.querySelector<SpSearchInput>('sp-search-input')!;
const items = (el: SpSearchInput) => [...el.shadowRoot!.querySelectorAll<HTMLElement>('ui-autocomplete-item')].map(i => i.getAttribute('label'));
const stack = 'display:grid;gap:var(--sp-density-space-4);max-inline-size:36rem;min-inline-size:0';

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    // The shortcut focuses the field from the page.
    (document.activeElement as HTMLElement | null)?.blur();
    await userEvent.keyboard('/');
    await waitFor(() => expect(el.shadowRoot!.activeElement).toBe(el.input));
    await expect(el.input!.value).toBe('');
    // Focus opens recent searches and the filters.
    await waitFor(() => expect(items(el)).toContain('quarterly report'));
    await expect(items(el)).toContain('in:Projects');
    await userEvent.keyboard('quar');
    await waitFor(() => expect(args.onQuery).toHaveBeenCalled());
    await waitFor(() => expect(items(el)).toEqual(['quarterly report', 'quarterly planning']));
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(args.onSearch).toHaveBeenCalledTimes(1));
    await expect((args.onSearch as ReturnType<typeof fn>).mock.calls[0][0].detail).toEqual({ query: 'quar', filters: [], source: 'enter' });
  },
};

export const WithFilters: Story = {
  render: a => html`<div style="max-inline-size:36rem;min-block-size:22rem"><sp-search-input placeholder="Search" value="roadmap" .filters=${[{ key: 'in', value: 'Projects' }, { key: 'status', value: 'Open' }] as SearchFilter[]} .recent=${recent} .filterOptions=${filterOptions} .suggestions=${suggestions}
    @sp-search-input-search=${a.onSearch} @sp-search-input-filter-change=${a.onFilterChange}></sp-search-input></div>`,
  play: async ({ canvasElement, args }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    await expect(el.shadowRoot!.querySelectorAll('.chip').length).toBe(2);
    // Remove a chip with its button.
    await userEvent.click(el.shadowRoot!.querySelector<HTMLElement>('.chip-remove')!);
    await expect(args.onFilterChange).toHaveBeenCalledTimes(1);
    await expect(el.filters).toEqual([{ key: 'status', value: 'Open' }]);
    // Add a filter from the popup with the keyboard.
    el.value = '';
    await el.updateComplete;
    await userEvent.click(el.input!);
    await userEvent.keyboard('owner');
    await waitFor(() => expect(items(el)).toEqual(['owner:me']));
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await waitFor(() => expect(el.filters).toEqual([{ key: 'status', value: 'Open' }, { key: 'owner', value: 'me' }]));
    await expect(el.input!.value).toBe('');
    // Backspace in the empty input removes the last chip.
    await userEvent.keyboard('{Backspace}');
    await waitFor(() => expect(el.filters).toEqual([{ key: 'status', value: 'Open' }]));
  },
};

/** Choosing a suggestion fills the text and runs the search with the applied filters. */
export const ChooseSuggestion: Story = {
  render: a => html`<div style="max-inline-size:36rem;min-block-size:22rem"><sp-search-input .filters=${[{ key: 'status', value: 'Open' }] as SearchFilter[]} .filterOptions=${filterOptions} .suggestions=${suggestions} @sp-search-input-search=${a.onSearch}></sp-search-input></div>`,
  play: async ({ canvasElement, args }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    await userEvent.click(el.input!);
    await userEvent.keyboard('quota');
    await waitFor(() => expect(items(el)).toEqual(['quota usage']));
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await waitFor(() => expect(args.onSearch).toHaveBeenCalledTimes(1));
    await expect((args.onSearch as ReturnType<typeof fn>).mock.calls[0][0].detail).toEqual({ query: 'quota usage', filters: [{ key: 'status', value: 'Open' }], source: 'suggestion' });
    await expect(el.value).toBe('quota usage');
  },
};

export const Loading: Story = {
  render: () => html`<div style="max-inline-size:36rem;min-block-size:16rem"><sp-search-input value="quarterly" loading .filters=${[{ key: 'in', value: 'Projects' }]} .filterOptions=${filterOptions}></sp-search-input></div>`,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    await expect(el.shadowRoot!.querySelector('.field')!.hasAttribute('data-loading')).toBe(true);
  },
};

/** Typing `key:value` that names an offered filter and pressing Enter turns it into a chip. */
export const TypedFilters: Story = {
  play: async ({ canvasElement, args }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    await userEvent.click(el.input!);
    await userEvent.keyboard('status:Open invoices{Enter}');
    await waitFor(() => expect(el.filters).toEqual([{ key: 'status', value: 'Open' }]));
    await expect((args.onSearch as ReturnType<typeof fn>).mock.calls[0][0].detail.query).toBe('invoices');
    // Clear empties the text and the filters.
    await userEvent.click(el.shadowRoot!.querySelector<HTMLElement>('.clear')!);
    await expect(el.filters).toEqual([]);
    await expect(el.value).toBe('');
  },
};

export const Disabled: Story = { args: { disabled: true } };

export const Styles: Story = {
  render: () => html`<div style=${stack}>${['Atlas', 'Selene', 'Helios', 'Ares'].map(style => html`<section data-sp-mode-style=${style} style="display:grid;gap:var(--sp-density-space-2)"><strong>${style}</strong><sp-search-input .filters=${[{ key: 'in', value: 'Projects' }]} .filterOptions=${filterOptions} .recent=${recent}></sp-search-input></section>`)}</div>`,
};

export const Dark: Story = {
  render: () => html`<section data-sp-mode-color-scheme="Dark" style="${stack};padding:var(--sp-density-space-6);background:var(--sp-color-background-default);color:var(--sp-color-foreground-default);min-block-size:22rem"><sp-search-input .filters=${[{ key: 'status', value: 'Open' }]} .filterOptions=${filterOptions} .recent=${recent} .suggestions=${suggestions}></sp-search-input><sp-search-input value="quarterly" loading></sp-search-input></section>`,
};

export const Density: Story = {
  render: () => html`<div style=${stack}>${['Relaxed', 'Compact'].map(density => html`<section data-sp-mode-density=${density} style="display:grid;gap:var(--sp-density-space-2)"><strong>${density}</strong><sp-search-input .filters=${[{ key: 'in', value: 'Tasks' }]} .filterOptions=${filterOptions}></sp-search-input><sp-search-input size="sm" placeholder="Small"></sp-search-input></section>`)}</div>`,
};

export const RTL: Story = {
  render: () => html`<section dir="rtl" style=${stack}><sp-search-input placeholder="ابحث في المشاريع" label="بحث" .filters=${[{ key: 'in', value: 'المشاريع' }]} .filterOptions=${[{ key: 'status', value: 'مفتوح' }]} .recent=${['تقرير ربع سنوي']}></sp-search-input></section>`,
};
