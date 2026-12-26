import { SpDialog } from './sp-dialog.js';

if (!customElements.get('sp-dialog')) customElements.define('sp-dialog', SpDialog);

export { SpDialog };
export type { DialogSize, DialogNarrow, DialogOpenReason, DialogOpenChangeDetail, DialogOpenCompleteDetail, DialogDismissAttemptDetail } from './sp-dialog.js';
