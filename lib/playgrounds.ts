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

/** Phosphor paths (Regular, MIT), the icon set the components ship with. */
export const ICONS: Record<string, { label: string; path: string }> = {
  plus: { label: 'Plus', path: 'M224,128a8,8,0,0,1-8,8H136v80a8,8,0,0,1-16,0V136H40a8,8,0,0,1,0-16h80V40a8,8,0,0,1,16,0v80h80A8,8,0,0,1,224,128Z' },
  check: { label: 'Check', path: 'M229.66,77.66l-128,128a8,8,0,0,1-11.32,0l-56-56a8,8,0,0,1,11.32-11.32L96,188.69,218.34,66.34a8,8,0,0,1,11.32,11.32Z' },
  download: { label: 'Download', path: 'M224,144v64a8,8,0,0,1-8,8H40a8,8,0,0,1-8-8V144a8,8,0,0,1,16,0v56H208V144a8,8,0,0,1,16,0Zm-101.66,5.66a8,8,0,0,0,11.32,0l40-40a8,8,0,0,0-11.32-11.32L136,124.69V32a8,8,0,0,0-16,0v92.69L93.66,98.34a8,8,0,0,0-11.32,11.32Z' },
  trash: { label: 'Trash', path: 'M216,48H176V40a24,24,0,0,0-24-24H104A24,24,0,0,0,80,40v8H40a8,8,0,0,0,0,16h8V208a16,16,0,0,0,16,16H192a16,16,0,0,0,16-16V64h8a8,8,0,0,0,0-16ZM96,40a8,8,0,0,1,8-8h48a8,8,0,0,1,8,8v8H96Zm96,168H64V64H192ZM112,104v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Zm48,0v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Z' },
  arrow: { label: 'Arrow right', path: 'M221.66,133.66l-72,72a8,8,0,0,1-11.32-11.32L196.69,136H40a8,8,0,0,1,0-16H196.69L138.34,61.66a8,8,0,0,1,11.32-11.32l72,72A8,8,0,0,1,221.66,133.66Z' },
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
  `<svg slot="${slot}" aria-hidden="true" viewBox="0 0 256 256" fill="currentColor"><path d="${ICONS[id].path}" /></svg>`;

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
