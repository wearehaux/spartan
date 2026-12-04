import type { TemplateResult } from 'lit';

export type DropdownMenuVariant = 'default' | 'destructive';
export type DropdownMenuSize = 'small' | 'base' | 'large';

/** Fields every row shares, as data or as the attributes of a carrier element. */
export interface DropdownMenuRowData {
  /** Reported in `sp-select`. Checkbox and radio rows use it to identify themselves. */
  value?: string;
  /** The row text. For child elements, the element's own content wins when it has any. */
  label?: string;
  /** A second line under the label. Also the accessible description. */
  description?: string;
  /** Discoverable by keyboard but cannot activate. */
  disabled?: boolean;
  variant?: DropdownMenuVariant;
  /** Reserves the indicator space at the start so rows without an icon line up with rows that have one. */
  inset?: boolean;
  /** Keeps the menu open after the row activates. */
  stayOpen?: boolean;
  /** A display hint such as `⌘K`. It does not install a key binding. */
  shortcut?: string;
  /** A decorative leading icon. */
  icon?: Node | TemplateResult;
}

export interface DropdownMenuItemData extends DropdownMenuRowData { type?: 'item' }
export interface DropdownMenuCheckboxData extends DropdownMenuRowData { type: 'checkbox'; checked?: boolean; indeterminate?: boolean }
export interface DropdownMenuRadioItemData extends DropdownMenuRowData { value: string }
export interface DropdownMenuRadioGroupData { type: 'radio-group'; label?: string; value?: string; items: DropdownMenuRadioItemData[] }
export interface DropdownMenuGroupData { type: 'group'; label?: string; items: DropdownMenuEntry[] }
export interface DropdownMenuLabelData { type: 'label'; label: string }
export interface DropdownMenuSeparatorData { type: 'separator' }
export interface DropdownMenuSubmenuData extends DropdownMenuRowData { type: 'submenu'; size?: DropdownMenuSize; items: DropdownMenuEntry[] }

/** One entry of the `items` tree. A plain string is an action whose label and value match. */
export type DropdownMenuEntry =
  | string
  | DropdownMenuItemData
  | DropdownMenuCheckboxData
  | DropdownMenuRadioGroupData
  | DropdownMenuGroupData
  | DropdownMenuLabelData
  | DropdownMenuSeparatorData
  | DropdownMenuSubmenuData;

/** A row with everything the renderer needs, read from data or from a carrier element. */
export interface ResolvedRow {
  key: string;
  /** The carrier element the row was read from. Events fire on it. Absent for `items` data. */
  source?: Element;
  value: string;
  /** Plain text of the row: name, typeahead text and the accessible name. */
  text: string;
  /** Rich label content cloned from the carrier, when it has any. */
  body: Node[];
  description: string;
  descriptionNodes: Node[];
  start: (Node | TemplateResult)[];
  shortcut: string;
  disabled: boolean;
  variant: DropdownMenuVariant;
  inset: boolean;
  stayOpen: boolean;
}

export type ResolvedNode =
  | ({ kind: 'item' } & ResolvedRow)
  | ({ kind: 'checkbox'; checked: boolean; indeterminate: boolean } & ResolvedRow)
  | ({ kind: 'radio'; checked: boolean; group: string } & ResolvedRow)
  | { kind: 'radio-group'; key: string; source?: Element; value: string; label: string; labelled: boolean; items: ResolvedNode[] }
  | { kind: 'group'; key: string; source?: Element; label: string; labelled: boolean; items: ResolvedNode[] }
  | { kind: 'label'; key: string; text: string; source?: Element }
  | { kind: 'separator'; key: string }
  | { kind: 'submenu'; key: string; source?: Element; contentSource?: Element; trigger: ResolvedRow; disabled: boolean; size: DropdownMenuSize; items: ResolvedNode[] };

export interface ResolvedMenu {
  items: ResolvedNode[];
  header: Node[];
  footer: Node[];
  label?: string;
  size?: DropdownMenuSize;
  side?: 'bottom' | 'top';
  align?: 'start' | 'end';
  loop?: boolean;
}

/** State a person changed in an `items` tree, kept by row key so the supplied data stays untouched. */
export type MenuOverlay = Map<string, { checked?: boolean; indeterminate?: boolean; value?: string }>;

const squash = (text: string | null | undefined) => (text ?? '').replace(/\s+/g, ' ').trim();

/** The text of an element, skipping `aria-hidden` and `hidden` parts, like the accessible name would. */
function textOf(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
  if (!(node instanceof Element) || node.getAttribute('aria-hidden') === 'true' || node.hasAttribute('hidden')) return '';
  const explicit = node.getAttribute('aria-label');
  if (explicit?.trim()) return explicit;
  return [...node.childNodes].map(textOf).join('');
}

const flag = (el: Element, name: string) => el.hasAttribute(name);
const clone = (node: Node) => {
  const copy = node.cloneNode(true);
  if (copy instanceof Element) copy.removeAttribute('slot');
  return copy;
};
const size = (value: string | null): DropdownMenuSize => (value === 'base' || value === 'large' ? value : 'small');
const variant = (value: string | null): DropdownMenuVariant => (value === 'destructive' ? 'destructive' : 'default');

/** Reads the row fields from an item, checkbox item, radio item or sub trigger carrier. */
function readRow(el: Element, key: string): ResolvedRow {
  const own = [...el.childNodes].filter(n => !(n instanceof Element) || !n.hasAttribute('slot'));
  const textFromContent = squash(own.map(textOf).join(' '));
  const body = textFromContent ? own.filter(n => n.nodeType !== Node.TEXT_NODE || squash(n.textContent)).map(clone) : [];
  const label = squash(el.getAttribute('label'));
  const descriptionSlot = [...el.children].filter(n => n.getAttribute('slot') === 'description');
  const shortcutEl = [...el.children].find(n => n.getAttribute('slot') === 'shortcut');
  return {
    key,
    source: el,
    value: el.getAttribute('value') ?? '',
    text: label || textFromContent,
    body,
    description: squash(el.getAttribute('description')) || squash(descriptionSlot.map(textOf).join(' ')),
    descriptionNodes: descriptionSlot.flatMap(n => [...n.childNodes].map(clone)),
    start: [...el.children].filter(n => n.getAttribute('slot') === 'start').map(clone),
    shortcut: squash(shortcutEl?.textContent),
    disabled: flag(el, 'disabled'),
    variant: variant(el.getAttribute('variant')),
    inset: flag(el, 'inset'),
    stayOpen: flag(el, 'stay-open'),
  };
}

const skipped = (el: Element) => el.hasAttribute('hidden') || el.hasAttribute('inert');

interface RadioContext { value: string; seen: Set<string>; name: string }

/** Reads the entries inside a content, group, radio group or sub content carrier. */
function readEntries(parent: Element, prefix: string, radio?: RadioContext): ResolvedNode[] {
  const nodes: ResolvedNode[] = [];
  let index = 0;
  for (const el of parent.children) {
    if (skipped(el) || el.hasAttribute('slot')) continue;
    const key = `${prefix}.${index++}`;
    switch (el.localName) {
      case 'sp-dropdown-menu-item':
        nodes.push({ kind: 'item', ...readRow(el, key) });
        break;
      case 'sp-dropdown-menu-checkbox-item': {
        const indeterminate = flag(el, 'indeterminate');
        nodes.push({ kind: 'checkbox', checked: flag(el, 'checked') && !indeterminate, indeterminate, ...readRow(el, key) });
        break;
      }
      case 'sp-dropdown-menu-radio-item': {
        const row = readRow(el, key);
        if (!radio) { nodes.push({ kind: 'item', ...row }); break; }
        const checked = !!row.value && row.value === radio.value && !radio.seen.has(row.value);
        if (row.value) radio.seen.add(row.value);
        nodes.push({ kind: 'radio', checked, group: radio.name, ...row });
        break;
      }
      case 'sp-dropdown-menu-radio-group': {
        const value = el.getAttribute('value') ?? '';
        const context = { value, seen: new Set<string>(), name: key };
        const own = squash(el.getAttribute('label'));
        const nested = [...el.children].find(n => n.localName === 'sp-dropdown-menu-label' && !skipped(n));
        const items = readEntries(el, key, context);
        nodes.push({ kind: 'radio-group', key, source: el, value, label: own || squash(nested?.textContent), labelled: !!nested && !own, items: nested && !own ? items.filter(n => !(n.kind === 'label' && n.source === nested)) : items });
        break;
      }
      case 'sp-dropdown-menu-group': {
        const nested = [...el.children].find(n => n.localName === 'sp-dropdown-menu-label' && !skipped(n));
        const items = readEntries(el, key, radio);
        const own = squash(el.getAttribute('label'));
        nodes.push({ kind: 'group', key, source: el, label: own || squash(nested?.textContent), labelled: !!nested && !own, items: nested && !own ? items.filter(n => !(n.kind === 'label' && n.source === nested)) : items });
        break;
      }
      case 'sp-dropdown-menu-label':
        nodes.push({ kind: 'label', key, text: squash(textOf(el)), source: el });
        break;
      case 'sp-dropdown-menu-separator':
        nodes.push({ kind: 'separator', key });
        break;
      case 'sp-dropdown-menu-sub': {
        const trigger = [...el.children].find(n => n.localName === 'sp-dropdown-menu-sub-trigger');
        const content = [...el.children].find(n => n.localName === 'sp-dropdown-menu-sub-content');
        if (!trigger) break;
        const row = readRow(trigger, key);
        nodes.push({ kind: 'submenu', key, source: el, contentSource: content, trigger: row, disabled: row.disabled || flag(el, 'disabled'), size: size(content?.getAttribute('size') ?? null), items: content && !skipped(content) ? readEntries(content, key) : [] });
        break;
      }
    }
  }
  return nodes;
}

/** Reads a content carrier (and the header and footer it carries) into a tree the renderer can draw. */
export function readCarriers(content: Element | undefined): ResolvedMenu | undefined {
  if (!content || skipped(content)) return undefined;
  const slotted = (name: string) => [...content.children].filter(n => n.getAttribute('slot') === name).flatMap(n => (n.localName === 'span' || n.localName === 'div' || n.localName === 'p' ? [...n.childNodes] : [n]).map(clone));
  const side = content.getAttribute('side');
  const align = content.getAttribute('align');
  return {
    items: readEntries(content, 'c'),
    header: slotted('header'),
    footer: slotted('footer'),
    label: squash(content.getAttribute('label')) || undefined,
    size: content.hasAttribute('size') ? size(content.getAttribute('size')) : undefined,
    side: side === 'top' ? 'top' : side === 'bottom' ? 'bottom' : undefined,
    align: align === 'end' ? 'end' : align === 'start' ? 'start' : undefined,
    loop: content.hasAttribute('loop') ? content.getAttribute('loop') !== 'false' : undefined,
  };
}

const rowOf = (entry: DropdownMenuRowData, key: string, fallbackValue = ''): ResolvedRow => ({
  key,
  value: entry.value ?? fallbackValue,
  text: squash(entry.label),
  body: [],
  description: squash(entry.description),
  descriptionNodes: [],
  start: entry.icon ? [entry.icon] : [],
  shortcut: squash(entry.shortcut),
  disabled: !!entry.disabled,
  variant: entry.variant === 'destructive' ? 'destructive' : 'default',
  inset: !!entry.inset,
  stayOpen: !!entry.stayOpen,
});

/** Turns the `items` data into the same resolved tree the carriers produce. */
export function readData(entries: readonly DropdownMenuEntry[], overlay: MenuOverlay, prefix = 'd'): ResolvedNode[] {
  const nodes: ResolvedNode[] = [];
  entries.forEach((entry, index) => {
    const key = `${prefix}.${index}`;
    if (typeof entry === 'string') { nodes.push({ kind: 'item', ...rowOf({ label: entry, value: entry }, key) }); return; }
    switch (entry.type) {
      case undefined:
      case 'item':
        nodes.push({ kind: 'item', ...rowOf(entry, key, entry.label) });
        break;
      case 'checkbox': {
        const state = overlay.get(key);
        const indeterminate = state?.indeterminate ?? !!entry.indeterminate;
        nodes.push({ kind: 'checkbox', checked: (state?.checked ?? !!entry.checked) && !indeterminate, indeterminate, ...rowOf(entry, key, entry.label) });
        break;
      }
      case 'radio-group': {
        const value = overlay.get(key)?.value ?? entry.value ?? '';
        const seen = new Set<string>();
        const items = entry.items.map((item, i): ResolvedNode => {
          const checked = !!item.value && item.value === value && !seen.has(item.value);
          seen.add(item.value);
          return { kind: 'radio', checked, group: key, ...rowOf(item, `${key}.${i}`) };
        });
        nodes.push({ kind: 'radio-group', key, value, label: squash(entry.label), labelled: !!squash(entry.label), items });
        break;
      }
      case 'group':
        nodes.push({ kind: 'group', key, label: squash(entry.label), labelled: !!squash(entry.label), items: readData(entry.items, overlay, key) });
        break;
      case 'label':
        nodes.push({ kind: 'label', key, text: squash(entry.label) });
        break;
      case 'separator':
        nodes.push({ kind: 'separator', key });
        break;
      case 'submenu':
        nodes.push({ kind: 'submenu', key, trigger: rowOf(entry, key, entry.label), disabled: !!entry.disabled, size: entry.size ?? 'small', items: readData(entry.items, overlay, key) });
        break;
    }
  });
  return nodes;
}
