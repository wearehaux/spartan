// Story-only access to the Phosphor icons collected by scripts/generate-story-icons.mjs.
// Not part of the component package.
import { nothing } from 'lit';
import data from './generated/icons.json';

export type IconEntry = [name: string, words: string, svg: string];
const byName = new Map((data as IconEntry[]).map(e => [e[0], e[2]]));

/** An `<svg>` element for a Phosphor icon name, ready to place in a component slot. Unknown names show a question mark. */
export function iconNode(name: string | undefined, slot?: string): Element | typeof nothing {
  if (!name) return nothing;
  const template = document.createElement('template');
  template.innerHTML = byName.get(name) ?? byName.get('Question')!;
  const svg = template.content.firstElementChild!;
  svg.setAttribute('aria-hidden', 'true');
  if (slot) svg.setAttribute('slot', slot);
  return svg;
}
