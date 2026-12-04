import { SpPagination } from './sp-pagination.js';

if (!customElements.get('sp-pagination')) customElements.define('sp-pagination', SpPagination);

export { SpPagination };
export type { PaginationSize, PaginationVariant, PaginationReason, PaginationChangeDetail } from './sp-pagination.js';
