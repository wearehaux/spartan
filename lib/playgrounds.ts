/**
 * What each component's playground can change. Values and defaults repeat the component's source, and
 * tests/docs.test.ts compares them with it. Use `select` for four or more values, `choice` for two or three that fit in 167px,
 * `switch` for booleans.
 */
type Option = { value: string; label: string };
export type Control =
  | { kind: 'select' | 'choice'; prop: string; label: string; options: Option[]; default: string }
  | { kind: 'text'; prop: string; label: string; default: string }
  | { kind: 'switch'; prop: string; label: string }
  | { kind: 'icon'; slot: string; label: string; default: string }
  | { kind: 'state'; label: string };
export type PlaygroundSpec = { tag: string; groups: { name: string; controls: Control[] }[] };

/** The prop that holds the text between the tags. */
export const LABEL = '(label)';

/** Lucide paths, the icon set the components ship with. */
export const ICONS: Record<string, { label: string; paths: string[] }> = {
  plus: { label: 'Plus', paths: ['M5 12h14', 'M12 5v14'] },
  check: { label: 'Check', paths: ['M20 6 9 17l-5-5'] },
  download: { label: 'Download', paths: ['M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'm7 10 5 5 5-5', 'M12 15V3'] },
  trash: { label: 'Trash', paths: ['M3 6h18', 'M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6', 'M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2'] },
  arrow: { label: 'Arrow right', paths: ['M5 12h14', 'm12 5 7 7-7 7'] },
};

const options = (...values: string[]): Option[] => values.map(value => ({ value, label: value.replace(/(^|-)(\w)/g, (_, dash, c) => (dash ? ' ' : '') + c.toUpperCase()) }));

export const playgrounds: Record<string, PlaygroundSpec> = {
  button: {
    tag: 'sp-button',
    groups: [
      {
        name: 'Appearance',
        controls: [
          { kind: 'select', prop: 'variant', label: 'Variant', options: options('primary', 'secondary', 'ghost', 'dashed', 'danger', 'danger-subtle', 'warning'), default: 'primary' },
          { kind: 'choice', prop: 'size', label: 'Size', options: [{ value: 'base', label: 'Base' }, { value: 'sm', label: 'Small' }], default: 'base' },
        ],
      },
      {
        name: 'Content',
        controls: [
          { kind: 'text', prop: LABEL, label: 'Label', default: 'Create project' },
          { kind: 'icon', slot: 'start', label: 'Left icon', default: 'plus' },
          { kind: 'icon', slot: 'end', label: 'Right icon', default: 'none' },
        ],
      },
      { name: 'State', controls: [{ kind: 'state', label: 'Preview' }, { kind: 'switch', prop: 'disabled', label: 'Disabled' }, { kind: 'switch', prop: 'loading', label: 'Loading' }] },
      {
        name: 'Form',
        controls: [
          // Three words do not fit beside the label as a choice, so this one is a select.
          { kind: 'select', prop: 'type', label: 'Type', options: options('button', 'submit', 'reset'), default: 'button' },
          { kind: 'text', prop: 'name', label: 'Name', default: '' },
          { kind: 'text', prop: 'value', label: 'Value', default: '' },
        ],
      },
    ],
  },
};

export type Values = Record<string, string | boolean>;
export const keyOf = (c: Control) => (c.kind === 'icon' ? `slot:${c.slot}` : c.kind === 'state' ? '(state)' : c.prop);
export const defaultsOf = (spec: PlaygroundSpec): Values =>
  Object.fromEntries(spec.groups.flatMap(g => g.controls).map(c => [keyOf(c), c.kind === 'switch' ? false : c.kind === 'state' ? 'default' : c.default]));

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const icon = (slot: string, id: string) =>
  `<svg slot="${slot}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${ICONS[id].paths.map(d => `<path d="${d}" />`).join('')}</svg>`;

/** The HTML for the current values. Only what differs from the component's defaults is written, so the code stays short. */
export function toHtml(spec: PlaygroundSpec, values: Values): string {
  const controls = spec.groups.flatMap(g => g.controls);
  const attrs = controls.flatMap(c => {
    if (c.kind === 'switch') return values[c.prop] ? [` ${c.prop}`] : [];
    if (!('prop' in c) || c.prop === LABEL || values[c.prop] === c.default) return [];
    return [` ${c.prop}="${escape(String(values[c.prop]))}"`];
  });
  const slotted = (slot: string) => controls.flatMap(c => (c.kind === 'icon' && c.slot === slot && ICONS[String(values[keyOf(c)])] ? [icon(slot, String(values[keyOf(c)]))] : []));
  const label = escape(String(values[LABEL] ?? ''));
  const open = `<${spec.tag}${attrs.join('')}>`;
  const start = slotted('start');
  const end = slotted('end');
  if (!start.length && !end.length) return `${open}${label}</${spec.tag}>`;
  return [open, ...[...start, label, ...end].filter(Boolean).map(line => `  ${line}`), `</${spec.tag}>`].join('\n');
}
