#!/usr/bin/env node
// Compare two Figma library snapshots and suggest the next semantic version.
// Usage: node diff.mjs <old-dir> <new-dir> <current-version> [--json]
// Each dir holds meta.json, components.json, variables.json and styles.json from snapshot.js.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const asJson = args.includes('--json');
const [oldDir, newDir, current = '0.0.0'] = args.filter(a => a !== '--json');
if (!oldDir || !newDir) {
  console.error('Usage: node diff.mjs <old-dir> <new-dir> <current-version> [--json]');
  process.exit(2);
}

function load(dir, part) {
  const p = join(dir, `${part}.json`);
  return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : {};
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const changes = { breaking: [], added: [], changed: [] };
const add = (kind, text) => changes[kind].push(text);

// Removing or renaming something consumers use is breaking; adding it is a minor change.
const API = { removed: 'breaking', renamed: 'breaking', added: 'added' };
function compareMaps(oldMap = {}, newMap = {}, label, inner, kinds = API) {
  for (const [id, o] of Object.entries(oldMap)) {
    const n = newMap[id];
    if (!n) { add(kinds.removed, `Removed ${label} "${o.name}"`); continue; }
    if (o.name !== n.name) add(kinds.renamed, `Renamed ${label} "${o.name}" to "${n.name}"`);
    inner?.(o, n);
  }
  for (const [id, n] of Object.entries(newMap)) if (!oldMap[id]) add(kinds.added, `Added ${label} "${n.name}"`);
}

// Pages hold documentation, so page changes are patches.
const oldMeta = load(oldDir, 'meta'), newMeta = load(newDir, 'meta');
compareMaps(
  Object.fromEntries((oldMeta.pages || []).map(p => [p.id, p])),
  Object.fromEntries((newMeta.pages || []).map(p => [p.id, p])),
  'page', undefined, { removed: 'changed', renamed: 'changed', added: 'changed' },
);

// Components and component sets.
compareMaps(load(oldDir, 'components').components, load(newDir, 'components').components, 'component', (o, n) => {
  const name = n.name;
  for (const [p, od] of Object.entries(o.props || {})) {
    const nd = (n.props || {})[p];
    if (!nd) { add('breaking', `${name}: removed property "${p}"`); continue; }
    if (od.type !== nd.type) add('breaking', `${name}: property "${p}" changed type from ${od.type} to ${nd.type}`);
    const oo = od.options || [], no = nd.options || [];
    const removed = oo.filter(x => !no.includes(x)), addedOpts = no.filter(x => !oo.includes(x));
    if (removed.length) add('breaking', `${name}: removed ${p} option ${removed.map(x => `"${x}"`).join(', ')}`);
    if (addedOpts.length) add('added', `${name}: added ${p} option ${addedOpts.map(x => `"${x}"`).join(', ')}`);
    if (!same(od.default, nd.default)) add('changed', `${name}: default ${p} is now "${nd.default}"`);
  }
  for (const p of Object.keys(n.props || {})) if (!(o.props || {})[p]) add('added', `${name}: added property "${p}"`);
  if (o.description !== n.description) add('changed', `${name}: description updated`);
  if (o.hash !== n.hash) add('changed', `${name}: visual or layout change`);
});

// Variable collections and modes.
const oldVars = load(oldDir, 'variables'), newVars = load(newDir, 'variables');
compareMaps(oldVars.collections, newVars.collections, 'collection', (o, n) => {
  const removed = o.modes.filter(m => !n.modes.includes(m)), addedModes = n.modes.filter(m => !o.modes.includes(m));
  if (removed.length) add('breaking', `${n.name}: removed or renamed mode ${removed.map(m => `"${m}"`).join(', ')}`);
  if (addedModes.length) add('added', `${n.name}: added mode ${addedModes.map(m => `"${m}"`).join(', ')}`);
});

// Variables. Value changes are grouped by collection to keep notes short.
const valueChanges = {};
compareMaps(oldVars.variables, newVars.variables, 'variable', (o, n) => {
  if (o.type !== n.type) add('breaking', `Variable "${n.name}" changed type from ${o.type} to ${n.type}`);
  if (o.collection !== n.collection) add('breaking', `Variable "${n.name}" moved from ${o.collection} to ${n.collection}`);
  if (!same(o.values, n.values)) (valueChanges[n.collection] ||= []).push(n.name);
  if (!same(o.scopes, n.scopes)) add('changed', `Variable "${n.name}": scopes updated`);
});
for (const [collection, names] of Object.entries(valueChanges)) {
  const shown = names.slice(0, 8).join(', ');
  const more = names.length > 8 ? ` and ${names.length - 8} more` : '';
  add('changed', `${collection}: new values for ${names.length} variable${names.length === 1 ? '' : 's'} (${shown}${more})`);
}

// Styles.
compareMaps(load(oldDir, 'styles').styles, load(newDir, 'styles').styles, 'style', (o, n) => {
  if (o.hash !== n.hash) add('changed', `Style "${n.name}": value updated`);
  else if (o.description !== n.description) add('changed', `Style "${n.name}": description updated`);
});

// Semantic version. While the major is 0, a breaking change bumps the minor.
const [maj, min, pat] = current.replace(/^v/, '').split('.').map(Number);
let bump = 'none';
if (changes.breaking.length) bump = maj === 0 ? 'minor' : 'major';
else if (changes.added.length) bump = 'minor';
else if (changes.changed.length) bump = 'patch';
const next = bump === 'major' ? `${maj + 1}.0.0` : bump === 'minor' ? `${maj}.${min + 1}.0` : bump === 'patch' ? `${maj}.${min}.${pat + 1}` : `${maj}.${min}.${pat}`;

if (asJson) {
  console.log(JSON.stringify({ current, next, bump, ...changes }, null, 2));
} else {
  console.log(`Suggested version: ${current} -> ${next} (${bump}${changes.breaking.length && maj === 0 ? ', breaking change while 0.x' : ''})\n`);
  for (const [kind, title] of [['breaking', 'Breaking'], ['added', 'Added'], ['changed', 'Changed']]) {
    if (!changes[kind].length) continue;
    console.log(`### ${title}\n`);
    for (const line of changes[kind]) console.log(`- ${line}`);
    console.log('');
  }
  if (bump === 'none') console.log('No library changes since the last version.');
}
