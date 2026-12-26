import { SpTooltip } from './sp-tooltip.js';

if (!customElements.get('sp-tooltip')) customElements.define('sp-tooltip', SpTooltip);

export { SpTooltip };
export type { TooltipPlacement, TooltipOpenChangeDetail } from './sp-tooltip.js';
