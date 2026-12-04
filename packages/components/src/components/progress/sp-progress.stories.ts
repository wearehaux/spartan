import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, waitFor } from 'storybook/test';
import './define.js';
import '../button/define.js';
import type { ProgressShape, ProgressSize, ProgressTone, SpProgress } from './sp-progress.js';

type Args = { label: string; description: string; value: number; min: number; max: number; indeterminate: boolean; shape: ProgressShape; size: ProgressSize; tone: ProgressTone; showValue: boolean; striped: boolean; animated: boolean };
const meta: Meta<Args> = {
  title: 'Components/Progress', component: 'sp-progress',
  args: { label: 'Storage used', description: '6.4 GB of 10 GB', value: 64, min: 0, max: 100, indeterminate: false, shape: 'linear', size: 'md', tone: 'primary', showValue: true, striped: false, animated: false },
  argTypes: {
    shape: { options: ['linear', 'circular'], control: 'inline-radio' }, size: { options: ['sm', 'md', 'lg'], control: 'inline-radio' },
    tone: { options: ['neutral', 'primary', 'success', 'warning', 'danger', 'current'], control: 'select' },
  },
  render: a => html`<div style="inline-size:24rem;max-inline-size:100%"><sp-progress label=${a.label} description=${a.description} value=${a.value} min=${a.min} max=${a.max} shape=${a.shape} size=${a.size} tone=${a.tone} ?indeterminate=${a.indeterminate} ?show-value=${a.showValue} ?striped=${a.striped} ?animated=${a.animated}></sp-progress></div>`,
  parameters: { layout: 'padded', docs: { description: { component: 'Progress of a task, linear or circular, built on the ui-sdk progress and rendered entirely in one shadow root. ui-sdk owns the progressbar role and aria-valuemin, aria-valuemax, aria-valuenow and aria-valuetext. Leave `value` out (or set `indeterminate`) when the amount of work is unknown: there is no aria-valuenow and the bar sweeps, or the ring turns; under reduced motion both are still patterns. An accessible name is required: set `label`, fill the label slot, or set `aria-label`. Slots: label, value, description. Parts: root, header, label, value, track, indicator, ring, description. Tones: neutral, primary (Brand), success, warning, danger (Semantic status roles) and current (the surrounding text color, for a ring in a button). Do not rely on color: the label or description says what a tone means. It fires no events.' } } },
};
export default meta;
type Story = StoryObj<Args>;
const stack = 'display:grid;gap:var(--sp-form-group-gap);max-inline-size:28rem;min-inline-size:0';
const row = 'display:flex;flex-wrap:wrap;align-items:center;gap:var(--sp-space-stack-gap);min-inline-size:0';

/** Waits until ui-sdk has upgraded the parts and the root carries the progressbar role. */
const ready = async (host: SpProgress) => {
  await customElements.whenDefined('ui-progress'); await host.updateComplete;
  const root = host.shadowRoot!.querySelector<HTMLElement>('ui-progress')!;
  await waitFor(() => expect(root.getAttribute('role')).toBe('progressbar'));
  return root;
};
const part = (host: SpProgress, selector: string) => host.shadowRoot!.querySelector<HTMLElement>(selector)!;
const width = (el: Element) => el.getBoundingClientRect().width;
const fill = (host: SpProgress) => getComputedStyle(part(host, 'ui-progress-indicator')).backgroundColor;
/** The stylesheet rules inside a media query, found without emulating the media feature. */
const mediaRules = (host: SpProgress, query: string) => (host.shadowRoot!.adoptedStyleSheets ?? []).flatMap(sheet => [...sheet.cssRules]).filter((rule): rule is CSSMediaRule => rule instanceof CSSMediaRule && rule.conditionText.includes(query));

export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpProgress>('sp-progress')!; const root = await ready(host);
    await expect(root).toHaveAccessibleName('Storage used');
    await expect(root.getAttribute('aria-valuemin')).toBe('0'); await expect(root.getAttribute('aria-valuemax')).toBe('100');
    await expect(root.getAttribute('aria-valuenow')).toBe('64'); await expect(root.getAttribute('aria-valuetext')).toBe('64%');
    await expect(part(host, 'ui-progress-value').textContent).toBe('64%');
    // A new value updates the bar and the reading.
    host.value = 80; await host.updateComplete;
    await waitFor(() => expect(root.getAttribute('aria-valuenow')).toBe('80'));
    await expect(root.getAttribute('aria-valuetext')).toBe('80%');
    await waitFor(() => expect(part(host, 'ui-progress-indicator').style.width).toBe('80%'));
    // Unknown progress has no valuenow and says so on every part.
    host.indeterminate = true; await host.updateComplete;
    await waitFor(() => expect(root.hasAttribute('aria-valuenow')).toBe(false));
    await expect(root.hasAttribute('data-indeterminate')).toBe(true);
    await expect(host.getAttribute('status')).toBe('indeterminate');
    host.indeterminate = false; await host.updateComplete;
    await waitFor(() => expect(root.getAttribute('aria-valuenow')).toBe('80'));
    // The same bar without a value is unknown too.
    host.value = null; await host.updateComplete;
    await waitFor(() => expect(root.hasAttribute('aria-valuenow')).toBe(false));
  },
};
export const Linear: Story = {
  render: () => html`<div style=${stack}><sp-progress label="Uploading photos" value="64" show-value></sp-progress><sp-progress aria-label="Plain bar, no visible label" value="30"></sp-progress></div>`,
  play: async ({ canvasElement }) => {
    const [labelled, plain] = [...canvasElement.querySelectorAll<SpProgress>('sp-progress')];
    const root = await ready(labelled); const bare = await ready(plain);
    await expect(root).toHaveAccessibleName('Uploading photos');
    await expect(bare).toHaveAccessibleName('Plain bar, no visible label');
    // The fill spans the track and slides with translate, so the part inside the track is as wide as the
    // value and starts at the inline start of the track. Wait for the slide to settle.
    const track = part(labelled, 'ui-progress-track').getBoundingClientRect();
    await waitFor(() => expect(Math.abs((part(labelled, 'ui-progress-indicator').getBoundingClientRect().right - track.left) / track.width - 0.64)).toBeLessThan(0.01));
    await expect(Math.abs(Math.max(part(labelled, 'ui-progress-indicator').getBoundingClientRect().left, track.left) - track.left)).toBeLessThan(1);
    // No label and no value: no header row.
    await expect(getComputedStyle(part(plain, '.header')).display).toBe('none');
  },
};
export const Circular: Story = {
  render: () => html`<div style=${row}>${(['sm', 'md', 'lg'] as const).map(size => html`<sp-progress shape="circular" size=${size} value="64" show-value label=${'Profile complete ' + size}></sp-progress>`)}</div>`,
  play: async ({ canvasElement }) => {
    const hosts = [...canvasElement.querySelectorAll<SpProgress>('sp-progress')];
    for (const host of hosts) { const root = await ready(host); await expect(root.getAttribute('aria-valuenow')).toBe('64'); await expect(root.getAttribute('aria-valuetext')).toBe('64%'); }
    const [sm, md, lg] = hosts.map(host => part(host, '.ring').getBoundingClientRect());
    // The ring is square and grows with size.
    await expect(Math.abs(md.width - md.height)).toBeLessThan(1);
    await expect(sm.width).toBeLessThan(md.width); await expect(md.width).toBeLessThan(lg.width);
    // The arc is painted from the value: a conic gradient stopping at 64%.
    await expect(getComputedStyle(part(hosts[1], 'ui-progress-indicator')).backgroundImage).toContain('conic-gradient');
    await expect(getComputedStyle(part(hosts[1], 'ui-progress-indicator')).backgroundImage).toContain('64%');
    // The value sits in the ring for md and lg, and a small ring shows no value text.
    await expect(getComputedStyle(part(hosts[0], 'ui-progress-value')).display).toBe('none');
    const ring = part(hosts[2], '.ring').getBoundingClientRect(), text = part(hosts[2], 'ui-progress-value').getBoundingClientRect();
    await expect(text.left).toBeGreaterThanOrEqual(ring.left); await expect(text.right).toBeLessThanOrEqual(ring.right);
  },
};
export const Sizes: Story = {
  render: () => html`<div style=${stack}>${(['sm', 'md', 'lg'] as const).map(size => html`<sp-progress size=${size} label=${'Size ' + size} value="55" show-value></sp-progress>`)}</div>`,
  play: async ({ canvasElement }) => {
    const hosts = [...canvasElement.querySelectorAll<SpProgress>('sp-progress')]; for (const host of hosts) await ready(host);
    const [sm, md, lg] = hosts.map(host => part(host, 'ui-progress-track').getBoundingClientRect().height);
    await expect(sm).toBeLessThan(md); await expect(md).toBeLessThan(lg);
  },
};
export const Tones: Story = {
  render: () => html`<div style=${stack}>
    <sp-progress tone="neutral" label="Neutral: 40% of the import is processed" value="40" show-value></sp-progress>
    <sp-progress tone="primary" label="Primary follows the Brand hue" value="55" show-value></sp-progress>
    <sp-progress tone="success" label="Success: backup is healthy" value="70" show-value></sp-progress>
    <sp-progress tone="warning" label="Warning: storage is almost full" description="Free up space or upgrade to keep uploading." value="86" show-value></sp-progress>
    <sp-progress tone="danger" label="Danger: seat limit reached" description="Remove a member to invite someone new." value="100" show-value striped></sp-progress>
    <div style="color:var(--sp-color-primary-text)"><sp-progress tone="current" label="Current: takes the text color" value="45" show-value></sp-progress></div>
  </div>`,
  play: async ({ canvasElement }) => {
    const hosts = [...canvasElement.querySelectorAll<SpProgress>('sp-progress')]; for (const host of hosts) await ready(host);
    const [neutral, primary, success, warning, danger] = hosts.slice(0, 5).map(fill);
    await expect(new Set([neutral, primary, success, warning, danger]).size).toBe(5);
    // Every tone keeps a distinguishable track, and the label carries the meaning.
    for (const host of hosts) await expect(getComputedStyle(part(host, 'ui-progress-track')).backgroundColor).not.toBe(fill(host));
    await expect(hosts[3].shadowRoot!.querySelector('ui-progress-label')!.textContent).toContain('almost full');
    // Warning's light yellow fill is edged with its darker border role to hold its contrast.
    await expect(getComputedStyle(part(hosts[3], 'ui-progress-indicator')).boxShadow).not.toBe('none');
    // Danger here is striped, a cue that does not depend on color.
    await expect(getComputedStyle(part(hosts[4], 'ui-progress-indicator')).backgroundImage).toContain('linear-gradient');
  },
};
export const Indeterminate: Story = {
  render: () => html`<div style=${stack}><sp-progress label="Connecting to server" indeterminate></sp-progress><div style=${row}><sp-progress shape="circular" label="Syncing" size="lg" indeterminate></sp-progress><sp-progress shape="circular" size="sm" aria-label="Loading" indeterminate></sp-progress></div></div>`,
  play: async ({ canvasElement }) => {
    const [linear, ring, small] = [...canvasElement.querySelectorAll<SpProgress>('sp-progress')];
    const root = await ready(linear); await ready(ring); await ready(small);
    // Unknown progress still communicates: a named progressbar without a reading.
    await expect(root).toHaveAccessibleName('Connecting to server');
    await expect(root.hasAttribute('aria-valuenow')).toBe(false);
    await expect(part(linear, 'ui-progress-indicator').hasAttribute('data-indeterminate')).toBe(true);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) {
      await expect(getComputedStyle(part(linear, 'ui-progress-indicator')).animationName).toBe('sweep');
      await expect(getComputedStyle(part(ring, 'ui-progress-track')).animationName).toBe('spin');
      // The highlight is a third of the track, not a measured value.
      await expect(Math.abs(width(part(linear, 'ui-progress-indicator')) / width(part(linear, 'ui-progress-track')) - 1 / 3)).toBeLessThan(0.02);
    }
  },
};
export const WithLabelAndValue: Story = {
  name: 'With label and value',
  render: () => html`<div style=${stack}>
    <sp-progress label="Exporting video" description="Estimated 2 minutes left" value="64" show-value></sp-progress>
    <sp-progress id="gb" label="Download" value="120" max="250" show-value></sp-progress>
    <sp-progress id="files" label="Copying files" value="3" max="12" show-value><span slot="value">3 of 12</span></sp-progress>
    <sp-progress id="de" label="Synchronisierung" value="40" locale="de-DE" show-value></sp-progress>
    <sp-progress id="eta" label="Backup" value="45" max="60" show-value></sp-progress>
    <sp-progress label="Rich label" value="20"><span slot="label">Rich <strong>label</strong> slot</span><span slot="description">Description slot</span></sp-progress>
  </div>`,
  play: async ({ canvasElement }) => {
    const hosts = [...canvasElement.querySelectorAll<SpProgress>('sp-progress')];
    const gb = canvasElement.querySelector<SpProgress>('#gb')!, files = canvasElement.querySelector<SpProgress>('#files')!, de = canvasElement.querySelector<SpProgress>('#de')!, eta = canvasElement.querySelector<SpProgress>('#eta')!;
    gb.format = { style: 'unit', unit: 'gigabyte' };
    files.getValueLabel = (value, details) => `${value} of ${details.max} files, ${details.formatted}`;
    eta.format = (minutes: number) => `${60 - minutes} min left`;
    const roots: HTMLElement[] = []; for (const host of hosts) roots.push(await ready(host));
    const [video, , filesRoot, deRoot, etaRoot, rich] = roots;
    await expect(video).toHaveAccessibleName('Exporting video');
    await expect(video).toHaveAccessibleDescription('Estimated 2 minutes left');
    await expect(part(hosts[0], 'ui-progress-value').textContent).toBe('64%');
    // The visible value is hidden from assistive technology so it is not read twice.
    await expect(part(hosts[0], 'ui-progress-value').getAttribute('aria-hidden')).toBe('true');
    await waitFor(() => expect(roots[1].getAttribute('aria-valuetext')).toMatch(/^120\s?GB$/));
    await expect(part(gb, 'ui-progress-value').textContent).toMatch(/^120\s?GB$/);
    // A slotted value replaces the visible text, and getValueLabel replaces what a screen reader says.
    await waitFor(() => expect(filesRoot.getAttribute('aria-valuetext')).toBe('3 of 12 files, 25%'));
    await expect(files.querySelector('[slot=value]')!.textContent).toBe('3 of 12');
    await expect(getComputedStyle(files.querySelector('[slot=value]')!).display).not.toBe('none');
    await expect(deRoot.getAttribute('aria-valuetext')).toMatch(/^40\s?%$/);
    await waitFor(() => expect(etaRoot.getAttribute('aria-valuetext')).toBe('15 min left'));
    await expect(rich).toHaveAccessibleName('Rich label slot');
    await expect(rich).toHaveAccessibleDescription('Description slot');
  },
};
export const Complete: Story = {
  render: () => html`<div style=${stack}>
    <sp-progress label="Uploading report.pdf" value="99" show-value></sp-progress>
    <sp-progress label="Upload complete" description="report.pdf is ready to share" value="100" show-value></sp-progress>
    <sp-progress label="Quota reached" tone="danger" value="100" show-value></sp-progress>
    <div style=${row}><sp-progress shape="circular" size="lg" label="Profile" value="99" show-value></sp-progress><sp-progress shape="circular" size="lg" label="Profile complete" value="100" show-value></sp-progress></div>
  </div>`,
  play: async ({ canvasElement }) => {
    const [almost, done, danger, ringAlmost, ringDone] = [...canvasElement.querySelectorAll<SpProgress>('sp-progress')];
    const roots: HTMLElement[] = []; for (const host of [almost, done, danger, ringAlmost, ringDone]) roots.push(await ready(host));
    await expect(almost.getAttribute('status')).toBe('progressing'); await expect(done.getAttribute('status')).toBe('complete');
    await expect(roots[1].hasAttribute('data-complete')).toBe(true); await expect(roots[0].hasAttribute('data-complete')).toBe(false);
    await expect(roots[1].getAttribute('aria-valuenow')).toBe('100');
    await waitFor(() => expect(Math.abs(part(done, 'ui-progress-indicator').getBoundingClientRect().left - part(done, 'ui-progress-track').getBoundingClientRect().left)).toBeLessThan(1));
    await expect(Math.abs(width(part(done, 'ui-progress-indicator')) - width(part(done, 'ui-progress-track')))).toBeLessThan(1);
    // A finished Primary bar takes the success role, and the value text still says 100%.
    await expect(fill(done)).not.toBe(fill(almost));
    await expect(part(done, 'ui-progress-value').textContent).toBe('100%');
    // A danger tone keeps its meaning at 100%.
    await expect(fill(danger)).not.toBe(fill(done));
    await expect(getComputedStyle(part(ringDone, 'ui-progress-indicator')).backgroundImage).toContain('100%');
    await expect(getComputedStyle(part(ringAlmost, 'ui-progress-indicator')).backgroundImage).toContain('99%');
  },
};
export const Striped: Story = {
  render: () => html`<div style=${stack}><sp-progress label="Striped" value="60" striped></sp-progress><sp-progress label="Animated stripes" value="60" animated></sp-progress></div>`,
  play: async ({ canvasElement }) => {
    const [striped, animated] = [...canvasElement.querySelectorAll<SpProgress>('sp-progress')]; await ready(striped); await ready(animated);
    await expect(getComputedStyle(part(striped, 'ui-progress-indicator')).backgroundImage).toContain('linear-gradient');
    await expect(getComputedStyle(part(striped, 'ui-progress-indicator')).animationName).toBe('none');
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) await expect(getComputedStyle(part(animated, 'ui-progress-indicator')).animationName).toBe('stripes');
  },
};
export const Styles: Story = {
  render: () => html`<div style=${stack}>${['Atlas', 'Selene', 'Helios', 'Ares'].map(style => html`<section data-sp-mode-style=${style} style=${row}><sp-progress style="flex:1 1 12rem" label=${style} value="60" show-value size="lg"></sp-progress><sp-progress shape="circular" size="lg" aria-label=${style + ' ring'} value="60"></sp-progress></section>`)}</div>`,
  play: async ({ canvasElement }) => {
    const hosts = [...canvasElement.querySelectorAll<SpProgress>('sp-progress')].filter(host => host.shape === 'linear'); for (const host of hosts) await ready(host);
    const radii = hosts.map(host => parseFloat(getComputedStyle(part(host, 'ui-progress-track')).borderTopLeftRadius));
    // Atlas, Selene and Helios round the bar fully (radius capped at half the thickness); Ares is square.
    for (const radius of radii.slice(0, 3)) await expect(radius).toBeGreaterThan(0);
    await expect(radii[3]).toBe(0);
    await expect(parseFloat(getComputedStyle(part(hosts[3], 'ui-progress-indicator')).borderTopLeftRadius)).toBe(0);
  },
};
export const Density: Story = {
  render: () => html`<div style=${stack}>${['Relaxed', 'Compact'].map(density => html`<section data-sp-mode-density=${density} style=${row}><sp-progress style="flex:1 1 12rem" label=${density} value="60" show-value></sp-progress><sp-progress shape="circular" size="sm" aria-label=${density + ' ring'} value="60"></sp-progress></section>`)}</div>`,
  play: async ({ canvasElement }) => {
    const rings = [...canvasElement.querySelectorAll<SpProgress>('sp-progress')].filter(host => host.shape === 'circular'); for (const host of rings) await ready(host);
    const [relaxed, compact] = rings.map(host => part(host, '.ring').getBoundingClientRect().width);
    // The compact ring follows the Density icon size, so it is smaller.
    await expect(compact).toBeLessThan(relaxed);
  },
};
export const Composition: Story = {
  render: () => html`<div style="display:grid;gap:var(--sp-space-section-gap);max-inline-size:28rem;min-inline-size:0">
    <div id="upload" style="display:flex;align-items:center;gap:var(--sp-space-stack-gap);min-inline-size:0">
      <div style="flex:1 1 0;min-inline-size:0"><sp-progress label="quarterly-report-final.pdf" description="Uploading, 3.2 MB of 5 MB" value="64" show-value size="sm"></sp-progress></div>
      <sp-button variant="ghost" size="sm" aria-label="Cancel upload of quarterly-report-final.pdf">Cancel</sp-button>
    </div>
    <section id="quota" style="display:grid;gap:var(--sp-space-stack-gap);padding:var(--sp-space-surface-padding);background:var(--sp-color-surface-default);border:var(--sp-border-width-default) solid var(--sp-color-border-default);border-radius:var(--sp-surface-radius)">
      <sp-progress label="Storage" value="92" max="100" tone="warning" show-value description="You have used 9.2 GB of 10 GB. New uploads stop at 100%."></sp-progress>
      <sp-progress label="Seats" value="8" max="10" show-value tone="neutral" description="8 of 10 seats in use"></sp-progress>
      <sp-progress label="API requests" value="1250" max="1000" tone="danger" show-value description="Over the monthly limit. Requests are rate limited."></sp-progress>
    </section>
    <div id="inline" style=${row}>
      <sp-button><sp-progress slot="start" shape="circular" size="sm" tone="current" aria-label="Uploading" value="40"></sp-progress>Uploading</sp-button>
      <sp-button variant="secondary"><sp-progress slot="start" shape="circular" size="sm" tone="current" aria-label="Working" indeterminate></sp-progress>Working</sp-button>
      <span style="display:inline-flex;align-items:center;gap:var(--sp-space-control-gap)"><sp-progress shape="circular" size="sm" aria-label="Onboarding 3 of 5 steps" value="3" max="5"></sp-progress><span aria-hidden="true">Onboarding</span></span>
    </div>
  </div>`,
  play: async ({ canvasElement }) => {
    const hosts = [...canvasElement.querySelectorAll<SpProgress>('sp-progress')]; const roots: HTMLElement[] = []; for (const host of hosts) roots.push(await ready(host));
    await expect(roots[0]).toHaveAccessibleName('quarterly-report-final.pdf');
    await expect(roots[0]).toHaveAccessibleDescription('Uploading, 3.2 MB of 5 MB');
    // Over the limit clamps the fill to the full track and reads as the maximum.
    const api = hosts[3]; await expect(roots[3].getAttribute('aria-valuenow')).toBe('1000');
    await expect(Math.abs(width(part(api, 'ui-progress-indicator')) - width(part(api, 'ui-progress-track')))).toBeLessThan(1);
    // A ring inside a button draws in the button text color and is as tall as its icon slot.
    const inline = canvasElement.querySelector('#inline')!; const ring = inline.querySelector<SpProgress>('sp-progress')!;
    await expect(ring).toHaveAttribute('tone', 'current');
    await expect(getComputedStyle(part(ring, 'ui-progress-indicator')).backgroundImage).toContain('conic-gradient');
    const button = inline.querySelector('sp-button')!.getBoundingClientRect(), size = part(ring, '.ring').getBoundingClientRect();
    await expect(size.height).toBeLessThan(button.height);
    await expect(roots[4]).toHaveAccessibleName('Uploading');
    await expect(roots[6].getAttribute('aria-valuetext')).toBe('60%');
  },
};
export const ReducedMotion: Story = {
  name: 'Reduced motion',
  parameters: { docs: { description: { story: 'Under prefers-reduced-motion: reduce, the indeterminate sweep, the ring rotation and the animated stripes stop. Unknown progress becomes a still diagonal-stripe track and a still dashed ring, so it is never mistaken for a measured value. Enable the OS setting or the browser rendering emulation to review it.' } } },
  render: () => html`<div style=${stack}><sp-progress label="Connecting" indeterminate></sp-progress><sp-progress label="Animated stripes" value="50" animated></sp-progress><sp-progress shape="circular" size="lg" aria-label="Syncing" indeterminate></sp-progress></div>`,
  play: async ({ canvasElement }) => {
    const [linear, striped, ring] = [...canvasElement.querySelectorAll<SpProgress>('sp-progress')]; await ready(linear); await ready(striped); await ready(ring);
    const rules = mediaRules(linear, 'prefers-reduced-motion').flatMap(media => [...media.cssRules] as CSSStyleRule[]);
    // The stylesheet stops every animation inside the media query.
    await expect(rules.some(rule => rule.selectorText.includes('ui-progress-indicator[data-indeterminate]') && rule.style.animationName === 'none')).toBe(true);
    await expect(rules.some(rule => rule.selectorText.includes('ui-progress-track[data-indeterminate]') && rule.style.animationName === 'none')).toBe(true);
    await expect(rules.some(rule => rule.selectorText.includes('[animated]') && rule.style.animationName === 'none')).toBe(true);
    // When the preference is on, the computed styles show the stop and a bar that is still the full track.
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      await expect(getComputedStyle(part(linear, 'ui-progress-indicator')).animationName).toBe('none');
      await expect(getComputedStyle(part(striped, 'ui-progress-indicator')).animationName).toBe('none');
      await expect(getComputedStyle(part(ring, 'ui-progress-track')).animationName).toBe('none');
      await expect(Math.abs(width(part(linear, 'ui-progress-indicator')) - width(part(linear, 'ui-progress-track')))).toBeLessThan(1);
      await expect(getComputedStyle(part(linear, 'ui-progress-indicator')).backgroundImage).toContain('linear-gradient');
      await expect(getComputedStyle(part(ring, 'ui-progress-indicator')).backgroundImage).toContain('repeating-conic-gradient');
    }
    // Either way, unknown progress still has a name and no reading.
    await expect(linear.shadowRoot!.querySelector('ui-progress')!.hasAttribute('aria-valuenow')).toBe(false);
  },
};
export const RTL: Story = {
  name: 'Right to left',
  render: () => html`<div dir="rtl" style=${stack}><sp-progress label="التحميل" value="30" show-value></sp-progress><sp-progress label="Connecting" indeterminate></sp-progress><div style=${row}><sp-progress shape="circular" size="lg" aria-label="Progress" value="30" show-value></sp-progress></div></div>`,
  play: async ({ canvasElement }) => {
    const [bar, , ring] = [...canvasElement.querySelectorAll<SpProgress>('sp-progress')]; await ready(bar); await ready(ring);
    // The fill grows from the inline start, which is the right edge: it slides in from there, so the part
    // inside the track starts at the right edge and is as wide as the value.
    const track = part(bar, 'ui-progress-track').getBoundingClientRect();
    await waitFor(() => expect(Math.abs((track.right - part(bar, 'ui-progress-indicator').getBoundingClientRect().left) / track.width - 0.3)).toBeLessThan(0.01));
    await expect(Math.abs(Math.min(part(bar, 'ui-progress-indicator').getBoundingClientRect().right, track.right) - track.right)).toBeLessThan(1);
    // The ring is mirrored so the arc runs counterclockwise from the top.
    await expect(getComputedStyle(part(ring, 'ui-progress-track')).scale).toBe('-1 1');
  },
};
export const NarrowViewport: Story = {
  name: 'Narrow viewport (320px)',
  render: () => html`<div id="narrow" style="inline-size:320px;max-inline-size:100%;min-inline-size:0;overflow:hidden;display:grid;gap:var(--sp-space-stack-gap)">
    <sp-progress label="A very long file name that has to wrap instead of overflowing its box.pdf" description="Uploading a large file over a slow connection, so this helper text wraps too" value="42" show-value></sp-progress>
    <sp-progress shape="circular" size="lg" label="A long circular label that wraps beside the ring without overflow" description="Helper text beside the ring" value="42" show-value></sp-progress>
  </div>`,
  play: async ({ canvasElement }) => {
    const box = canvasElement.querySelector<HTMLElement>('#narrow')!;
    for (const host of canvasElement.querySelectorAll<SpProgress>('sp-progress')) await ready(host);
    await expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth);
    for (const host of canvasElement.querySelectorAll<SpProgress>('sp-progress')) await expect(host.getBoundingClientRect().width).toBeLessThanOrEqual(box.clientWidth);
  },
};
export const ThemeContract: Story = {
  name: 'Theme contract',
  render: () => html`<section data-sp-mode-style="Helios" data-sp-mode-primary="Purple" data-sp-mode-color-scheme="Dark" data-sp-mode-contrast="High" data-sp-mode-density="Compact" dir="rtl" style="display:grid;gap:var(--sp-space-stack-gap);padding:var(--sp-space-surface-padding);background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default);max-inline-size:100%;box-sizing:border-box"><p dir="ltr" style="margin:0">Helios, Compact, Dark, High contrast, RTL</p><sp-progress label="Primary follows the Purple Brand" value="60" show-value></sp-progress><sp-progress tone="warning" label="Warning" description="Semantic status roles stay put" value="80" show-value></sp-progress><div style="display:flex;gap:var(--sp-space-stack-gap);align-items:center"><sp-progress shape="circular" size="lg" aria-label="Ring" value="60" show-value></sp-progress><sp-progress shape="circular" size="lg" aria-label="Unknown" indeterminate></sp-progress></div><div data-sp-mode-style="Ares" data-sp-mode-density="Relaxed" dir="ltr"><sp-progress label="Nested Ares, Relaxed, LTR" value="40" show-value></sp-progress></div></section>`,
};
