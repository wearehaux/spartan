import { SpAlert } from './sp-alert.js';

if (!customElements.get('sp-alert')) customElements.define('sp-alert', SpAlert);

export { SpAlert };
export type { AlertRole, AlertTone, AlertVariant } from './sp-alert.js';
