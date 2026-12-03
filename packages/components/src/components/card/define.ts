import { SpCard } from './sp-card.js';

if (!customElements.get('sp-card')) customElements.define('sp-card', SpCard);

export { SpCard };
export type { CardHeadingLevel, CardOrientation, CardSize, CardVariant } from './sp-card.js';
