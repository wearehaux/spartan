import { SpUsageLimit } from './sp-usage-limit.js';

if (!customElements.get('sp-usage-limit')) customElements.define('sp-usage-limit', SpUsageLimit);

export { SpUsageLimit };
export type { UsageLimitStatus, UsageLimitChangeDetail, UsageLimitSaveDetail } from './sp-usage-limit.js';
