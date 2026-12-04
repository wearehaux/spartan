import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, waitFor } from 'storybook/test';
import './define.js';
import '../button/define.js';
import type { FileUploadVariant, SpFileUpload } from './sp-file-upload.js';

type Args = { label: string; description: string; accept: string; maxSize: number; maxFiles: number; multiple: boolean; disabled: boolean; required: boolean; variant: FileUploadVariant };
const meta: Meta<Args> = {
  title: 'Components/File Upload', component: 'sp-file-upload',
  args: { label: 'Attachments', description: 'Files upload as soon as you add them.', accept: 'image/*,.pdf', maxSize: 5_000_000, maxFiles: 5, multiple: true, disabled: false, required: false, variant: 'dropzone' },
  argTypes: { variant: { options: ['dropzone', 'compact'], control: 'inline-radio' } },
  render: a => html`<div style=${box}><sp-file-upload label=${a.label} description=${a.description} accept=${a.accept} max-size=${a.maxSize} max-files=${a.maxFiles} variant=${a.variant} ?multiple=${a.multiple} ?disabled=${a.disabled} ?required=${a.required}></sp-file-upload></div>`,
  parameters: { layout: 'padded', docs: { description: { component: 'A drop zone and file list on ui-sdk File Input, rendered in one shadow root. ui-sdk owns the picker, drag and drop, paste and the accept, size and count checks. The element never uploads: it fires `sp-file-add`, `sp-file-remove`, `sp-file-reject` and `sp-file-retry`, and the app reports each upload with `setFileProgress(file, percent)` and `setFileStatus(file, status, message)`. Rejected files show with their reasons and never submit. Form associated: with `name`, each file is appended to the form data. Row actions are in the Tab order and every target is at least 44px. Motion: drag-over color and icon lift, staggered row enter, collapsing row exit, and a status icon swap; reduced motion keeps fades only.' } } },
};
export default meta;
type Story = StoryObj<Args>;
const box = 'inline-size:32rem;max-inline-size:100%';
const stack = 'display:grid;gap:var(--sp-form-group-gap);inline-size:32rem;max-inline-size:100%';

const file = (name: string, size: number, type: string) => new File([new Uint8Array(size)], name, { type });
const SAMPLES = () => [file('Q3 report.pdf', 1_240_000, 'application/pdf'), file('Team photo.png', 820_000, 'image/png'), file('Logo.svg', 12_000, 'image/svg+xml')];

const ready = async (host: SpFileUpload) => {
  await customElements.whenDefined('ui-file-input'); await host.updateComplete;
  await waitFor(() => expect(host.shadowRoot!.querySelector('input[type="file"]')).not.toBeNull());
  return host;
};
/** A real drop, as the browser would send it: dragenter, dragover and drop with the files. */
const drop = (host: SpFileUpload, files: File[]) => {
  const zone = host.shadowRoot!.querySelector('.zone')!;
  const data = new DataTransfer(); for (const f of files) data.items.add(f);
  for (const type of ['dragenter', 'dragover', 'drop']) zone.dispatchEvent(new DragEvent(type, { bubbles: true, composed: true, cancelable: true, dataTransfer: data }));
};
const rows = (host: SpFileUpload) => [...host.shadowRoot!.querySelectorAll<HTMLElement>('.row:not([data-leaving])')];

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const host = await ready(canvasElement.querySelector<SpFileUpload>('sp-file-upload')!);
    const trigger = host.trigger!;
    await expect(trigger).toHaveAccessibleName('Attachments Browse files');
    await expect(host.shadowRoot!.querySelector('.hint')!.textContent).toBe('Images or PDF up to 5 MB, 5 files at most');
    const added: File[][] = [];
    host.addEventListener('sp-file-add', e => added.push((e as CustomEvent).detail.files));
    drop(host, SAMPLES().slice(0, 2));
    await waitFor(() => expect(rows(host).length).toBe(2));
    await expect(added[0].map(f => f.name)).toEqual(['Q3 report.pdf', 'Team photo.png']);
    await expect(rows(host)[0].hasAttribute('data-enter')).toBe(true);
    await expect(rows(host)[1].getAttribute('style')).toContain('--_i:1');
    await waitFor(() => expect(host.shadowRoot!.querySelector('.live')!.textContent).toContain('Added Q3 report.pdf'));
  },
};

export const Multiple: Story = {
  render: () => html`<div style=${box}><sp-file-upload label="Import contacts" multiple accept=".csv,.xlsx" max-files="3"></sp-file-upload></div>`,
  play: async ({ canvasElement }) => {
    const host = await ready(canvasElement.querySelector<SpFileUpload>('sp-file-upload')!);
    host.value = [file('January.csv', 2_400, 'text/csv'), file('February.csv', 3_100, 'text/csv')];
    await host.updateComplete;
    await expect(rows(host).length).toBe(2);
    await expect(rows(host).some(r => r.hasAttribute('data-enter'))).toBe(false);
    const removed: string[] = [];
    host.addEventListener('sp-file-remove', e => removed.push(...(e as CustomEvent).detail.files.map((f: File) => f.name)));
    host.shadowRoot!.querySelector<HTMLButtonElement>('.row .remove')!.click();
    await waitFor(() => expect(host.value.map(f => f.name)).toEqual(['February.csv']));
    await expect(removed).toEqual(['January.csv']);
  },
};

const simulate = (host: SpFileUpload) => {
  for (const [i, f] of host.value.entries()) {
    let p = 0;
    const tick = () => {
      if (!host.isConnected || !host.value.includes(f)) return;
      p += 8 + i * 3;
      if (i === 2 && p > 50) { host.setFileStatus(f, 'error', 'The server timed out.'); return; }
      if (p >= 100) { host.setFileStatus(f, 'success'); return; }
      host.setFileProgress(f, p); setTimeout(tick, 220);
    };
    setTimeout(tick, 300 + i * 150);
  }
};
export const WithProgress: Story = {
  render: () => html`<div style=${box}><sp-file-upload label="Media" multiple @sp-file-add=${(e: Event) => simulate(e.currentTarget as SpFileUpload)} @sp-file-retry=${(e: Event) => simulate(e.currentTarget as SpFileUpload)}></sp-file-upload></div>`,
  play: async ({ canvasElement }) => {
    const host = await ready(canvasElement.querySelector<SpFileUpload>('sp-file-upload')!);
    host.value = SAMPLES();
    simulate(host);
    await waitFor(() => expect(host.entries[0].status).toBe('uploading'));
    await waitFor(() => expect(host.shadowRoot!.querySelector('.row .bar[data-open] sp-progress')).not.toBeNull());
    await waitFor(() => expect(host.entries[2].status).toBe('error'), { timeout: 6000 });
    await expect(host.shadowRoot!.querySelector('[data-status="error"] .retry')).toHaveAccessibleName('Retry Logo.svg');
    await waitFor(() => expect(host.entries[0].status).toBe('success'), { timeout: 8000 });
    await expect(host.shadowRoot!.querySelector('[data-status="success"] .status')!.hasAttribute('data-swap')).toBe(true);
  },
};

export const Errors: Story = {
  render: () => html`<div style=${box}><sp-file-upload label="Logo" accept="image/png,image/svg+xml" max-size="100000" multiple max-files="2" error="Add a square logo."></sp-file-upload></div>`,
  play: async ({ canvasElement }) => {
    const host = await ready(canvasElement.querySelector<SpFileUpload>('sp-file-upload')!);
    const rejected: string[][] = [];
    host.addEventListener('sp-file-reject', e => rejected.push(...(e as CustomEvent).detail.rejections.map((r: { reasons: string[] }) => r.reasons)));
    drop(host, [file('logo.png', 40_000, 'image/png'), file('huge.png', 400_000, 'image/png'), file('notes.pdf', 1_000, 'application/pdf')]);
    await waitFor(() => expect(host.entries.length).toBe(3));
    await expect(host.value.map(f => f.name)).toEqual(['logo.png']);
    await expect(rejected).toEqual([['file-too-large'], ['file-type']]);
    const details = [...host.shadowRoot!.querySelectorAll('[data-status="rejected"] .detail')].map(d => d.textContent);
    await expect(details).toEqual(['Larger than 100 kB.', 'Use PNG or SVG.']);
    await expect(host.shadowRoot!.querySelector('[data-status="rejected"] .remove')).toHaveAccessibleName('Dismiss huge.png');
    await expect(host.trigger!.getAttribute('aria-invalid')).toBe('true');
  },
};

export const Compact: Story = {
  render: () => html`<div style=${box}><sp-file-upload variant="compact" label="Resume" accept=".pdf,.docx" max-size="2000000"></sp-file-upload></div>`,
  play: async ({ canvasElement }) => {
    const host = await ready(canvasElement.querySelector<SpFileUpload>('sp-file-upload')!);
    await expect(host.shadowRoot!.querySelector('.zone')).toBeNull();
    await expect(host.trigger).toHaveAccessibleName('Resume Upload file');
    await expect(getComputedStyle(host.trigger!, '::before').content).toBe('""');
  },
};

export const Disabled: Story = {
  render: () => html`<div style=${stack}><sp-file-upload label="Disabled" disabled multiple></sp-file-upload><sp-file-upload label="Disabled compact" variant="compact" disabled></sp-file-upload></div>`,
  play: async ({ canvasElement }) => {
    const [host] = [...canvasElement.querySelectorAll<SpFileUpload>('sp-file-upload')];
    await ready(host);
    await waitFor(() => expect(host.trigger!.disabled).toBe(true));
    drop(host, SAMPLES());
    await new Promise(r => setTimeout(r, 50));
    await expect(host.entries.length).toBe(0);
  },
};

export const Styles: Story = {
  render: () => html`<div style=${stack}>${['Atlas', 'Selene', 'Helios', 'Ares'].map(style => html`<section data-sp-mode-style=${style}><sp-file-upload label=${style} multiple .value=${SAMPLES().slice(0, 1)}></sp-file-upload></section>`)}</div>`,
};

export const Density: Story = {
  render: () => html`<div style=${stack}>${['Relaxed', 'Compact'].map(density => html`<section data-sp-mode-density=${density}><sp-file-upload label=${density} multiple .value=${SAMPLES().slice(0, 2)}></sp-file-upload></section>`)}</div>`,
  play: async ({ canvasElement }) => {
    const hosts = [...canvasElement.querySelectorAll<SpFileUpload>('sp-file-upload')];
    for (const host of hosts) await ready(host);
    for (const host of hosts) for (const action of host.shadowRoot!.querySelectorAll<HTMLElement>('.action')) {
      const r = action.getBoundingClientRect();
      await expect(r.width >= 44 && r.height >= 44).toBe(true);
    }
  },
};

export const RTL: Story = {
  render: () => html`<div dir="rtl" style=${stack}><sp-file-upload label="المرفقات" multiple .value=${SAMPLES()}></sp-file-upload><sp-file-upload variant="compact" label="Compact" .value=${SAMPLES().slice(0, 1)}></sp-file-upload></div>`,
  play: async ({ canvasElement }) => {
    const host = await ready(canvasElement.querySelector<SpFileUpload>('sp-file-upload')!);
    const card = host.shadowRoot!.querySelector('.card')!.getBoundingClientRect(), type = host.shadowRoot!.querySelector('.type')!.getBoundingClientRect();
    await expect(type.right > card.right - card.width / 2).toBe(true);
  },
};

export const InForm: Story = {
  render: () => html`<form style=${stack} @submit=${(e: Event) => e.preventDefault()}><sp-file-upload name="attachments" label="Attachments" multiple required></sp-file-upload><div style="display:flex;gap:var(--sp-space-stack-gap)"><sp-button type="submit">Send</sp-button><sp-button type="reset" variant="secondary">Reset</sp-button></div></form>`,
  play: async ({ canvasElement }) => {
    const form = canvasElement.querySelector('form')!;
    const host = await ready(form.querySelector<SpFileUpload>('sp-file-upload')!);
    await expect(form.checkValidity()).toBe(false);
    await expect(host.validity.valueMissing).toBe(true);
    drop(host, SAMPLES().slice(0, 2));
    await waitFor(() => expect(host.value.length).toBe(2));
    const data = new FormData(form);
    await expect(data.getAll('attachments').map(v => (v as File).name)).toEqual(['Q3 report.pdf', 'Team photo.png']);
    await expect(form.checkValidity()).toBe(true);
    form.reset(); await host.updateComplete;
    await expect(host.value.length).toBe(0);
    await expect(new FormData(form).getAll('attachments').length).toBe(0);
  },
};

export const Motion: Story = {
  render: () => html`<div style=${stack}><p style="margin:0">Add files, then remove one: rows rise in with a 40 ms stagger, leave with a quick fade while the list closes the gap, and a finished upload swaps in its check. Turn on reduced motion to keep the fades only.</p><sp-file-upload label="Motion" multiple @sp-file-add=${(e: Event) => simulate(e.currentTarget as SpFileUpload)}></sp-file-upload><sp-button variant="secondary" @click=${(e: Event) => { const host = (e.currentTarget as HTMLElement).parentElement!.querySelector('sp-file-upload')!; drop(host, SAMPLES()); }}>Add sample files</sp-button></div>`,
  play: async ({ canvasElement }) => {
    const host = await ready(canvasElement.querySelector<SpFileUpload>('sp-file-upload')!);
    const styles = (host.shadowRoot!.adoptedStyleSheets ?? []).flatMap(sheet => [...sheet.cssRules]);
    const reduced = styles.filter((rule): rule is CSSMediaRule => rule instanceof CSSMediaRule && rule.conditionText.includes('prefers-reduced-motion'));
    await expect(reduced.length).toBe(1);
    await expect(reduced[0].cssText).toContain('sp-file-fade');
    drop(host, SAMPLES());
    await waitFor(() => expect(rows(host).length).toBe(3));
    await expect(getComputedStyle(rows(host)[2].querySelector('.card')!).animationDelay).toBe('0.08s');
    host.shadowRoot!.querySelector<HTMLButtonElement>('.row .remove')!.click();
    await waitFor(() => expect(host.shadowRoot!.querySelector('.row[data-leaving]')).not.toBeNull());
    await waitFor(() => expect(host.shadowRoot!.querySelectorAll('.row').length).toBe(2));
  },
};
