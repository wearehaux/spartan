import { SpEmptyState } from './sp-empty-state.js';

if (!customElements.get('sp-empty-state')) customElements.define('sp-empty-state', SpEmptyState);

export { SpEmptyState };
export type { EmptyStateSize, EmptyStateKind, EmptyStateActionDetail } from './sp-empty-state.js';
