import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { renderCSSV2, tokenCssName, type TokenSourceV2 } from '@spartan/token-tools/figma-tokens';
import type { TokenData } from '@iroshandezilva/spartan-tokens';

const require = createRequire(import.meta.url);
const source: TokenSourceV2 = JSON.parse(readFileSync('tokens/source.json', 'utf8'));
const built = () => readFileSync(require.resolve('@iroshandezilva/spartan-tokens/tokens.json'), 'utf8');

test('the package exports resolve, ship and need no runtime dependency', () => {
  const pkg = JSON.parse(readFileSync(require.resolve('@iroshandezilva/spartan-tokens/package.json'), 'utf8'));
  assert.deepEqual(Object.keys(pkg.exports), ['.', './theme', './tokens.css', './tokens.json', './package.json']);
  assert.equal(pkg.dependencies, undefined);
  assert.deepEqual(pkg.sideEffects, ['./tokens.css']);
  for (const target of Object.values<string | Record<string, string>>(pkg.exports)) for (const file of typeof target === 'string' ? [target] : Object.values(target)) {
    assert.ok(file === './package.json' || pkg.files.some((f: string) => file === `./${f}` || file.startsWith(`./${f}/`)), `${file} is not in files`);
    readFileSync(new URL(`../packages/tokens/${file}`, import.meta.url));
  }
  assert.equal(readFileSync(require.resolve('@iroshandezilva/spartan-tokens/tokens.css'), 'utf8'), renderCSSV2(source));
});

test('tokens.json is the authored source without Figma provenance, plus the CSS name', () => {
  const data: TokenData = JSON.parse(built());
  const collections = source.collections.map(({ figma, modes, ...c }) => ({ ...c, modes: modes.map(({ figmaId, ...m }) => m) }));
  const tokens = source.tokens.map(t => { const { figma, ...rest } = t; return { ...rest, cssName: tokenCssName(t, source) }; });
  assert.deepEqual(data, { schema: source.schema, version: source.version, collections, tokens });
  assert.doesNotMatch(built(), /figma|codeSyntax|VariableID|spartant/i);
});

test('every CSS name in tokens.json is declared in tokens.css', () => {
  const css = readFileSync(require.resolve('@iroshandezilva/spartan-tokens/tokens.css'), 'utf8');
  const data: TokenData = JSON.parse(built());
  assert.equal(data.tokens.length, source.tokens.length);
  for (const t of data.tokens) assert.ok(css.includes(`  ${t.cssName}: `), `${t.cssName} is not declared`);
});

test('the components package re-exports the same theme API and the same CSS', async () => {
  const theme = await import('@iroshandezilva/spartan-tokens/theme');
  const root = await import('@iroshandezilva/spartan-tokens');
  const viaComponents = await import('@iroshandezilva/spartan-components/theme');
  assert.ok(Object.keys(theme).length > 0);
  assert.deepEqual({ ...root }, { ...theme });
  assert.deepEqual({ ...viaComponents }, { ...theme });
  assert.equal(readFileSync(require.resolve('@iroshandezilva/spartan-components/tokens.css'), 'utf8'), readFileSync(require.resolve('@iroshandezilva/spartan-tokens/tokens.css'), 'utf8'));
});
