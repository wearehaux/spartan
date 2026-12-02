import { SpKbd } from './sp-kbd.js';

if (!customElements.get('sp-kbd')) customElements.define('sp-kbd', SpKbd);

export { SpKbd };
export type { KbdPlatform, KbdSize } from './sp-kbd.js';
