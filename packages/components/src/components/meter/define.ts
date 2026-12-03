import { SpMeter } from './sp-meter.js';

if (!customElements.get('sp-meter')) customElements.define('sp-meter', SpMeter);

export { SpMeter };
export type { MeterBand, MeterSize, MeterFormat, MeterBandLabels, MeterValueLabel, MeterValueDetails } from './sp-meter.js';
