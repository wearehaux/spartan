import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const scripts = 'packages/components/scripts';
const run = (script: string, args: string[], env: Record<string, string> = {}) =>
  spawnSync(process.execPath, [`${scripts}/${script}`, ...args], { encoding: 'utf8', env: { ...process.env, ...env } });

for (const flag of ['SPARTAN_PUBLIC_BUILD', 'WORKERS_CI', 'VERCEL']) test(`a public build (${flag}) writes an empty icon set, installed or not`, t => {
  const dir = mkdtempSync(join(tmpdir(), 'spartan-icons-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const out = join(dir, 'icons.json');
  const result = run('generate-story-icons.mjs', [out], { [flag]: '1' });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(readFileSync(out, 'utf8')), []);
  assert.match(result.stdout, /Public build/);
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
