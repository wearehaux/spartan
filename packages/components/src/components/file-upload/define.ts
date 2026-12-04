import '../progress/define.js';
import { SpFileUpload } from './sp-file-upload.js';

if (!customElements.get('sp-file-upload')) customElements.define('sp-file-upload', SpFileUpload);

export { SpFileUpload };
export { formatFileSize } from './sp-file-upload.js';
export type { FileUploadVariant, FileUploadStatus, FileUploadReason, FileUploadRejectionReason, FileUploadEntry, FileUploadRejection, FileUploadAddDetail, FileUploadRemoveDetail, FileUploadRejectDetail, FileUploadRetryDetail, FileUploadValidate } from './sp-file-upload.js';
