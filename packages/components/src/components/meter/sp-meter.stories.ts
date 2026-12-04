import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, waitFor } from 'storybook/test';
import './define.js';
import type { MeterSize, SpMeter } from './sp-meter.js';

type Args = { label: string; description: string; value: number; min: number; max: number; low: number; high: number; optimum: number; size: MeterSize; showValue: boolean };
const labels = { optimal: 'Healthy', suboptimal: 'Almost full', critical: 'Full' };
const meta: Meta<Args> = {
  title: 'Components/Meter', component: 'sp-meter',
  args: { label: 'Storage used', description: '6.4 GB of 10 GB', value: 64, min: 0, max: 100, low: 60, high: 85, optimum: 0, size: 'md', showValue: true },
  argTypes: { size: { options: ['sm', 'md', 'lg'], control: 'inline-radio' } },
  render: a => html`<div style="inline-size:24rem;max-inline-size:100%"><sp-meter label=${a.label} description=${a.description} value=${a.value} min=${a.min} max=${a.max} low=${a.low} high=${a.high} optimum=${a.optimum} size=${a.size} ?show-value=${a.showValue} .bandLabels=${labels}></sp-meter></div>`,
  parameters: { layout: 'padded', docs: { description: { component: 'A measurement inside a known range (storage used, seats, a quota), built on the ui-sdk meter and rendered entirely in one shadow root. It never animates and has no indeterminate state; use Progress for a task. `low`, `high` and `optimum` pick the band like the native meter element: optimal (success), suboptimal (warning) or critical (danger, also striped so it does not depend on color). `bandLabels` makes the band text, visible and in aria-valuetext. An accessible name is required: set `label`, fill the label slot, or set `aria-label`. Slots: label, description. Parts: root, header, label, value, band, track, indicator, description.' } } },
};
export default meta;
type Story = StoryObj<Args>;
const stack = 'display:grid;gap:var(--sp-form-group-gap);max-inline-size:28rem;min-inline-size:0';

const ready = async (host: SpMeter) => {
  await customElements.whenDefined('ui-meter'); await host.updateComplete;
  const root = host.shadowRoot!.querySelector<HTMLElement>('ui-meter')!;
  await waitFor(() => expect(root.getAttribute('role')).toBe('meter'));
  return root;
};
const part = (host: SpMeter, selector: string) => host.shadowRoot!.querySelector<HTMLElement>(selector)!;
const fill = (host: SpMeter) => getComputedStyle(part(host, 'ui-meter-indicator')).backgroundColor;
const mediaRules = (host: SpMeter, query: string) => (host.shadowRoot!.adoptedStyleSheets ?? []).flatMap(sheet => [...sheet.cssRules]).filter((rule): rule is CSSMediaRule => rule instanceof CSSMediaRule && rule.conditionText.includes(query));

export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpMeter>('sp-meter')!; const root = await ready(host);
    await expect(root).toHaveAccessibleName('Storage used');
    await expect(root).toHaveAccessibleDescription('6.4 GB of 10 GB');
    await expect(root.getAttribute('aria-valuemin')).toBe('0'); await expect(root.getAttribute('aria-valuemax')).toBe('100');
    await expect(root.getAttribute('aria-valuenow')).toBe('64');
    // 64 is above `low` and below `high`, one region from the optimum at 0: suboptimal, and said in words.
    await expect(host.getAttribute('band')).toBe('suboptimal');
    await waitFor(() => expect(root.getAttribute('aria-valuetext')).toBe('64%, Almost full'));
    await expect(part(host, '.band').textContent).toBe('Almost full');
    await expect(part(host, 'ui-meter-value').textContent).toBe('64%');
    host.value = 92; await host.updateComplete;
    await waitFor(() => expect(root.getAttribute('aria-valuenow')).toBe('92'));
    await expect(host.getAttribute('band')).toBe('critical');
    await waitFor(() => expect(root.getAttribute('aria-valuetext')).toBe('92%, Full'));
    await waitFor(() => expect(part(host, 'ui-meter-indicator').style.width).toBe('92%'));
    host.value = 20; await host.updateComplete;
    await expect(host.getAttribute('band')).toBe('optimal');
    await waitFor(() => expect(root.getAttribute('aria-valuetext')).toBe('20%, Healthy'));
  },
};
export const Bands: Story = {
  render: () => html`<div style=${stack}>
    <sp-meter label="Less is better: 30 used" value="30" low="60" high="85" optimum="0" show-value .bandLabels=${labels}></sp-meter>
    <sp-meter label="Less is better: 72 used" value="72" low="60" high="85" optimum="0" show-value .bandLabels=${labels}></sp-meter>
    <sp-meter label="Less is better: 95 used" value="95" low="60" high="85" optimum="0" show-value .bandLabels=${labels}></sp-meter>
    <sp-meter label="More is better: 20 percent charged" value="20" low="30" high="70" optimum="100" show-value .bandLabels=${{ optimal: 'Good', suboptimal: 'Fair', critical: 'Low' }}></sp-meter>
    <sp-meter label="Middle is best: 50 of 100" value="50" low="30" high="70" show-value .bandLabels=${{ optimal: 'In range', suboptimal: 'Out of range' }}></sp-meter>
    <sp-meter label="No thresholds: always optimal" value="90" show-value></sp-meter>
  </div>`,
  play: async ({ canvasElement }) => {
    const hosts = [...canvasElement.querySelectorAll<SpMeter>('sp-meter')]; for (const host of hosts) await ready(host);
    await expect(hosts.map(host => host.getAttribute('band'))).toEqual(['optimal', 'suboptimal', 'critical', 'critical', 'optimal', 'optimal']);
    // Three bands are three distinct fills, and only the critical band is striped.
    const [good, warn, bad] = hosts.slice(0, 3).map(fill); await expect(new Set([good, warn, bad]).size).toBe(3);
    await expect(getComputedStyle(part(hosts[2], 'ui-meter-indicator')).backgroundImage).toContain('linear-gradient');
    await expect(getComputedStyle(part(hosts[0], 'ui-meter-indicator')).backgroundImage).toBe('none');
    await expect(getComputedStyle(part(hosts[1], 'ui-meter-indicator')).boxShadow).not.toBe('none');
    // The state is also text, visible and in the screen reader value.
    await expect(part(hosts[2], '.band').textContent).toBe('Full');
    await waitFor(() => expect(hosts[2].shadowRoot!.querySelector('ui-meter')!.getAttribute('aria-valuetext')).toBe('95%, Full'));
    // Without band labels there is no band text, and the value text stays the formatted value.
    await expect(hosts[5].shadowRoot!.querySelector('.band')).toBeNull();
    await expect(hosts[5].shadowRoot!.querySelector('ui-meter')!.getAttribute('aria-valuetext')).toBe('90%');
  },
};
export const Sizes: Story = {
  render: () => html`<div style=${stack}>${(['sm', 'md', 'lg'] as const).map(size => html`<sp-meter size=${size} label=${'Size ' + size} value="55" show-value></sp-meter>`)}</div>`,
  play: async ({ canvasElement }) => {
    const hosts = [...canvasElement.querySelectorAll<SpMeter>('sp-meter')]; for (const host of hosts) await ready(host);
    const [sm, md, lg] = hosts.map(host => part(host, 'ui-meter-track').getBoundingClientRect().height);
    await expect(sm).toBeLessThan(md); await expect(md).toBeLessThan(lg);
  },
};
export const WithLabelAndValue: Story = {
  name: 'With label and value',
  render: () => html`<div style=${stack}>
    <sp-meter id="gb" label="Storage" value="120" max="250" show-value description="Plan limit 250 GB"></sp-meter>
    <sp-meter id="seats" label="Seats" value="18" max="25" show-value></sp-meter>
    <sp-meter id="range" label="Credit score" value="720" min="300" max="850" show-value></sp-meter>
    <sp-meter id="api" label="API requests" value="750" max="1000" show-value><span slot="description">750 of 1,000 requests this month</span></sp-meter>
    <sp-meter id="de" label="Auslastung" value="40" locale="de-DE" show-value></sp-meter>
    <sp-meter label="Rich label" value="20"><span slot="label">Rich <strong>label</strong> slot</span></sp-meter>
  </div>`,
  play: async ({ canvasElement }) => {
    const get = (id: string) => canvasElement.querySelector<SpMeter>('#' + id)!;
    get('gb').format = { style: 'unit', unit: 'gigabyte' };
    get('seats').format = (seats: number) => `${seats} of 25 seats`;
    get('range').format = { style: 'decimal' };
    get('api').getValueLabel = (value, details) => `${value} of ${details.max} requests, ${details.formatted}`;
    const hosts = [...canvasElement.querySelectorAll<SpMeter>('sp-meter')]; const roots: HTMLElement[] = []; for (const host of hosts) roots.push(await ready(host));
    await waitFor(() => expect(roots[0].getAttribute('aria-valuetext')).toMatch(/^120\s?GB$/));
    await expect(roots[0]).toHaveAccessibleDescription('Plan limit 250 GB');
    await waitFor(() => expect(roots[1].getAttribute('aria-valuetext')).toBe('18 of 25 seats'));
    // A value inside a custom range sits proportionally: 720 of 300..850 is about 76%.
    await waitFor(() => expect(roots[2].getAttribute('aria-valuetext')).toBe('720'));
    // The fill spans the track and slides with translate, so measure the part inside the track.
    await waitFor(() => { const t = part(hosts[2], 'ui-meter-track').getBoundingClientRect(); expect(Math.abs((part(hosts[2], 'ui-meter-indicator').getBoundingClientRect().right - t.left) / t.width - (720 - 300) / 550)).toBeLessThan(0.01); });
    await waitFor(() => expect(roots[3].getAttribute('aria-valuetext')).toBe('750 of 1000 requests, 75%'));
    await expect(roots[3]).toHaveAccessibleDescription('750 of 1,000 requests this month');
    await expect(roots[4].getAttribute('aria-valuetext')).toMatch(/^40\s?%$/);
    await expect(roots[5]).toHaveAccessibleName('Rich label slot');
    // The visible value is hidden from assistive technology so it is not read twice.
    await expect(part(hosts[0], 'ui-meter-value').getAttribute('aria-hidden')).toBe('true');
  },
};
export const Styles: Story = {
  render: () => html`<div style=${stack}>${['Atlas', 'Selene', 'Helios', 'Ares'].map(style => html`<section data-sp-mode-style=${style}><sp-meter label=${style} value="72" low="60" high="85" optimum="0" show-value size="lg" .bandLabels=${labels}></sp-meter></section>`)}</div>`,
  play: async ({ canvasElement }) => {
    const hosts = [...canvasElement.querySelectorAll<SpMeter>('sp-meter')]; for (const host of hosts) await ready(host);
    const radii = hosts.map(host => parseFloat(getComputedStyle(part(host, 'ui-meter-track')).borderTopLeftRadius));
    for (const radius of radii.slice(0, 3)) await expect(radius).toBeGreaterThan(0);
    await expect(radii[3]).toBe(0);
  },
};
export const Density: Story = {
  render: () => html`<div style=${stack}>${['Relaxed', 'Compact'].map(density => html`<section data-sp-mode-density=${density}><sp-meter label=${density} value="40" show-value description="Label and value text follow Density"></sp-meter></section>`)}</div>`,
  play: async ({ canvasElement }) => {
    const hosts = [...canvasElement.querySelectorAll<SpMeter>('sp-meter')]; for (const host of hosts) await ready(host);
    const [relaxed, compact] = hosts.map(host => part(host, '.description').getBoundingClientRect().height);
    await expect(compact).toBeLessThanOrEqual(relaxed);
  },
};
export const Composition: Story = {
  render: () => html`<section id="quota" style="display:grid;gap:var(--sp-space-stack-gap);max-inline-size:28rem;min-inline-size:0;padding:var(--sp-space-surface-padding);background:var(--sp-color-surface-default);border:var(--sp-border-width-default) solid var(--sp-color-border-default);border-radius:var(--sp-surface-radius)">
    <sp-meter label="Storage" value="9.2" max="10" low="6" high="8.5" optimum="0" show-value description="You have used 9.2 GB of 10 GB. Uploads stop at 10 GB." .bandLabels=${labels} .format=${{ style: 'unit', unit: 'gigabyte' }}></sp-meter>
    <sp-meter label="Seats" value="8" max="10" low="7" high="9" optimum="0" show-value description="8 of 10 seats in use" .bandLabels=${{ optimal: 'Available', suboptimal: 'Nearly full', critical: 'Full' }} .format=${(n: number) => `${n} of 10`}></sp-meter>
    <sp-meter label="Battery" value="15" low="20" high="80" optimum="100" show-value .bandLabels=${{ optimal: 'Good', suboptimal: 'Fair', critical: 'Low' }}></sp-meter>
  </section>`,
  play: async ({ canvasElement }) => {
    const hosts = [...canvasElement.querySelectorAll<SpMeter>('sp-meter')]; const roots: HTMLElement[] = []; for (const host of hosts) roots.push(await ready(host));
    await expect(hosts.map(host => host.getAttribute('band'))).toEqual(['critical', 'suboptimal', 'critical']);
    await waitFor(() => expect(roots[0].getAttribute('aria-valuetext')).toMatch(/^9\.2\s?GB, Full$/));
    await waitFor(() => expect(roots[1].getAttribute('aria-valuetext')).toBe('8 of 10, Nearly full'));
    await expect(roots[0]).toHaveAccessibleName('Storage');
  },
};
export const ReducedMotion: Story = {
  name: 'Reduced motion',
  parameters: { docs: { description: { story: 'A meter has no ambient animation. The only motion is the fill easing when the value changes, and it stops under prefers-reduced-motion: reduce.' } } },
  render: () => html`<div style=${stack}><sp-meter label="Storage" value="40" show-value></sp-meter></div>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpMeter>('sp-meter')!; await ready(host);
    const rules = mediaRules(host, 'prefers-reduced-motion').flatMap(media => [...media.cssRules] as CSSStyleRule[]);
    await expect(rules.some(rule => rule.selectorText.includes('ui-meter-indicator') && rule.style.transitionProperty === 'none')).toBe(true);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) await expect(getComputedStyle(part(host, 'ui-meter-indicator')).transitionProperty).toBe('none');
  },
};
export const RTL: Story = {
  name: 'Right to left',
  render: () => html`<div dir="rtl" style=${stack}><sp-meter label="التخزين" value="30" show-value></sp-meter></div>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector<SpMeter>('sp-meter')!; await ready(host);
    // In right-to-left the fill slides in from the right edge; the part inside the track starts there.
    const track = part(host, 'ui-meter-track').getBoundingClientRect();
    await waitFor(() => expect(Math.abs((track.right - part(host, 'ui-meter-indicator').getBoundingClientRect().left) / track.width - 0.3)).toBeLessThan(0.01));
    await expect(Math.abs(Math.min(part(host, 'ui-meter-indicator').getBoundingClientRect().right, track.right) - track.right)).toBeLessThan(1);
  },
};
export const NarrowViewport: Story = {
  name: 'Narrow viewport (320px)',
  render: () => html`<div id="narrow" style="inline-size:320px;max-inline-size:100%;min-inline-size:0;overflow:hidden"><sp-meter label="A very long label for a storage quota that has to wrap instead of overflowing its box" description="Helper text that is also long enough to wrap at this width" value="88" low="60" high="85" optimum="0" show-value .bandLabels=${{ optimal: 'Healthy', suboptimal: 'Almost full', critical: 'Over the limit' }}></sp-meter></div>`,
  play: async ({ canvasElement }) => {
    const box = canvasElement.querySelector<HTMLElement>('#narrow')!; const host = box.querySelector<SpMeter>('sp-meter')!; await ready(host);
    await expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth);
    await expect(host.getBoundingClientRect().width).toBeLessThanOrEqual(box.clientWidth);
  },
};
export const ThemeContract: Story = {
  name: 'Theme contract',
  render: () => html`<section data-sp-mode-style="Helios" data-sp-mode-primary="Purple" data-sp-mode-color-scheme="Dark" data-sp-mode-contrast="High" data-sp-mode-density="Compact" dir="rtl" style="display:grid;gap:var(--sp-space-stack-gap);padding:var(--sp-space-surface-padding);background:var(--sp-color-surface-default);color:var(--sp-color-foreground-default);max-inline-size:100%;box-sizing:border-box"><p dir="ltr" style="margin:0">Helios, Compact, Dark, High contrast, RTL</p><sp-meter label="Optimal" value="30" low="60" high="85" optimum="0" show-value .bandLabels=${labels}></sp-meter><sp-meter label="Suboptimal" value="72" low="60" high="85" optimum="0" show-value .bandLabels=${labels}></sp-meter><sp-meter label="Critical" value="95" low="60" high="85" optimum="0" show-value .bandLabels=${labels}></sp-meter><div data-sp-mode-style="Ares" data-sp-mode-density="Relaxed" dir="ltr"><sp-meter label="Nested Ares, Relaxed, LTR" value="72" low="60" high="85" optimum="0" show-value .bandLabels=${labels}></sp-meter></div></section>`,
};
