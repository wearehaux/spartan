import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const scripts = 'packages/components/scripts';
const run = (script: string, args: string[], env: Record<string, string> = {}) =>
  spawnSync(process.execPath, [`${scripts}/${script}`, ...args], { encoding: 'utf8', env: { ...process.env, ...env } });

test('Storybook gets the Phosphor icons with their license, and a public build may contain them', t => {
  const dir = mkdtempSync(join(tmpdir(), 'spartan-icons-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const out = join(dir, 'icons.json');
  const result = run('generate-story-icons.mjs', [out]);
  assert.equal(result.status, 0, result.stderr);
  const icons: [string, string, string][] = JSON.parse(readFileSync(out, 'utf8'));
  assert.ok(icons.length > 1000);
  for (const [name, words, svg] of icons) assert.ok(name && words && svg.startsWith('<svg') && svg.includes('currentColor'), name);
  assert.match(readFileSync(join(dir, 'licenses/phosphor-icons.txt'), 'utf8'), /MIT License[\s\S]*Phosphor Icons/);
  assert.equal(run('check-public-icons.mjs', [dir]).status, 0);
});

test('every icon name used in a story exists in Phosphor', t => {
  const dir = mkdtempSync(join(tmpdir(), 'spartan-icons-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const out = join(dir, 'icons.json');
  assert.equal(run('generate-story-icons.mjs', [out]).status, 0);
  const names = new Set((JSON.parse(readFileSync(out, 'utf8')) as string[][]).map(([name]) => name));
  const root = 'packages/components/src';
  const used = readdirSync(root, { recursive: true, encoding: 'utf8' }).filter(f => f.endsWith('.stories.ts')).flatMap(f =>
    [...readFileSync(join(root, f), 'utf8').matchAll(/iconNode\('(\w+)'|^const [A-Z_]+ = '([A-Z][a-z]\w*)';/gm)].map(m => [f, m[1] ?? m[2]]));
  assert.ok(used.length > 20);
  for (const [file, name] of used) assert.ok(names.has(name), `${file} uses ${name}`);
});

test('the public build check rejects a bundled icon set and accepts a clean build', t => {
  const dir = mkdtempSync(join(tmpdir(), 'spartan-storybook-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, 'sb-addons'));
  const bundle = join(dir, 'sb-addons', 'manager-bundle.js');
  writeFileSync(bundle, 'const IconButton = 1;');
  assert.equal(run('check-public-icons.mjs', [dir]).status, 0);
  writeFileSync(bundle, JSON.stringify(Array.from({ length: 40 }, (_, i) => [`IconSample${i}`, 'sample', '<svg></svg>'])));
  const leaked = run('check-public-icons.mjs', [dir]);
  assert.equal(leaked.status, 1);
  assert.match(leaked.stderr, /manager-bundle\.js \(40 icon names\)/);
  assert.equal(run('check-public-icons.mjs', [join(dir, 'missing')]).status, 1);
});
