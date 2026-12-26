import { SpBreadcrumb, SpBreadcrumbItem } from './sp-breadcrumb.js';

if (!customElements.get('sp-breadcrumb-item')) customElements.define('sp-breadcrumb-item', SpBreadcrumbItem);
if (!customElements.get('sp-breadcrumb')) customElements.define('sp-breadcrumb', SpBreadcrumb);

export { SpBreadcrumb, SpBreadcrumbItem };
export type { BreadcrumbItem, BreadcrumbNavigateDetail, BreadcrumbSeparator, BreadcrumbSize } from './sp-breadcrumb.js';
