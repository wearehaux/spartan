import { SpBadge } from './sp-badge.js';

if (!customElements.get('sp-badge')) customElements.define('sp-badge', SpBadge);

export { SpBadge };
export type { BadgeSize, BadgeTone, BadgeVariant } from './sp-badge.js';
