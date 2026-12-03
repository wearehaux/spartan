import { SpProgress } from './sp-progress.js';

if (!customElements.get('sp-progress')) customElements.define('sp-progress', SpProgress);

export { SpProgress };
export type { ProgressShape, ProgressSize, ProgressTone, ProgressStatus, ProgressFormat, ProgressValueLabel, ProgressValueDetails } from './sp-progress.js';
