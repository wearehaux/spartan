import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, sep } from 'node:path';

// The Central Icons license forbids redistribution, so its artwork and its package must stay out of everything we publish.
const LICENSED = /central[- ]?icons/i;
const COMPONENTS = 'packages/components';
const PUBLISHED = [COMPONENTS, 'packages/tokens'];
const OUTPUT = new Set(['node_modules', 'dist', 'storybook-static', 'generated', 'coverage']);
const svgs = (dir: string, skip = OUTPUT): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(e =>
  e.isDirectory() ? (skip.has(e.name) ? [] : svgs(join(dir, e.name), skip)) : e.name.endsWith('.svg') ? [join(dir, e.name)] : []);
const relativeTo = (dir: string, files: string[]) => files.map(f => relative(dir, f).split(sep).join('/')).sort();
const manifest = (dir: string) => JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));

const SHIPPED = {
  'checkbox/assets/check.svg': 'bold/check-bold',
  'checkbox/assets/mixed.svg': 'bold/minus-bold',
  'dropdown-menu/assets/check.svg': 'bold/check-bold',
  'dropdown-menu/assets/chevron-right.svg': 'regular/caret-right',
  'select/assets/chevron-down.svg': 'bold/caret-down-bold',
  'select/assets/clear.svg': 'bold/x-bold',
};

const drawing = (text: string) => [...text.matchAll(/<(?!svg|!--|\/)(\w+)([^>]*?)\/?>/g)].map(m => `${m[1]} ${m[2].trim()}`);
const phosphor = (name: string) => drawing(readFileSync(`packages/story-icons/node_modules/@phosphor-icons/core/assets/${name}.svg`, 'utf8'));
const sources = (dir: string): string[] => readdirSync(dir, { recursive: true, encoding: 'utf8' })
  .filter(f => f.endsWith('.ts') && !f.endsWith('.stories.ts')).map(f => join(dir, f));

test('every SVG in the components package is unchanged Phosphor artwork', () => {
  const root = `${COMPONENTS}/src/components`;
  assert.deepEqual(relativeTo(root, svgs(COMPONENTS)), Object.keys(SHIPPED).sort());
  for (const [file, name] of Object.entries(SHIPPED)) {
    const text = readFileSync(join(root, file), 'utf8');
    assert.doesNotMatch(text, LICENSED, `${file} names Central Icons`);
    assert.equal(phosphor(name).length, 1, `Phosphor ${name} was not read`);
    assert.deepEqual(drawing(text), phosphor(name), `${file} is not Phosphor ${name}`);
  }
});

test('the icon paths are what the generator takes from Phosphor, and each one is used', () => {
  const file = `${COMPONENTS}/src/icons/phosphor.ts`, committed = readFileSync(file, 'utf8');
  const out = join(mkdtempSync(join(tmpdir(), 'spartan-icons-')), 'phosphor.ts');
  const result = spawnSync(process.execPath, ['scripts/generate-icons.mjs', out], { cwd: COMPONENTS, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(committed, readFileSync(out, 'utf8'), 'run pnpm --filter @iroshandezilva/spartan-components icons:components');
  const code = sources(`${COMPONENTS}/src`).filter(f => f !== file).map(f => readFileSync(f, 'utf8')).join('\n');
  const names = [...committed.matchAll(/^export const (\w+)/gm)].map(m => m[1]);
  assert.ok(names.length > 40);
  for (const name of names) assert.match(code, new RegExp(`\\b${name}\\b`), `${name} is not used`);
});

// These draw data, art or an animated mark, not icons. Anything else must come from src/icons/phosphor.ts.
const DRAWN = {
  'templates/banner/sp-banner.ts': 1, // the background art
  'templates/chart-card/sp-chart-card.ts': 2, // the legend keys and the chart
  'templates/onboarding-checklist/sp-onboarding-checklist.ts': 2, // the step circle, and its check that draws itself
  'templates/stat-cards/sp-stat-cards.ts': 1, // the sparkline
};

test('components and templates draw no icon by hand', () => {
  const root = `${COMPONENTS}/src`, found: Record<string, number> = {};
  for (const file of sources(root)) {
    // A Phosphor icon is an <svg> on the 256 unit grid whose only content is a path taken from a value.
    const drawn = [...readFileSync(file, 'utf8').matchAll(/<svg\b[^`]*?viewBox[^`]*/g)].flatMap(m => m[0].split(/(?=<svg\b)/))
      .filter(svg => !/^<svg\b[^>]*viewBox="0 0 256 256"[^>]*><path d="?\$\{[^}]+\}"?(\/>|><\/path>)<\/svg>/.test(svg));
    if (drawn.length) found[relative(root, file).split(sep).join('/')] = drawn.length;
  }
  assert.deepEqual(found, DRAWN);
});

test('the build ships exactly the icons the component styles load', () => {
  const dist = `${COMPONENTS}/dist`;
  assert.deepEqual(relativeTo(`${dist}/components`, svgs(dist, new Set())), Object.keys(SHIPPED).sort());
});

for (const dir of PUBLISHED) {
  test(`${dir} lists no licensed icon package in any dependency field`, () => {
    const fields = Object.entries(manifest(dir)).filter(([field]) => /dependencies/i.test(field));
    assert.ok(fields.length, 'no dependency field was checked');
    for (const [field, value] of fields) assert.doesNotMatch(JSON.stringify(value), LICENSED, `${dir} ${field}`);
  });

  test(`${dir} has the metadata npm shows and ships every file it names`, () => {
    const pkg = manifest(dir);
    assert.ok(pkg.description && pkg.keywords.length && pkg.homepage && pkg.bugs.url);
    assert.deepEqual(pkg.repository, { type: 'git', url: 'git+https://github.com/wearehaux/spartan.git', directory: dir });
    assert.deepEqual(pkg.publishConfig, { access: 'public' });
    assert.match(pkg.name, /^@iroshandezilva\/spartan-/);
    assert.equal(pkg.private, undefined, 'npm refuses to publish a private package');
    assert.equal(pkg.license, 'MIT');
    assert.equal(readFileSync(join(dir, 'LICENSE'), 'utf8'), readFileSync('LICENSE', 'utf8'));
    assert.ok(readFileSync(join(dir, 'README.md'), 'utf8').includes(`npm install ${pkg.name}\n`));
    for (const file of pkg.files) assert.ok(existsSync(join(dir, file)), `${dir}/${file} is missing`);
  });
}

test('nothing in the repository installs the licensed icon package', () => {
  for (const dir of ['.', ...readdirSync('packages').map(name => join('packages', name))]) {
    const file = join(dir, 'package.json');
    if (existsSync(file)) assert.doesNotMatch(readFileSync(file, 'utf8'), LICENSED, file);
  }
  for (const file of ['pnpm-lock.yaml', 'pnpm-workspace.yaml']) assert.doesNotMatch(readFileSync(file, 'utf8'), LICENSED, file);
});

test('the components package ships the Phosphor license', () => {
  assert.ok(manifest(COMPONENTS).files.includes('THIRD_PARTY_NOTICES.md'));
  const notices = readFileSync(`${COMPONENTS}/THIRD_PARTY_NOTICES.md`, 'utf8');
  assert.ok(notices.includes(readFileSync('packages/story-icons/node_modules/@phosphor-icons/core/LICENSE', 'utf8').replace(/\r\n/g, '\n').trim()));
});

test('published source maps contain their sources', () => {
  const dist = `${COMPONENTS}/dist`;
  const maps = readdirSync(dist, { recursive: true, encoding: 'utf8' }).filter(f => f.endsWith('.map'));
  assert.ok(maps.length);
  for (const file of maps) {
    const map = JSON.parse(readFileSync(join(dist, file), 'utf8'));
    assert.ok(map.sources.length && map.sourcesContent?.length === map.sources.length, `${file} points at sources that do not ship`);
  }
});
