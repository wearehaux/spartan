import { SpEmpty, SpEmptyMedia } from './sp-empty.js';

if (!customElements.get('sp-empty')) customElements.define('sp-empty', SpEmpty);
if (!customElements.get('sp-empty-media')) customElements.define('sp-empty-media', SpEmptyMedia);

export { SpEmpty, SpEmptyMedia };
export type { EmptyHeadingLevel, EmptyMediaVariant } from './sp-empty.js';
