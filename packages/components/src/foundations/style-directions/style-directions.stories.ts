import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect } from 'storybook/test';
import '../../components/avatar/define.js';
import '../../components/badge/define.js';
import '../../components/button/define.js';
import '../../components/checkbox/define.js';
import '../../components/input/define.js';
import '../../components/segmented-control/define.js';
import '../../components/switch/define.js';
import '../../components/tabs/define.js';

/**
 * Proof of concept for three switchable design directions, in the way designme.dev switches
 * Blueprint, Soft and Clean. Spartan already separates character (Style) from light and dark
 * (color scheme), so a direction is a Style family plus a scheme, set on any ancestor with
 * `data-sp-mode-style` and `data-sp-mode-color-scheme`. Nothing here is a new token.
 */
const DIRECTIONS = [
  { name: 'Blueprint', style: 'Ares', note: 'Square corners and hairline edges' },
  { name: 'Soft', style: 'Selene', note: 'Rounded, 12px corners' },
  { name: 'Clean', style: 'Helios', note: 'Fully round controls with lifted fields' },
] as const;
const SCHEMES = ['Light', 'Dark'] as const;

const cell = (d: (typeof DIRECTIONS)[number], scheme: (typeof SCHEMES)[number]) => html`
  <section
    class="cell"
    data-direction=${d.name}
    data-scheme=${scheme}
    data-sp-mode-style=${d.style}
    data-sp-mode-color-scheme=${scheme}
  >
    <header class="cell-head">
      <strong>${d.name}</strong>
      <small>${d.style} · ${scheme}</small>
    </header>
    <article class="card">
      <div class="row">
        <sp-avatar name="Ada Lovelace" size="md"></sp-avatar>
        <div class="grow">
          <h3>Weekly report</h3>
          <p>Share a summary with your team every Monday.</p>
        </div>
        <sp-badge tone="success" dot>Ready</sp-badge>
      </div>
      <sp-input label="Recipients" placeholder="team@example.com"></sp-input>
      <sp-segmented-control
        label="Frequency"
        value="weekly"
        .items=${[{ value: 'daily', label: 'Daily' }, { value: 'weekly', label: 'Weekly' }, { value: 'monthly', label: 'Monthly' }]}
      ></sp-segmented-control>
      <sp-tabs
        label="Sections"
        value="a"
        .items=${[{ value: 'a', label: 'Overview', content: 'Overview panel' }, { value: 'b', label: 'History', content: 'History panel' }]}
      ></sp-tabs>
      <sp-checkbox label="Include charts" checked></sp-checkbox>
      <sp-switch label="Send a copy to me" checked></sp-switch>
      <div class="row end">
        <sp-button variant="ghost">Cancel</sp-button>
        <sp-button>Send report</sp-button>
      </div>
    </article>
  </section>`;

const styles = html`<style>
  .poc { display: grid; gap: var(--sp-space-surface-padding); padding: var(--sp-space-surface-padding); box-sizing: border-box; font-family: var(--sp-font-family-body), sans-serif; color: var(--sp-color-foreground-default); }
  .poc > h1 { margin: 0; font-size: var(--sp-type-title-size); line-height: var(--sp-type-title-line-height); }
  .poc > p { margin: 0; max-inline-size: 64ch; }
  .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0; border: var(--sp-border-width-default) solid var(--sp-color-border-default); }
  .cell { display: grid; gap: var(--sp-space-control-gap); padding: var(--sp-space-surface-padding); background: var(--sp-color-surface-muted); color: var(--sp-color-foreground-default); min-inline-size: 0; }
  .cell-head { display: flex; justify-content: space-between; align-items: baseline; gap: var(--sp-space-control-gap); }
  .card { display: grid; gap: var(--sp-space-control-gap); padding: var(--sp-space-surface-padding); background: var(--sp-color-surface-default); border: var(--sp-border-width-default) solid var(--sp-color-border-default); border-radius: var(--sp-surface-radius); box-shadow: var(--sp-surface-shadow, none); min-inline-size: 0; }
  .card h3 { margin: 0; font-size: var(--sp-type-heading-size); line-height: var(--sp-type-heading-line-height); }
  .card p { margin: 0; color: var(--sp-color-foreground-muted); font-size: var(--sp-type-body-small-size); }
  .row { display: flex; align-items: center; gap: var(--sp-space-control-gap); min-inline-size: 0; }
  .row.end { justify-content: flex-end; }
  .grow { flex: 1; min-inline-size: 0; }
  @media (max-width: 64em) { .grid { grid-template-columns: minmax(0, 1fr); } }
</style>`;

const meta = {
  title: 'Foundations/Style directions',
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Proof of concept: three switchable directions on the existing Style and color-scheme settings, inspired by how designme.dev offers Blueprint, Soft and Clean. Blueprint maps to Ares, Soft to Selene and Clean to Helios. The same card is rendered in every direction in Light and Dark, scoped with `data-sp-mode-style` and `data-sp-mode-color-scheme` on an ancestor, so directions can be mixed on one page. This reuses the current Style recipes and adds no tokens. What the three directions need beyond the current recipes is listed under "Gaps" on the page.',
      },
    },
  },
  render: () => html`
    ${styles}
    <main class="poc">
      <h1>Style directions</h1>
      <p>One card, three directions, two schemes. Each cell only sets a Style and a color scheme on its own container.</p>
      <div class="grid">${SCHEMES.flatMap(scheme => DIRECTIONS.map(d => cell(d, scheme)))}</div>
      <h2>Gaps against the reference</h2>
      <ul>
        <li><strong>Blueprint:</strong> hatched disabled controls, a lime accent, and sheet-like grid lines are not in Ares yet. Ares already gives square corners and underline fields.</li>
        <li><strong>Soft:</strong> a plush single-surface treatment and a fixed blue accent. Selene gives 12px corners but no extra surface recipe.</li>
        <li><strong>Clean:</strong> an ink primary button and an accent that turns white in Dark. Helios gives round controls and lifted fields, but the Primary button still follows the Brand hue.</li>
        <li><strong>All three:</strong> a per-direction accent is not a Style token today, because Brand hue and Style are separate settings by contract.</li>
      </ul>
    </main>`,
} satisfies Meta;

export default meta;
type Story = StoryObj;

export const Directions: Story = {
  play: async ({ canvasElement }) => {
    const radius = (direction: string) => {
      const el = canvasElement.querySelector<HTMLElement>(`[data-direction="${direction}"][data-scheme="Light"]`)!;
      return getComputedStyle(el).getPropertyValue('--sp-style-button-radius').trim();
    };
    const resolved = (direction: string, scheme: string) => {
      const el = canvasElement.querySelector<HTMLElement>(`[data-direction="${direction}"][data-scheme="${scheme}"] .card`)!;
      return getComputedStyle(el);
    };
    const cornerOf = (direction: string) => parseFloat(getComputedStyle(canvasElement.querySelector<HTMLElement>(`[data-direction="${direction}"][data-scheme="Light"] sp-button`)!.shadowRoot!.querySelector('button')!).borderTopLeftRadius);
    // Each direction resolves its own corner geometry from its Style family.
    await expect(cornerOf('Blueprint')).toBe(0);
    await expect(cornerOf('Soft')).toBe(12);
    await expect(cornerOf('Clean')).toBeGreaterThan(100);
    await expect(radius('Blueprint')).not.toBe(radius('Soft'));
    // Dark changes the card surface and text for every direction.
    for (const d of DIRECTIONS) {
      await expect(resolved(d.name, 'Dark').backgroundColor).not.toBe(resolved(d.name, 'Light').backgroundColor);
    }
  },
};
