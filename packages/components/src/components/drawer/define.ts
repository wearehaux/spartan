import { SpDrawer } from './sp-drawer.js';

if (!customElements.get('sp-drawer')) customElements.define('sp-drawer', SpDrawer);

export { SpDrawer };
export type { DrawerSide, DrawerSize, DrawerOpenChangeReason, DrawerOpenChangeDetail, DrawerDismissAttemptDetail } from './sp-drawer.js';
