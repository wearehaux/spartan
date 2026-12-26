import { SpToggle } from './sp-toggle.js';

if (!customElements.get('sp-toggle')) customElements.define('sp-toggle', SpToggle);

export { SpToggle };
export type { ToggleSize, ToggleVariant } from './sp-toggle.js';
