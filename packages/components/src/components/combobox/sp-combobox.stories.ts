import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import './define.js';
import '../button/define.js';
import type { SpCombobox, ComboboxSize, ComboboxAppearance, ComboboxEntry, ComboboxItem } from './sp-combobox.js';

type Args = {
  label: string;
  placeholder: string;
  description: string;
  error: string;
  value: string;
  multiple: boolean;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
  invalid: boolean;
  clearable: boolean;
  loading: boolean;
  size: ComboboxSize;
  appearance: ComboboxAppearance;
  onInput: (e: Event) => void;
  onChange: (e: Event) => void;
};

const frameworks = () => html`<sp-combobox-item value="next">Next.js</sp-combobox-item><sp-combobox-item value="sveltekit">SvelteKit</sp-combobox-item><sp-combobox-item value="nuxt">Nuxt</sp-combobox-item><sp-combobox-item value="remix" disabled>Remix</sp-combobox-item><sp-combobox-item value="astro">Astro</sp-combobox-item><sp-combobox-item value="solidstart">SolidStart</sp-combobox-item>`;
const countries: ComboboxItem[] = [
  { value: 'ar', label: 'Argentina' }, { value: 'au', label: 'Australia' }, { value: 'at', label: 'Austria', keywords: ['österreich'] },
  { value: 'be', label: 'Belgium', keywords: ['belgique'] }, { value: 'br', label: 'Brazil', keywords: ['brasil'] }, { value: 'ca', label: 'Canada' },
  { value: 'dk', label: 'Denmark', keywords: ['danmark'] }, { value: 'fi', label: 'Finland', keywords: ['suomi'] }, { value: 'fr', label: 'France' },
  { value: 'de', label: 'Germany', keywords: ['deutschland'] }, { value: 'jp', label: 'Japan', keywords: ['nippon'] }, { value: 'nl', label: 'Netherlands', keywords: ['holland'] },
  { value: 'es', label: 'Spain', keywords: ['españa'] }, { value: 'se', label: 'Sweden', keywords: ['sverige'] }, { value: 'ch', label: 'Switzerland', keywords: ['schweiz', 'suisse'] },
];
const team: ComboboxEntry[] = [
  { type: 'group', label: 'Engineering', items: [{ value: 'hollis', label: 'Hollis Grant', description: 'Owner', keywords: ['hgrant'] }, { value: 'ines', label: 'Inès Moreau', description: 'Admin' }] },
  { type: 'separator' },
  { type: 'group', label: 'Design', items: [{ value: 'kofi', label: 'Kofi Mensah', description: 'Member' }, { value: 'wren', label: 'Wren Takahashi', description: 'Guest', disabled: true }] },
];

const meta: Meta<Args> = {
  title: 'Components/Combobox',
  component: 'sp-combobox',
  args: { label: 'Framework', placeholder: 'Search frameworks', description: 'Type to filter, then press Enter', error: '', value: '', multiple: false, disabled: false, readOnly: false, required: false, invalid: false, clearable: true, loading: false, size: 'base', appearance: 'default', onInput: fn(), onChange: fn() },
  argTypes: { size: { options: ['sm', 'base'], control: 'select' }, appearance: { options: ['default', 'outlined', 'filled'], control: 'select' }, onInput: { table: { disable: true } }, onChange: { table: { disable: true } } },
  render: a => html`<sp-combobox label=${a.label} placeholder=${a.placeholder} description=${a.description} error=${a.error} value=${a.value} size=${a.size} appearance=${a.appearance} ?multiple=${a.multiple} ?disabled=${a.disabled} ?readonly=${a.readOnly} ?required=${a.required} ?invalid=${a.invalid} ?clearable=${a.clearable} ?loading=${a.loading} @input=${a.onInput} @change=${a.onChange}>${frameworks()}</sp-combobox>`,
  parameters: {
    layout: 'padded',
    docs: { description: { component: 'Searchable single or multiple select on ui-sdk Combobox, with owned form state. Typing filters the options and marks the matched text; the arrow keys move a highlight while focus stays in the input; Enter chooses. `multiple` shows each choice as a removable chip inside the field. The input, chips, popup and options render in one shadow root; the item, group and separator elements are hidden data carriers, or pass `items` as data. Shared Field and Select Surface/Menu anatomy inherit the five theme settings. The popup enters from the input and leaves faster; new chips fade and scale in; highlight and filtering never animate.' } },
  },
};
export default meta;
type Story = StoryObj<Args>;

const stack = 'display:grid;gap:var(--sp-form-group-gap);max-inline-size:100%;min-inline-size:0';
const host = (root: HTMLElement, selector = 'sp-combobox') => root.querySelector<SpCombobox>(selector)!;
const settle = () => new Promise(r => setTimeout(r, 50));

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    await userEvent.click(el.input!);
    await userEvent.keyboard('sv');
    await waitFor(() => expect(el.open).toBe(true));
    const visible = [...el.shadowRoot!.querySelectorAll('ui-combobox-item')].filter(i => !i.hidden).map(i => i.getAttribute('value'));
    await expect(visible).toEqual(['sveltekit']);
    await expect(el.shadowRoot!.querySelector('ui-combobox-item[value=sveltekit] mark')?.textContent).toBe('Sv');
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(el.value).toBe('sveltekit'));
    await expect(el.input!.value).toBe('SvelteKit');
    await expect(args.onInput).toHaveBeenCalledTimes(1);
    await expect(args.onChange).toHaveBeenCalledTimes(1);
  },
};

/** Options as data, with groups, a separator, descriptions, keywords and per-value icon slots. */
export const Items: Story = {
  render: () => html`<sp-combobox label="Assignee" placeholder="Search people" description="Try “hgrant”: keywords match without showing" .items=${team} clearable><span slot="start-hollis" aria-hidden="true">●</span><span slot="start-kofi" aria-hidden="true">●</span></sp-combobox>`,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    await expect(el.shadowRoot!.querySelectorAll('ui-combobox-item').length).toBe(4);
    await expect(el.shadowRoot!.querySelectorAll('ui-combobox-group').length).toBe(2);
    await userEvent.click(el.input!);
    await userEvent.keyboard('hgrant');
    await waitFor(() => expect([...el.shadowRoot!.querySelectorAll('ui-combobox-item')].filter(i => !i.hidden).map(i => i.getAttribute('value'))).toEqual(['hollis']));
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(el.value).toBe('hollis'));
  },
};

/** The item elements are carriers: they stay hidden and the combobox renders their options. */
export const Carriers: Story = {
  render: () => html`<sp-combobox label="Carriers" value="b"><sp-combobox-group label="Letters"><sp-combobox-item value="a" description="The first">Alpha</sp-combobox-item><sp-combobox-item value="b">Beta</sp-combobox-item></sp-combobox-group><sp-combobox-separator></sp-combobox-separator><sp-combobox-item value="g" keywords="third"><span slot="start" aria-hidden="true">γ</span>Gamma</sp-combobox-item></sp-combobox>`,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    const carrier = el.querySelector('sp-combobox-item')!;
    await expect(getComputedStyle(carrier).display).toBe('none');
    await expect(el.input!.value).toBe('Beta');
    carrier.textContent = 'Renamed';
    await waitFor(() => expect(el.shadowRoot!.querySelector('ui-combobox-item[value=a] .item-label')?.textContent).toBe('Renamed'));
  },
};

export const Sizes: Story = { render: () => html`<div style=${stack}>${(['sm', 'base'] as const).map(size => html`<sp-combobox label=${'Size ' + size} size=${size} value="astro" clearable>${frameworks()}</sp-combobox><sp-combobox label=${'Multiple ' + size} size=${size} multiple value="next,astro">${frameworks()}</sp-combobox>`)}</div>` };

export const Appearances: Story = { render: () => html`<div style=${stack}>${(['default', 'outlined', 'filled'] as const).map(appearance => html`<sp-combobox label=${appearance} appearance=${appearance} value="nuxt">${frameworks()}</sp-combobox>`)}</div>` };

export const Disabled: Story = {
  render: () => html`<div style=${stack}><sp-combobox label="Disabled" value="next" disabled clearable>${frameworks()}</sp-combobox><sp-combobox label="Disabled multiple" multiple value="next,astro" disabled>${frameworks()}</sp-combobox><sp-combobox label="Read only" value="astro" readonly>${frameworks()}</sp-combobox></div>`,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    await expect(el.input!.disabled).toBe(true);
    const readonly = canvasElement.querySelectorAll<SpCombobox>('sp-combobox')[2];
    await userEvent.click(readonly.input!);
    await settle();
    await expect(readonly.open).toBe(false);
  },
};

export const Invalid: Story = { render: () => html`<div style=${stack}><sp-combobox label="Framework" error="Choose a supported framework" value="nuxt">${frameworks()}</sp-combobox><sp-combobox label="Frameworks" multiple invalid description="Pick at least two">${frameworks()}</sp-combobox></div>` };

export const Empty: Story = {
  render: () => html`<div style=${stack}><sp-combobox label="Framework" description="Type “zzz” to see the empty state">${frameworks()}<span slot="empty">No framework matches. Check the spelling.</span></sp-combobox><sp-combobox label="No options"></sp-combobox></div>`,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    await userEvent.click(el.input!);
    await userEvent.keyboard('zzz');
    await waitFor(() => expect(el.shadowRoot!.querySelector<HTMLElement>('ui-combobox-empty')!.hidden).toBe(false));
    await expect(el.shadowRoot!.querySelector('ui-combobox-empty')!.hasAttribute('data-empty')).toBe(true);
  },
};

const movies = ['The Shawshank Redemption', 'The Godfather', 'The Dark Knight', 'Pulp Fiction', 'Inception', 'The Matrix', 'Goodfellas', 'Interstellar', 'Parasite', 'Spirited Away', 'Whiplash', 'The Prestige', 'Arrival'];
const search = (query: string) => new Promise<ComboboxItem[]>(resolve => setTimeout(() => resolve(movies.filter(t => t.toLowerCase().includes(query.trim().toLowerCase())).map(t => ({ value: t.toLowerCase().replace(/\W+/g, '-'), label: t }))), 600));
/** Server results: `filter="none"`, `sp-search` for each query, `loading` while the request runs, then new `items`. */
export const Loading: Story = {
  render: () => {
    let request = 0;
    const onSearch = async (event: CustomEvent<{ query: string }>) => {
      const el = event.currentTarget as SpCombobox;
      const id = ++request;
      el.loading = true;
      const items = await search(event.detail.query);
      if (id !== request) return;
      el.items = items;
      el.loading = false;
    };
    return html`<div style=${stack}><sp-combobox label="Movie" placeholder="Search movies" filter="none" description="Results arrive after a short delay" @sp-search=${onSearch}></sp-combobox><sp-combobox label="Always loading" loading filter="none"><span slot="loading">Searching the catalog</span></sp-combobox></div>`;
  },
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    await userEvent.click(el.input!);
    await userEvent.keyboard('the');
    await waitFor(() => expect(el.loading).toBe(true));
    await waitFor(() => expect(el.shadowRoot!.querySelector('ui-combobox-status')).not.toBeNull());
    await waitFor(() => expect(el.loading).toBe(false), { timeout: 3000 });
    await waitFor(() => expect(el.shadowRoot!.querySelectorAll('ui-combobox-item').length).toBe(5));
  },
};

/** Chips inside the field: choose to toggle, Backspace in the empty input removes the last chip, and each chip has a remove button. */
export const Multiple: Story = {
  render: () => html`<div style=${stack}><sp-combobox label="Countries" placeholder="Add countries" multiple clearable value="fr,jp" .items=${countries}></sp-combobox><sp-combobox label="Up to three labels" multiple max-selected="3" value="bug,design"><sp-combobox-item value="bug">Bug</sp-combobox-item><sp-combobox-item value="feature">Feature</sp-combobox-item><sp-combobox-item value="docs">Documentation</sp-combobox-item><sp-combobox-item value="design">Design</sp-combobox-item><sp-combobox-item value="perf">Performance</sp-combobox-item></sp-combobox></div>`,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    const chips = () => [...el.shadowRoot!.querySelectorAll('ui-combobox-chip')].map(c => c.getAttribute('data-value'));
    await waitFor(() => expect(chips()).toEqual(['fr', 'jp']));
    await userEvent.click(el.input!);
    await userEvent.keyboard('swe');
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(el.values).toEqual(['fr', 'jp', 'se']));
    await expect(el.input!.value).toBe('');
    await waitFor(() => expect(chips()).toEqual(['fr', 'jp', 'se']));
    await userEvent.keyboard('{Backspace}');
    await waitFor(() => expect(el.values).toEqual(['fr', 'jp']));
    await userEvent.click(el.shadowRoot!.querySelector<HTMLButtonElement>('ui-combobox-chip[data-value=fr] button')!);
    await waitFor(() => expect(el.values).toEqual(['jp']));
  },
};

export const Styles: Story = { render: () => html`<div style=${stack}>${['Atlas', 'Selene', 'Helios', 'Ares'].map(style => html`<section data-sp-mode-style=${style} style=${stack}><sp-combobox label=${style} value="astro" clearable>${frameworks()}</sp-combobox><sp-combobox label=${style + ' multiple'} multiple value="next,nuxt">${frameworks()}</sp-combobox></section>`)}</div>` };

export const Density: Story = { render: () => html`<div style=${stack}>${['Relaxed', 'Compact'].map(density => html`<section data-sp-mode-density=${density} style=${stack}><sp-combobox label=${density} description="Open to review row spacing" value="nuxt">${frameworks()}</sp-combobox><sp-combobox label=${density + ' multiple'} multiple value="next,astro,solidstart">${frameworks()}</sp-combobox></section>`)}</div>` };

export const RTL: Story = { render: () => html`<section dir="rtl" style=${stack}><sp-combobox label="إطار العمل" placeholder="ابحث" value="next" clearable>${frameworks()}</sp-combobox><sp-combobox label="أطر متعددة" multiple value="next,astro">${frameworks()}</sp-combobox></section>` };

export const InForm: Story = {
  render: () => html`<form style=${stack} @submit=${(e: SubmitEvent) => { e.preventDefault(); const form = e.target as HTMLFormElement; form.querySelector('output')!.value = JSON.stringify([...new FormData(form)]); }}><sp-combobox label="Framework" name="framework" required>${frameworks()}</sp-combobox><sp-combobox label="Also uses" name="also" multiple value="astro">${frameworks()}</sp-combobox><div style="display:flex;gap:var(--sp-form-group-gap)"><sp-button type="submit">Save</sp-button><sp-button type="reset" variant="secondary">Reset</sp-button></div><output></output></form>`,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    await expect(el.validity.valueMissing).toBe(true);
    await userEvent.click(el.input!);
    await userEvent.keyboard('nu{Enter}');
    await waitFor(() => expect(el.value).toBe('nuxt'));
    await userEvent.click(canvasElement.querySelector('[type=submit]')!.shadowRoot!.querySelector('button')!);
    await expect(canvasElement.querySelector('output')!.value).toBe(JSON.stringify([['framework', 'nuxt'], ['also', 'astro']]));
    await userEvent.click(canvasElement.querySelector('[type=reset]')!.shadowRoot!.querySelector('button')!);
    await waitFor(() => expect(el.value).toBe(''));
    await waitFor(() => expect(el.input!.value).toBe(''));
  },
};

/** Motion: the popup enters from the field, new chips fade and scale in, and the chevron turns. Reduced motion keeps only the fades. */
export const Motion: Story = { render: () => html`<div style=${stack}><sp-combobox label="Open me" value="nuxt">${frameworks()}</sp-combobox><sp-combobox label="Add chips" multiple .items=${countries}></sp-combobox></div>` };

export const ThemeContract: Story = { render: () => html`<section data-sp-mode-style="Helios" data-sp-mode-primary="Purple" data-sp-mode-color-scheme="Dark" data-sp-mode-contrast="High" data-sp-mode-density="Compact" dir="rtl" style="display:grid;gap:var(--sp-form-group-gap);padding:var(--sp-surface-content-padding);background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default);max-inline-size:100%;box-sizing:border-box"><p dir="ltr" style="margin:0">Helios · Compact · Dark · High contrast · RTL</p><sp-combobox label="System options, Purple Brand" value="astro">${frameworks()}</sp-combobox><sp-combobox label="Chips" multiple value="next,nuxt">${frameworks()}</sp-combobox><div data-sp-mode-style="Ares" data-sp-mode-density="Relaxed" dir="ltr"><sp-combobox label="Nested Ares, Relaxed, LTR" multiple value="astro">${frameworks()}</sp-combobox></div></section>` };
