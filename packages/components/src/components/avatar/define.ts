import { SpAvatar } from './sp-avatar.js';
if (!customElements.get('sp-avatar')) customElements.define('sp-avatar', SpAvatar);
export { SpAvatar };
export type { AvatarSize, AvatarShape, AvatarStatus, AvatarImageState } from './sp-avatar.js';
export { initialsFromName } from './sp-avatar.js';
