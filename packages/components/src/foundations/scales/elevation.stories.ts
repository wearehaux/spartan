import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { ELEVATION_ROLES, elevationSpec, focusSpec } from './scale-model.js';
import { scaleStyles } from './scale.styles.js';

const meta = {
  title: 'Foundations/Elevation',
  parameters: {
    layout: 'fullscreen',
    docs: { description: { component: 'The shadow scale: none, xs, sm, md, lg and overlay, plus the focus ring. Each role has contact and ambient layers whose offset and blur are tokens in 04 Semantic Foundation (`--sp-elevation-<role>-<layer>-offset-y|blur`). Layer colors are the Semantic Color roles `--sp-color-shadow-elevation-contact|ambient`, which respond to Theme and High contrast (they alias the overlay shadow roles in normal contrast and strengthen in high contrast). The Style collection then chooses a role per family (Field, Surface, Overlay) and components consume it through `--sp-field-shadow*`, `--sp-surface-shadow*`, `--sp-popover-shadow*` and `--sp-dropdown-menu-shadow*`. Use the Style, Theme and High contrast toolbar controls.' } },
  },
  render: () => {
    const ring = focusSpec();
    return html`
    <style>${scaleStyles.cssText}</style>
    <main class="sp-scale">
      <h1>Elevation scale</h1>
      <p class="lead">Shadows are tokens, not literals. Role geometry is fixed; color follows Theme and High contrast.</p>
      <h2>Roles</h2>
      <div class="sp-elevation-stage">
        <div class="sp-elevation-grid">
          ${ELEVATION_ROLES.map(role => {
            const s = elevationSpec(role);
            return html`
              <div class="sp-tile" data-elevation=${role} style=${`--_contact-y:var(--sp-elevation-${role}-contact-offset-y);--_contact-blur:var(--sp-elevation-${role}-contact-blur);--_ambient-y:var(--sp-elevation-${role}-ambient-offset-y);--_ambient-blur:var(--sp-elevation-${role}-ambient-blur)`}>
                <strong>${role}</strong>
                <small>contact ${s.contact[0]} / ${s.contact[1]}</small>
                <small>ambient ${s.ambient[0]} / ${s.ambient[1]}</small>
              </div>`;
          })}
          <div class="sp-tile" data-focus style=${`--_ring-width:var(--sp-elevation-focus-width);--_ring-offset:var(--sp-elevation-focus-offset)`}>
            <strong>focus ring</strong>
            <small>width ${ring.width} offset ${ring.offset}</small>
            <small>--sp-color-focus-ring-default</small>
          </div>
        </div>
      </div>
      <h2>Style recipes</h2>
      <p class="lead">What each family resolves under the current Style. Atlas, Selene and Ares rely on borders; Helios adds elevation to fields, surfaces and floating layers.</p>
      <div class="sp-elevation-stage">
        <div class="sp-elevation-grid">
          ${[['field', 'Field (xs in Helios)'], ['surface', 'Surface (sm in Helios)'], ['popover', 'Popover and Select popup (sm in Helios)'], ['dropdown-menu', 'Dropdown menu (follows Popover)']].map(([family, label]) => html`
            <div class="sp-tile" data-family=${family}><strong>${family}</strong><small>${label}</small></div>`)}
        </div>
      </div>
    </main>`;
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

export const Scale: Story = {};
