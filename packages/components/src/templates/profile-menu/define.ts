import { SpProfileMenu } from './sp-profile-menu.js';

export { SpProfileMenu };
export type { ProfileMenuUser, ProfileMenuWorkspace, ProfileMenuTheme, ProfileMenuTrigger, ProfileMenuWorkspaceDetail, ProfileMenuThemeDetail, ProfileMenuSelectDetail } from './sp-profile-menu.js';

if (!customElements.get('sp-profile-menu')) customElements.define('sp-profile-menu', SpProfileMenu);
