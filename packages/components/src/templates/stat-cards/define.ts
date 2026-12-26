import { SpStatCards } from './sp-stat-cards.js';

if (!customElements.get('sp-stat-cards')) customElements.define('sp-stat-cards', SpStatCards);

export { SpStatCards };
export type { StatCardsVariant, StatDirection, StatMetric, StatPeriod, StatCardsPeriodChangeDetail } from './sp-stat-cards.js';
