import { LitElement, html, nothing, svg, type PropertyValues, type TemplateResult } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { inBrowser } from '../shared/ui-sdk.js';
import { fileUploadStyles } from './sp-file-upload.styles.js';

if (inBrowser) void import('@ui-sdk/web/file-input');

export type FileUploadVariant = 'dropzone' | 'compact';
/** Where a file stands. `rejected` files failed the checks and never join the value. */
export type FileUploadStatus = 'idle' | 'uploading' | 'success' | 'error' | 'rejected';
/** Why files joined or left: ui-sdk's change reasons. */
export type FileUploadReason = 'picker' | 'drop' | 'paste' | 'remove-press' | 'reset' | 'imperative';
/** Built-in reasons, or a reason string your `validate` returned. */
export type FileUploadRejectionReason = 'file-type' | 'file-too-large' | 'file-too-small' | 'too-many-files' | (string & {});

/** One row of the list, as `entries` reports it. */
export interface FileUploadEntry {
  readonly file: File;
  readonly status: FileUploadStatus;
  /** 0 to 100 while uploading, or null when the amount is unknown. */
  readonly progress: number | null;
  /** The error or rejection text shown under the name. */
  readonly message: string;
  readonly reasons: readonly FileUploadRejectionReason[];
}
export interface FileUploadRejection { file: File; reasons: FileUploadRejectionReason[]; message: string }
export interface FileUploadAddDetail { files: File[]; reason: FileUploadReason }
export interface FileUploadRemoveDetail { files: File[]; reason: FileUploadReason }
export interface FileUploadRejectDetail { rejections: FileUploadRejection[]; reason: FileUploadReason }
export interface FileUploadRetryDetail { file: File }
export type FileUploadValidate = (file: File, batch: { accepted: readonly File[] }) => string | null | undefined | void;

type UiChange = { value: File[]; reason: FileUploadReason; added: File[]; removed: File[]; rejected: { file: File; reasons: string[] }[] };
type UiFileInput = HTMLElement & {
  value: readonly File[];
  validate?: FileUploadValidate;
  announcement?: (change: unknown) => string | null;
  api?: { open(): boolean; removeFile(file: File, options?: { reason?: FileUploadReason; event?: Event }): boolean; addFiles(files: readonly File[] | FileList, options?: { reason?: FileUploadReason }): boolean };
};

interface Row {
  id: number;
  file: File;
  status: FileUploadStatus;
  progress: number | null;
  message: string;
  reasons: FileUploadRejectionReason[];
  /** Enter animation order inside its batch, or -1 for a row that appears without motion. */
  order: number;
  /** The status icon plays the swap once. */
  swap: boolean;
  leaving: boolean;
}

const USER: readonly string[] = ['picker', 'drop', 'paste'];
/** Rows after the fifth in one batch share its delay, so a long batch still settles within 400 ms. */
const STAGGER_CAP = 4;
const REQUIRED_MESSAGE = 'Add a file.';

const icon = (paths: TemplateResult) => html`<svg class="glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`;
const ICONS = {
  upload: svg`<path d="M12 15V4"/><path d="m7 9 5-5 5 5"/><path d="M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3"/>`,
  file: svg`<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>`,
  document: svg`<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6"/><path d="M9 17h6"/>`,
  image: svg`<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-4.5-4.5L6 21"/>`,
  media: svg`<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/>`,
  archive: svg`<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M10 6h1"/><path d="M10 9h1"/><path d="M10 12h1"/><path d="M10 15h1v2h-1z"/>`,
  x: svg`<path d="M7 7l10 10"/><path d="M17 7 7 17"/>`,
  retry: svg`<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 4v4.5h4.5"/>`,
  success: svg`<circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/>`,
  error: svg`<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5"/><path d="M12 16.25v.25"/>`,
};

/** The built-in type icon for a file. */
const categoryOf = (file: File): keyof typeof ICONS => {
  const type = (file.type || '').toLowerCase(), name = file.name.toLowerCase();
  if (type.startsWith('image/')) return 'image';
  if (type.startsWith('video/') || type.startsWith('audio/')) return 'media';
  if (/zip|compressed|tar|rar|7z/.test(type) || /\.(zip|rar|7z|tar|gz|tgz)$/.test(name)) return 'archive';
  if (type.startsWith('text/') || /pdf|word|document|sheet|excel|csv|presentation|json/.test(type) || /\.(pdf|docx?|xlsx?|csv|pptx?|txt|md|json)$/.test(name)) return 'document';
  return 'file';
};

/** Whether a file matches one `accept` token, the same way an `accept` list reads it. */
const matchesAccept = (file: File, accept: string) => accept.split(',').map(t => t.trim().toLowerCase()).filter(Boolean).some(token => {
  if (token.startsWith('.')) return file.name.toLowerCase().endsWith(token);
  if (token.endsWith('/*')) return (file.type || '').toLowerCase().startsWith(token.slice(0, -1));
  return (file.type || '').toLowerCase() === token;
});

/** A byte count in the reader's locale, in SI units like the operating system's file browser. */
export const formatFileSize = (bytes: number, locale?: string) => {
  const units = ['byte', 'kilobyte', 'megabyte', 'gigabyte'] as const;
  let value = Math.max(0, Number(bytes) || 0), unit = 0;
  while (value >= 1000 && unit < units.length - 1) { value /= 1000; unit++; }
  return new Intl.NumberFormat(locale || undefined, { style: 'unit', unit: units[unit], unitDisplay: unit ? 'short' : 'long', maximumFractionDigits: unit ? 1 : 0 }).format(value);
};

/** `image/*,.pdf` as words: "images or PDF". */
const describeAccept = (accept: string) => {
  const words = accept.split(',').map(t => t.trim()).filter(Boolean).map(token => {
    if (token.startsWith('.')) return token.slice(1).toUpperCase();
    const [group, sub] = token.toLowerCase().split('/');
    if (sub === '*') return group === 'image' ? 'images' : group === 'video' ? 'videos' : group === 'audio' ? 'audio' : `${group} files`;
    return (sub ?? token).replace(/^(x-|vnd\.)/, '').split(/[.+-]/)[0].toUpperCase();
  });
  const unique = [...new Set(words)];
  if (!unique.length) return '';
  return typeof Intl.ListFormat === 'function' ? new Intl.ListFormat('en', { type: 'disjunction' }).format(unique) : unique.join(', ');
};

/**
 * File upload: a drop zone and a file list for settings and import flows, on ui-sdk File Input.
 *
 * The whole `ui-file-input` tree renders in this shadow root, because ui-sdk parts bind to their owner
 * through DOM ancestry, which does not cross shadow roots. ui-sdk owns the system file picker, drag
 * and drop with its drag state, paste, and the `accept`, size and count checks. This element owns
 * the list: each row has the file name, size, a type icon, progress, status, and Remove and Retry
 * buttons that sit in the Tab order (ui-sdk's own list is a single tab stop, which hides the
 * actions from Tab users).
 *
 * The element never uploads. It fires `sp-file-add`, `sp-file-remove` and `sp-file-reject`, and the
 * app reports each file's upload with `setFileProgress()` and `setFileStatus()`. Rejected files show
 * as rows with their reasons; they never join `value` and never submit.
 *
 * The control is form associated: with `name`, every file is appended to the form data under that
 * name. `required` blocks submission while no file is held. A form reset empties it.
 *
 * Setting `value` from script fires no event and plays no motion. A user action fires one `input`
 * and one `change`, plus the `sp-file-*` event that describes it. Changes are announced politely.
 *
 * @fires sp-file-add - Files joined the value through the picker, a drop or a paste. `detail: FileUploadAddDetail`.
 * @fires sp-file-remove - Files left the value (Remove, or a replacement without `multiple`). `detail: FileUploadRemoveDetail`.
 * @fires sp-file-reject - Files failed the checks. `detail: FileUploadRejectDetail`.
 * @fires sp-file-retry - Retry was pressed on a file in the `error` status. Cancelable: unless canceled, the file returns to `idle`. `detail: FileUploadRetryDetail`.
 * @fires input - The files changed through the user. Bubbles and composes.
 * @fires change - Same moment as `input`.
 * @slot label - Rich visible label, instead of `label`.
 * @slot description - Rich helper text, instead of `description`.
 * @slot error - Rich error text, instead of `error`.
 * @slot icon - Replaces the drop zone icon.
 * @slot file-icon - Type icons for rows. Each child is cloned into the rows whose file matches its `data-accept` (MIME types, wildcards or extensions); a child without `data-accept` matches every file.
 * @csspart label @csspart description @csspart error
 * @csspart dropzone - The drop zone. @csspart dropzone-icon @csspart dropzone-title @csspart hint
 * @csspart trigger - The Browse or Upload button.
 * @csspart list - The file list. @csspart item - A row. @csspart item-icon @csspart item-name @csspart item-detail
 * @csspart item-progress - The `sp-progress` of a row. @csspart item-status - The success or error icon.
 * @csspart retry - A Retry button. @csspart remove - A Remove or Dismiss button.
 */
export class SpFileUpload extends LitElement {
  static formAssociated = true;
  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true };
  static override styles = fileUploadStyles;

  static override properties = {
    name: { reflect: true },
    accept: { reflect: true },
    multiple: { type: Boolean, reflect: true },
    maxFiles: { type: Number, attribute: 'max-files', reflect: true },
    maxSize: { type: Number, attribute: 'max-size', reflect: true },
    minSize: { type: Number, attribute: 'min-size', reflect: true },
    disabled: { type: Boolean, reflect: true },
    required: { type: Boolean, reflect: true },
    variant: { reflect: true },
    label: {},
    description: {},
    hint: {},
    error: {},
    browseLabel: { attribute: 'browse-label' },
    dropLabel: { attribute: 'drop-label' },
    listLabel: { attribute: 'list-label' },
    locale: {},
    ariaLabel: { attribute: 'aria-label' },
    validate: { attribute: false },
    rejectionMessage: { attribute: false },
    fileIcon: { attribute: false },
  };

  declare name: string;
  /** MIME types, wildcards and extensions, comma separated: `image/*,.pdf`. Empty accepts any file. */
  declare accept: string;
  declare multiple: boolean;
  /** The most files held at once, counting those already in the list. */
  declare maxFiles: number | undefined;
  /** The largest file, in bytes. */
  declare maxSize: number | undefined;
  /** The smallest file, in bytes. */
  declare minSize: number | undefined;
  declare disabled: boolean;
  declare required: boolean;
  /** `dropzone` (default) or `compact`, a single Upload button above the list. */
  declare variant: FileUploadVariant;
  declare label: string;
  declare description: string;
  /** The rules line in the drop zone. Defaults to a summary of `accept`, `max-size` and `max-files`. */
  declare hint: string;
  declare error: string;
  declare browseLabel: string;
  declare dropLabel: string;
  declare listLabel: string;
  declare locale: string;
  declare ariaLabel: string | null;
  /** A check of your own, after the built-in ones. Return a message to reject the file. */
  declare validate: FileUploadValidate | undefined;
  /** Replaces the built-in rejection text. Return nothing to keep it. */
  declare rejectionMessage: ((rejection: { file: File; reasons: FileUploadRejectionReason[] }) => string | null | undefined) | undefined;
  /** A type icon per file: an element, a Lit template or nothing for the built-in one. */
  declare fileIcon: ((file: File) => Node | TemplateResult | null | undefined) | undefined;

  readonly #internals: ElementInternals;
  #rows: Row[] = [];
  #nextId = 1;
  #formDisabled = false;
  #showValidity = false;
  #customError = '';
  #batch = -1;
  #announceFrame = 0;
  #pendingValue: File[] | null = null;
  #quiet = false;
  #observer: MutationObserver | undefined;

  constructor() {
    super();
    this.#internals = this.attachInternals();
    this.name = ''; this.accept = ''; this.multiple = false;
    this.maxFiles = undefined; this.maxSize = undefined; this.minSize = undefined;
    this.disabled = false; this.required = false; this.variant = 'dropzone';
    this.label = ''; this.description = ''; this.hint = ''; this.error = '';
    this.browseLabel = ''; this.dropLabel = ''; this.listLabel = ''; this.locale = ''; this.ariaLabel = null;
    this.validate = undefined; this.rejectionMessage = undefined; this.fileIcon = undefined;
    this.addEventListener('invalid', () => { this.#showValidity = true; this.requestUpdate(); });
  }

  get #ui() { return this.renderRoot?.querySelector<UiFileInput>('ui-file-input') ?? null; }
  get #defined() { return inBrowser && !!customElements.get('ui-file-input'); }
  /** The Browse or Upload button. */
  get trigger() { return this.renderRoot?.querySelector<HTMLButtonElement>('.browse') ?? null; }
  get controlDisabled() { return this.disabled || this.#formDisabled; }

  /** The accepted files, in order. Setting it replaces them quietly: no checks, no events, no motion. */
  get value(): File[] { return this.#rows.filter(r => !r.leaving && r.status !== 'rejected').map(r => r.file); }
  set value(files: readonly File[] | null | undefined) {
    const list = [...(files ?? [])].filter(f => f instanceof File);
    this.#rows = list.map(file => this.#row(file, -1));
    this.#pushValue(list);
    this.#sync();
    this.requestUpdate();
  }
  /** Every row, accepted and rejected, with its status. */
  get entries(): FileUploadEntry[] {
    return this.#rows.filter(r => !r.leaving).map(({ file, status, progress, message, reasons }) => ({ file, status, progress, message, reasons }));
  }

  get form() { return this.#internals.form; }
  get validity() { return this.#internals.validity; }
  get validationMessage() { return this.#internals.validationMessage; }
  get willValidate() { return this.#internals.willValidate; }
  checkValidity() { this.#sync(); return this.#internals.checkValidity(); }
  reportValidity() { this.#sync(); return this.#internals.reportValidity(); }
  setCustomValidity(message: string) { this.#customError = String(message ?? ''); this.#sync(); this.requestUpdate(); }
  formDisabledCallback(disabled: boolean) { this.#formDisabled = disabled; this.requestUpdate(); }
  formResetCallback() { this.#showValidity = false; this.value = []; }
  formStateRestoreCallback(state: string | File | FormData | null) {
    if (state instanceof FormData) this.value = [...state.values()].filter((v): v is File => v instanceof File && !!v.name);
  }

  /** Opens the system file picker. Browsers allow it only during a user action, like a click. */
  open() { return !this.controlDisabled && !!this.#ui?.api?.open(); }
  override click() { this.open(); }
  /** Runs files through the checks and adds the accepted ones, as a drop would, without motion. */
  addFiles(files: readonly File[] | FileList) { return !this.controlDisabled && !!this.#ui?.api?.addFiles(files, { reason: 'imperative' }); }
  /** Removes one file, or dismisses a rejected row. */
  removeFile(file: File) {
    const row = this.#rows.find(r => r.file === file && !r.leaving);
    if (!row) return false;
    if (row.status === 'rejected') { this.#leave(row); return true; }
    return !!this.#ui?.api?.removeFile(file, { reason: 'imperative' });
  }
  /** Removes every file and rejected row, quietly. */
  clear() { this.value = []; }
  /**
   * Reports upload progress for a file: 0 to 100, or null when the amount is unknown. An `idle` file
   * becomes `uploading`.
   */
  setFileProgress(file: File, progress: number | null) {
    const row = this.#find(file);
    if (!row) return false;
    row.progress = progress === null || progress === undefined || !Number.isFinite(Number(progress)) ? null : Math.min(100, Math.max(0, Number(progress)));
    if (row.status === 'idle' || row.status === 'error') { row.status = 'uploading'; row.message = ''; }
    this.requestUpdate();
    return true;
  }
  /** Sets a file's status. `success` swaps in a check; `error` shows `message` and a Retry button. */
  setFileStatus(file: File, status: Exclude<FileUploadStatus, 'rejected'>, message = '') {
    const row = this.#find(file);
    if (!row) return false;
    const was = row.status;
    row.status = status;
    row.message = status === 'error' ? message || 'Upload failed.' : '';
    if (status === 'success') row.progress = 100;
    if (status === 'idle') row.progress = null;
    row.swap = (status === 'success' || status === 'error') && was !== status && this.hasUpdated;
    if (was !== status && status === 'success') this.#announce(`${file.name} uploaded.`);
    if (was !== status && status === 'error') this.#announce(`${file.name} failed. ${row.message}`);
    this.requestUpdate();
    return true;
  }

  #find(file: File) { return this.#rows.find(r => r.file === file && !r.leaving && r.status !== 'rejected'); }
  #row(file: File, order: number, status: FileUploadStatus = 'idle', reasons: FileUploadRejectionReason[] = [], message = ''): Row {
    return { id: this.#nextId++, file, status, progress: null, message, reasons, order, swap: false, leaving: false };
  }

  override connectedCallback() {
    super.connectedCallback();
    this.#observer ??= new MutationObserver(() => this.requestUpdate());
    this.#observer.observe(this, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['slot', 'data-accept'] });
    if (inBrowser) void customElements.whenDefined('ui-file-input').then(() => { this.requestUpdate(); });
  }
  override disconnectedCallback() {
    this.#observer?.disconnect();
    cancelAnimationFrame(this.#announceFrame);
    super.disconnectedCallback();
  }
  protected override async getUpdateComplete() {
    let done = await super.getUpdateComplete();
    while (this.isUpdatePending) done = await super.getUpdateComplete();
    return done;
  }

  protected override firstUpdated() {
    // ui-sdk's hidden native file input fires a composed `input`; the host fires its own, once per user change.
    for (const type of ['input', 'change']) this.renderRoot.addEventListener(type, event => { if (event.target !== this) event.stopPropagation(); });
  }
  protected override updated(changed: PropertyValues<this>) {
    const ui = this.#ui;
    if (ui && this.#defined) {
      // Set after the upgrade: a property set on an element that is not defined yet would hide its accessor.
      ui.validate = this.validate;
      ui.announcement = () => null;
      if (this.#pendingValue) { const files = this.#pendingValue; this.#pendingValue = null; this.#quietly(() => { ui.value = files; }); }
    }
    if (changed.has('required') || changed.has('name') || changed.has('disabled') || changed.has('error')) this.#sync();
    this.#a11y();
  }

  /** Hands the accepted files to ui-sdk quietly, once it is defined. */
  #pushValue(files: File[]) {
    const ui = this.#ui;
    if (ui && this.#defined) this.#quietly(() => { ui.value = files; });
    else this.#pendingValue = files;
  }
  /** A change this element made itself: ui-sdk's events for it are not user changes. */
  #quietly(change: () => void) {
    const was = this.#quiet;
    this.#quiet = true;
    try { change(); } finally { this.#quiet = was; }
  }

  // ---- form ------------------------------------------------------------------------------------------

  #errorText() { return this.error?.trim() || [...this.children].filter(el => el.getAttribute('slot') === 'error').map(el => el.textContent).join(' ').trim(); }
  #hasSlot(name: string) { return [...this.children].some(el => el.getAttribute('slot') === name); }

  #sync() {
    const files = this.value;
    const off = this.controlDisabled;
    if (this.name && files.length && !off) {
      const data = new FormData();
      for (const file of files) data.append(this.name, file);
      this.#internals.setFormValue(data);
    } else this.#internals.setFormValue(null);
    const error = this.#errorText() || this.#customError;
    const missing = this.required && !files.length;
    const old = this.#internals.validity.valid;
    this.#internals.setValidity(off ? {} : { valueMissing: missing, customError: !!error }, off ? '' : error || (missing ? REQUIRED_MESSAGE : ''), this.trigger ?? undefined);
    if (this.#showValidity && old !== this.#internals.validity.valid) this.requestUpdate();
  }

  #a11y() {
    const trigger = this.trigger;
    if (!trigger) return;
    const shown = (id: string) => {
      const el = this.renderRoot.querySelector<HTMLElement>('#' + id);
      if (!el || el.hidden) return false;
      return !!el.textContent?.trim() || !!el.querySelector('slot')?.assignedNodes().length;
    };
    const ids = (list: string[]) => list.filter(shown).join(' ');
    const named = ids(['label']);
    trigger.setAttribute('aria-labelledby', [named, 'browse-text'].filter(Boolean).join(' '));
    if (!named && this.ariaLabel?.trim()) trigger.setAttribute('aria-labelledby', 'browse-text host-label');
    const described = ids(['hint', 'description', 'error']);
    if (described) trigger.setAttribute('aria-describedby', described); else trigger.removeAttribute('aria-describedby');
  }

  // ---- ui-sdk events -----------------------------------------------------------------------------------

  /** One picker choice, drop or paste: rows that arrive together stagger, and older rejections clear. */
  #startBatch() {
    if (this.#batch >= 0) return;
    this.#batch = 0;
    for (const row of this.#rows) if (row.status === 'rejected' && !row.leaving) this.#leave(row, false);
    queueMicrotask(() => { this.#batch = -1; });
  }

  #onValueChange = (event: Event) => {
    if (this.#quiet) return;
    const detail = (event as CustomEvent<UiChange>).detail;
    const user = USER.includes(detail.reason) || detail.reason === 'remove-press';
    if (this.controlDisabled && user) { event.preventDefault(); return; }
    const animate = USER.includes(detail.reason);
    if (animate) this.#startBatch();
    for (const file of detail.removed ?? []) { const row = this.#find(file); if (row) this.#leave(row, detail.reason !== 'reset'); }
    for (const file of detail.added ?? []) this.#rows.push(this.#row(file, animate ? Math.min(this.#batch++, STAGGER_CAP) : -1));
    this.#sync();
    this.requestUpdate();
    const added = detail.added ?? [], removed = detail.removed ?? [];
    if (added.length) this.dispatchEvent(new CustomEvent<FileUploadAddDetail>('sp-file-add', { bubbles: true, composed: true, detail: { files: [...added], reason: detail.reason } }));
    if (removed.length) this.dispatchEvent(new CustomEvent<FileUploadRemoveDetail>('sp-file-remove', { bubbles: true, composed: true, detail: { files: [...removed], reason: detail.reason } }));
    if (user && (added.length || removed.length)) {
      this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    }
    const parts = [];
    if (added.length) parts.push(`Added ${added.map(f => f.name).join(', ')}.`);
    if (removed.length && detail.reason !== 'reset') parts.push(`Removed ${removed.map(f => f.name).join(', ')}.`);
    if (parts.length && detail.reason !== 'imperative') this.#announce(parts.join(' '));
  };

  #onReject = (event: Event) => {
    const { value, reason } = (event as CustomEvent<{ value: { file: File; reasons: string[] }[]; reason: FileUploadReason }>).detail;
    if (this.#quiet || !value?.length) return;
    const animate = USER.includes(reason);
    if (animate) this.#startBatch();
    const rejections: FileUploadRejection[] = value.map(({ file, reasons }) => ({ file, reasons: [...reasons], message: this.#rejectionText(file, reasons) }));
    for (const r of rejections) this.#rows.push(this.#row(r.file, animate ? Math.min(this.#batch++, STAGGER_CAP) : -1, 'rejected', r.reasons, r.message));
    this.requestUpdate();
    this.dispatchEvent(new CustomEvent<FileUploadRejectDetail>('sp-file-reject', { bubbles: true, composed: true, detail: { rejections, reason } }));
    const text = rejections.map(r => `${r.file.name} was not added. ${r.message}`).join(' ');
    // Accepted files of the same batch were announced a moment ago; say both together.
    this.#announce(text, true);
  };

  #rejectionText(file: File, reasons: string[]) {
    const custom = this.rejectionMessage?.({ file, reasons });
    if (custom) return custom;
    const size = (n: number | undefined) => formatFileSize(Number(n), this.locale);
    const types = describeAccept(this.accept);
    return reasons.map(reason => {
      switch (reason) {
        case 'file-type': return types ? `Use ${types}.` : 'This file type is not accepted.';
        case 'file-too-large': return `Larger than ${size(this.maxSize)}.`;
        case 'file-too-small': return `Smaller than ${size(this.minSize)}.`;
        case 'too-many-files': return this.multiple && this.maxFiles ? `Up to ${this.maxFiles} files.` : 'Only one file at a time.';
        default: return /[.!?]$/.test(reason) ? reason : `${reason}.`;
      }
    }).join(' ');
  }

  /** Writes a polite announcement. The region empties first, so a repeated message is read again. */
  #announce(message: string, append = false) {
    const region = this.renderRoot?.querySelector<HTMLElement>('.live');
    if (!region || !message) return;
    const previous = append && this.#announceFrame ? region.dataset.next ?? '' : '';
    region.dataset.next = [previous, message].filter(Boolean).join(' ');
    region.textContent = '';
    cancelAnimationFrame(this.#announceFrame);
    this.#announceFrame = requestAnimationFrame(() => { region.textContent = region.dataset.next ?? ''; this.#announceFrame = 0; });
  }

  // ---- rows -----------------------------------------------------------------------------------------------

  /** Plays the exit (fade, nudge and a row collapse), then drops the row. */
  #leave(row: Row, animate = true) {
    if (row.leaving) return;
    row.leaving = true;
    this.requestUpdate();
    const drop = () => { this.#rows = this.#rows.filter(r => r !== row); this.requestUpdate(); };
    if (!animate || !this.hasUpdated) { drop(); return; }
    void this.updateComplete.then(() => {
      const el = this.renderRoot.querySelector<HTMLElement>(`[data-row="${row.id}"]`);
      if (!el) { drop(); return; }
      const ms = (s: string) => Math.max(0, ...s.split(',').map(v => parseFloat(v) * (v.trim().endsWith('ms') ? 1 : 1000)).filter(Number.isFinite));
      const style = getComputedStyle(el);
      const wait = ms(style.transitionDuration) + ms(style.transitionDelay);
      if (!wait) drop(); else setTimeout(drop, wait + 20);
    });
  }

  /** Where focus goes once a row's button is gone: the same button on the next row, else the previous, else the trigger. */
  #focusAfter(row: Row) {
    const live = this.#rows.filter(r => !r.leaving || r === row);
    const at = live.indexOf(row);
    const target = live.slice(at + 1).find(r => !r.leaving) ?? live.slice(0, at).reverse().find(r => !r.leaving);
    void this.updateComplete.then(() => {
      const el = target ? this.renderRoot.querySelector<HTMLElement>(`[data-row="${target.id}"] .remove`) : this.trigger;
      (el ?? this.trigger)?.focus();
    });
  }

  #onRemove(row: Row, event: Event) {
    if (this.controlDisabled || row.leaving) return;
    this.#focusAfter(row);
    if (row.status === 'rejected') { this.#leave(row); this.#announce(`Dismissed ${row.file.name}.`); return; }
    this.#ui?.api?.removeFile(row.file, { reason: 'remove-press', event });
  }
  #onRetry(row: Row) {
    if (this.controlDisabled) return;
    const go = this.dispatchEvent(new CustomEvent<FileUploadRetryDetail>('sp-file-retry', { bubbles: true, composed: true, cancelable: true, detail: { file: row.file } }));
    if (go) { row.status = 'idle'; row.message = ''; row.progress = null; row.swap = false; this.requestUpdate(); }
    void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLElement>(`[data-row="${row.id}"] .remove`)?.focus());
  }
  #onZoneClick = (event: MouseEvent) => {
    if (this.controlDisabled || (this.trigger && event.composedPath().includes(this.trigger))) return;
    this.#ui?.api?.open();
  };

  // ---- render -------------------------------------------------------------------------------------------

  #hintText() {
    if (this.hint?.trim()) return this.hint.trim();
    const parts: string[] = [];
    const types = describeAccept(this.accept);
    if (types) parts.push(types.charAt(0).toUpperCase() + types.slice(1));
    if (this.maxSize) parts.push(`${parts.length ? 'up to' : 'Up to'} ${formatFileSize(this.maxSize, this.locale)}`);
    let text = parts.join(' ');
    if (this.multiple && this.maxFiles) text = [text, `${this.maxFiles} files at most`].filter(Boolean).join(', ');
    return text;
  }

  #typeIcon(file: File) {
    const custom = this.fileIcon?.(file);
    if (custom) return custom;
    const carrier = [...this.children].find(el => el.getAttribute('slot') === 'file-icon' && (!el.getAttribute('data-accept') || matchesAccept(file, el.getAttribute('data-accept')!)));
    if (carrier) { const clone = carrier.cloneNode(true) as Element; clone.removeAttribute('slot'); return clone; }
    return icon(ICONS[categoryOf(file)]);
  }

  #detail(row: Row) {
    const size = formatFileSize(row.file.size, this.locale);
    switch (row.status) {
      case 'uploading': return row.progress === null ? `${size}, uploading` : `${size}, ${Math.round(row.progress)}%`;
      case 'success': return `${size}, uploaded`;
      case 'error': case 'rejected': return row.message;
      default: return size;
    }
  }

  #renderRow(row: Row) {
    const off = this.controlDisabled;
    const failed = row.status === 'error' || row.status === 'rejected';
    const name = row.file.name;
    return html`<li class="row" part="item" data-row=${row.id} data-status=${row.status} ?data-enter=${row.order >= 0} ?data-leaving=${row.leaving} ?inert=${row.leaving} style=${row.order >= 0 ? `--_i:${row.order}` : nothing}>
      <div class="row-clip"><div class="row-pad"><div class="card">
        <span class="type" part="item-icon" aria-hidden="true">${this.#typeIcon(row.file)}</span>
        <span class="meta">
          <span class="name" part="item-name">${name}</span>
          <span class="detail" part="item-detail">${this.#detail(row)}</span>
          <span class="bar" ?data-open=${row.status === 'uploading'}><span class="bar-clip"><sp-progress part="item-progress" size="sm" aria-label=${`Uploading ${name}`} .value=${row.status === 'uploading' ? row.progress : 100}></sp-progress></span></span>
        </span>
        <span class="status" part="item-status" aria-hidden="true" ?data-swap=${row.swap}>${row.status === 'success' ? icon(ICONS.success) : failed ? icon(ICONS.error) : nothing}</span>
        ${row.status === 'error' ? html`<button class="action retry" part="retry" type="button" aria-label=${`Retry ${name}`} ?disabled=${off} @click=${() => this.#onRetry(row)}>${icon(ICONS.retry)}</button>` : nothing}
        <button class="action remove" part="remove" type="button" aria-label=${`${row.status === 'rejected' ? 'Dismiss' : 'Remove'} ${name}`} ?disabled=${off} @click=${(e: Event) => this.#onRemove(row, e)}>${icon(ICONS.x)}</button>
      </div></div></div>
    </li>`;
  }

  override render() {
    const off = this.controlDisabled;
    const compact = this.variant === 'compact';
    const hasLabel = !!this.label?.trim() || this.#hasSlot('label');
    const hasDescription = !!this.description?.trim() || this.#hasSlot('description');
    const message = this.#errorText() || this.#customError || (this.#showValidity ? this.validationMessage : '');
    const hasError = !!message || this.#hasSlot('error');
    const invalid = !off && hasError;
    const hint = this.#hintText();
    const browse = this.browseLabel?.trim() || (compact ? (this.multiple ? 'Upload files' : 'Upload file') : 'Browse files');
    const drop = this.dropLabel?.trim() || (this.multiple ? 'Drag and drop files here' : 'Drag and drop a file here');
    const trigger = html`<ui-file-input-trigger class="trigger-part"><button class="browse" part="trigger" type="button" aria-invalid=${invalid ? 'true' : nothing}>${compact ? html`<span class="browse-icon">${icon(ICONS.upload)}</span>` : nothing}<span id="browse-text">${browse}</span></button></ui-file-input-trigger>`;
    const rows = this.#rows;
    return html`
      <div class="label" id="label" part="label" ?hidden=${!hasLabel}><slot name="label">${this.label}</slot>${this.required ? html`<span aria-hidden="true">*</span>` : nothing}</div>
      <span id="host-label" hidden>${this.ariaLabel ?? ''}</span>
      <ui-file-input class="root" accept=${this.accept || nothing} max-files=${this.maxFiles ?? nothing} max-size=${this.maxSize ?? nothing} min-size=${this.minSize ?? nothing} ?multiple=${this.multiple} ?disabled=${off}
        @valuechange=${this.#onValueChange} @reject=${this.#onReject}>
        ${compact
          ? html`<div class="compact" part="compact">${trigger}<span class="hint" id="hint" part="hint" ?hidden=${!hint}>${hint}</span></div>`
          : html`<ui-file-input-dropzone class="zone" part="dropzone" ?data-invalid=${invalid} @click=${this.#onZoneClick}>
              <span class="zone-icon" part="dropzone-icon" aria-hidden="true"><slot name="icon">${icon(ICONS.upload)}</slot></span>
              <span class="zone-title" part="dropzone-title"><span class="idle-text">${drop}</span><span class="accept-text" aria-hidden="true">Drop to add</span><span class="reject-text" aria-hidden="true">Some files can't be added</span></span>
              <span class="hint" id="hint" part="hint" ?hidden=${!hint}>${hint}</span>
              ${trigger}
            </ui-file-input-dropzone>`}
      </ui-file-input>
      <div id="description" class="message" part="description" ?hidden=${!hasDescription}><slot name="description">${this.description}</slot></div>
      <div id="error" class="message error" part="error" ?hidden=${!hasError}><slot name="error">${message}</slot></div>
      <ul class="list" part="list" aria-label=${this.listLabel?.trim() || (this.label?.trim() ? `${this.label.trim()} files` : 'Files')} ?hidden=${!rows.length}>${repeat(rows, r => r.id, r => this.#renderRow(r))}</ul>
      <div class="live" role="status" aria-live="polite" aria-atomic="true"></div>
      <slot name="file-icon" hidden></slot>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sp-file-upload': SpFileUpload;
  }
}
