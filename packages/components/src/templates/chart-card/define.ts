import { SpChartCard } from './sp-chart-card.js';

if (!customElements.get('sp-chart-card')) customElements.define('sp-chart-card', SpChartCard);

export { SpChartCard };
export type { ChartCardVariant, ChartSeriesKey, ChartPoint, ChartRange, ChartCardRangeChangeDetail, ChartCardSeriesToggleDetail, ChartCardInspectDetail } from './sp-chart-card.js';
