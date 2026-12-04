import { SpTabs, SpTab } from './sp-tabs.js';

if (!customElements.get('sp-tab')) customElements.define('sp-tab', SpTab);
if (!customElements.get('sp-tabs')) customElements.define('sp-tabs', SpTabs);

export { SpTabs, SpTab };
export type { TabItem, TabsOrientation, TabsVariant, TabsActivation, TabsSize, TabsChangeDetail } from './sp-tabs.js';
