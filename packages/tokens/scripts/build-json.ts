// Writes dist/tokens.json: the authored tokens without their Figma provenance, plus each CSS name.
// Fields are listed one by one, so a new authoring field is published only when it is added here.
import { copyFile, writeFile } from 'node:fs/promises';
import { tokenCssName } from '@spartan/token-tools/figma-tokens';
import { validateTokenOwnership } from '@spartan/token-tools/token-ownership';
import { tokenSource } from '@spartan/token-tools/token-source';
import type { TokenData } from '../src/token-data.js';

const source = validateTokenOwnership(tokenSource);
const data: TokenData = {
  schema: source.schema,
  version: source.version,
  collections: source.collections.map(c => ({
    key: c.key,
    name: c.name,
    cssPrefix: c.cssPrefix,
    modes: c.modes.map(m => ({ name: m.name })),
    ...(c.axes && { axes: c.axes }),
    ...(c.modeAxes && { modeAxes: c.modeAxes }),
  })),
  tokens: source.tokens.map(t => ({
    key: t.key,
    name: t.name,
    cssName: tokenCssName(t, source),
    collection: t.collection,
    type: t.type,
    ...(t.unit && { unit: t.unit }),
    values: t.values,
  })),
};

const dist = new URL('../dist/', import.meta.url);
await writeFile(new URL('tokens.json', dist), JSON.stringify(data) + '\n');
await copyFile(new URL('../src/tokens-json.d.ts', import.meta.url), new URL('tokens-json.d.ts', dist));
console.log(`Built dist/tokens.json (${data.tokens.length} tokens, version ${data.version}).`);
