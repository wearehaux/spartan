import { SpToaster } from './sp-toaster.js';

if (!customElements.get('sp-toaster')) customElements.define('sp-toaster', SpToaster);

export { SpToaster };
export { toast, createToaster, TOAST_ACTION_MIN_DURATION, TOAST_DEFAULT_DURATION } from './toast.js';
export type { ToastAction, ToastActionDetails, ToastContent, ToastDismissDetails, ToastDismissReason, ToastItem, ToastOptions, ToastTone, Toaster, ToasterOptions } from './toast.js';
export type { ToastDismissDetail, ToasterPlacement } from './sp-toaster.js';
