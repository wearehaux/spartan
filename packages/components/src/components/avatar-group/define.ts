import { SpAvatarGroup } from './sp-avatar-group.js';

// sp-avatar-group imports the avatar definition itself, so `<sp-avatar-group>` works from this entry alone.
if (!customElements.get('sp-avatar-group')) customElements.define('sp-avatar-group', SpAvatarGroup);

export { SpAvatarGroup };
export type { AvatarGroupItem, AvatarGroupOverflowDetail, AvatarGroupShape, AvatarGroupSize, AvatarGroupSpacing, AvatarGroupStackOrder } from './sp-avatar-group.js';
