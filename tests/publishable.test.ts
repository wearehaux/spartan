import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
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
  'checkbox/assets/check.svg': 'check',
  'checkbox/assets/mixed.svg': 'minus',
  'dropdown-menu/assets/check.svg': 'check',
  'dropdown-menu/assets/chevron-right.svg': 'chevron-right',
  'select/assets/chevron-down.svg': 'chevron-down',
  'select/assets/clear.svg': 'x',
};
const STORY_ONLY = {
  'dropdown-menu/story-icons/plus.svg': 'plus',
  'dropdown-menu/story-icons/settings.svg': 'sliders-vertical',
  'dropdown-menu/story-icons/trash.svg': 'trash',
};

/** The shapes in the text as sorted `name="value"` lists, from Lucide's icon module or from an SVG file. */
const shapes = (text: string) => [
  ...[...text.matchAll(/\["(\w+)", \{ (.*?) \}\]/g)].map(m => [m[1], [...m[2].matchAll(/(\w+): "([^"]*)"/g)]] as const),
  ...[...text.matchAll(/<(path|line|circle|rect|polyline|polygon|ellipse)\b([^>]*)>/g)].map(m => [m[1], [...m[2].matchAll(/([\w-]+)="([^"]*)"/g)]] as const),
].map(([tag, attributes]) => `${tag} ${attributes.filter(a => a[1] !== 'key').map(a => `${a[1]}="${a[2]}"`).sort().join(' ')}`).sort();
const lucide = (name: string) => shapes(readFileSync(`node_modules/lucide-react/dist/esm/icons/${name}.js`, 'utf8'));

test('every SVG in the components package is unchanged Lucide artwork', () => {
  const root = `${COMPONENTS}/src/components`;
  const icons = { ...SHIPPED, ...STORY_ONLY };
  assert.deepEqual(relativeTo(root, svgs(COMPONENTS)), Object.keys(icons).sort());
  for (const [file, name] of Object.entries(icons)) {
    const text = readFileSync(join(root, file), 'utf8');
    assert.doesNotMatch(text, LICENSED, `${file} names Central Icons`);
    assert.ok(lucide(name).length, `Lucide ${name} was not read`);
    assert.deepEqual(shapes(text), lucide(name), `${file} is not Lucide ${name}`);
  }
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

test('the licensed package stays an optional dependency of a private package', () => {
  const pkg = manifest('packages/story-icons');
  assert.equal(pkg.private, true);
  assert.match(Object.keys(pkg.optionalDependencies).join(), LICENSED);
  assert.doesNotMatch(JSON.stringify({ ...pkg.dependencies, ...pkg.devDependencies }), LICENSED);
});

test('the components package ships the Lucide and Feather licenses', () => {
  assert.ok(manifest(COMPONENTS).files.includes('THIRD_PARTY_NOTICES.md'));
  const notices = readFileSync(`${COMPONENTS}/THIRD_PARTY_NOTICES.md`, 'utf8');
  for (const text of ['ISC License', 'Lucide Icons and Contributors', 'The MIT License (MIT)', 'Cole Bemis']) assert.ok(notices.includes(text), text);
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
