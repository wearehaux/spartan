import { SpSeparator } from './sp-separator.js';

if (!customElements.get('sp-separator')) customElements.define('sp-separator', SpSeparator);

export { SpSeparator };
export type { SeparatorOrientation } from './sp-separator.js';
