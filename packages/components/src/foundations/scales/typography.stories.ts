import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { TYPE_ROLES, typeSpec } from './scale-model.js';
import { scaleStyles } from './scale.styles.js';

type Args = { sample: string };

const meta = {
  title: 'Foundations/Typography',
  parameters: {
    layout: 'fullscreen',
    docs: { description: { component: 'The semantic type scale from 04 Semantic Foundation: display, title, heading, subheading, body (large, base, small), label (base, small), caption and code. Each role has size, line-height, weight, letter-spacing and family tokens named `--sp-type-<role>-<property>` that alias the existing font roles, so every metric traces to a primitive. Specimens render at their real size from the live variables. Control type (Button, Field, Menu) keeps its own Density-aware sizes, shown at the end, and is not driven by this scale.' } },
  },
  args: { sample: 'The quick brown fox jumps over the lazy dog' },
  argTypes: { sample: { control: 'text', name: 'Sample text' } },
  render: ({ sample }) => html`
    <style>${scaleStyles.cssText}</style>
    <main class="sp-scale">
      <h1>Type scale</h1>
      <p class="lead">Roles are semantic. Pick the role by purpose, not by size. Metrics on the left come from the token source; the specimen reads the live variables.</p>
      ${TYPE_ROLES.map(role => {
        const s = typeSpec(role);
        const v = s.cssVars;
        return html`
          <section class="sp-type-row" data-role=${role} aria-label=${role}>
            <div class="sp-type-meta">
              <strong>${role}</strong>
              <code>${s.size}px / ${s.lineHeight} / ${s.weight} / ${s.letterSpacing}</code>
              <code>--sp-type-${role}-*</code>
            </div>
            <p class="sp-type-sample" style=${`--_size:var(${v.size});--_line:var(${v['line-height']});--_weight:var(${v.weight});--_tracking:var(${v['letter-spacing']});--_family:var(${v.family})`}>${sample}</p>
          </section>`;
      })}
      <h2>Control type follows Density</h2>
      <p class="lead">Button, Field and Menu text comes from the Density collection, not from the scale. Switch Density in the toolbar to see Relaxed 14/15/16 become Compact 13/14/15.</p>
      <div class="sp-density-row">
        ${(['small', 'base', 'large'] as const).map(size => html`<span style=${`font-size:var(--sp-density-control-font-size-${size});line-height:var(--sp-density-control-line-height-${size})`}>Control ${size}</span>`)}
      </div>
    </main>`,
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

export const Scale: Story = {};
export const LongText: Story = {
  args: { sample: 'Spartan type roles wrap long content naturally. Line height keeps paragraphs readable and never clips descenders, even when a translation runs several times longer than the English source.' },
};
