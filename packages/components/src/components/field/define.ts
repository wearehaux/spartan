import { SpField } from './sp-field.js';
if (!customElements.get('sp-field')) customElements.define('sp-field', SpField);
export { SpField };
export type { FieldOrientation, FieldCounterLevel } from './sp-field.js';
