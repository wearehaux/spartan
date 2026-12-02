import { SpSkeleton } from './sp-skeleton.js';

if (!customElements.get('sp-skeleton')) customElements.define('sp-skeleton', SpSkeleton);

export { SpSkeleton };
export type { SkeletonVariant } from './sp-skeleton.js';
