import { SpHoverCard } from './sp-hover-card.js';

if (!customElements.get('sp-hover-card')) customElements.define('sp-hover-card', SpHoverCard);

export { SpHoverCard };
export type { HoverCardPlacement, HoverCardOpenChangeDetail, HoverCardOpenCompleteDetail } from './sp-hover-card.js';
