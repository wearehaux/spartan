import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';

// Each package must build and publish on its own, so nothing in it may reach a file outside its folder.
const OUTPUT = new Set(['node_modules', 'dist', 'storybook-static', 'generated', 'coverage']);
const SOURCE = /\.(ts|tsx|mts|js|mjs|cjs|json|css|html|mdx)$/;
const walk = (path: string): string[] => readdirSync(path, { withFileTypes: true }).flatMap(e =>
  OUTPUT.has(e.name) ? [] : e.isDirectory() ? walk(join(path, e.name)) : SOURCE.test(e.name) ? [join(path, e.name)] : []);
const topLevel = (dir: string) => readdirSync(dir, { withFileTypes: true }).filter(e => e.isFile() && SOURCE.test(e.name)).map(e => join(dir, e.name));

/** Every relative path in the text, in an import, a URL, a CSS rule or a script, that leaves the package. */
const escapes = (file: string, text: string, root: string) =>
  [...text.matchAll(/(?<![\w./*])\.\.?\/[^\s'"`),;]*/g)].map(m => m[0]).filter(path => {
    const target = resolve(dirname(file), path);
    return target !== root && !target.startsWith(root + sep);
  });
/** Workspace packages the text imports. */
const workspaceImports = (text: string) => [...text.matchAll(/['"](@(?:spartan|iroshandezilva)\/[a-z-]+)/g)].map(m => m[1]);

const packages = {
  'packages/components': ['src', '.storybook', 'scripts'],
  'packages/tokens': ['src', 'scripts'],
};
const filesOf = (dir: string, folders: string[]) => [...topLevel(resolve(dir)), ...folders.flatMap(f => walk(resolve(dir, f)))];

test('the boundary check recognizes every way a file can leave its package', () => {
  const root = resolve('packages/components');
  const file = join(root, 'src/foundations/colors/color-model.ts');
  for (const text of ["import x from '../../../../../tokens/source.json';", "await import('../../../../tokens/src/theme.js')", "new URL('../../../../../public/tokens.css', import.meta.url)", "@import '../../../../tokens/tokens.css';", 'src: url(../../../../fonts/a.woff2)'])
    assert.equal(escapes(file, text, root).length, 1, text);
  assert.deepEqual(escapes(join(root, 'package.json'), '"build": "cp ../../public/tokens.css dist/tokens.css"', root), ['../../public/tokens.css']);
  assert.deepEqual(escapes(file, "import a from '../../theme.js'; import b from './color-palette.js'; export * from '@iroshandezilva/spartan-tokens/theme'; // see ...", root), []);
});

for (const [dir, folders] of Object.entries(packages)) {
  const root = resolve(dir);
  const files = filesOf(dir, folders);

  test(`${dir} has no path that leaves the package`, () => {
    for (const folder of folders) assert.ok(existsSync(join(root, folder)) && walk(join(root, folder)).length, `${dir}/${folder} was not checked`);
    const found = files.flatMap(f => escapes(f, readFileSync(f, 'utf8'), root).map(path => `${relative(root, f)}: ${path}`));
    assert.deepEqual(found, []);
  });

  test(`${dir} declares the workspace packages it imports and ships none that is never published`, () => {
    const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
    for (const f of files) {
      const name = relative(root, f);
      if (name === 'package.json') continue;
      for (const used of workspaceImports(readFileSync(f, 'utf8'))) {
        if (used === pkg.name) continue;
        assert.ok(pkg.dependencies?.[used] ?? pkg.devDependencies?.[used], `${dir}/${name} imports ${used}, which package.json does not declare`);
        // Stories, Foundations, Storybook and scripts stay in the repository. Everything else in src is published.
        const published = name.startsWith(`src${sep}`) && !name.startsWith(join('src', 'foundations')) && !name.endsWith('.stories.ts');
        if (published) assert.ok(pkg.dependencies?.[used], `${dir}/${name} is published but ${used} is not a runtime dependency`);
      }
    }
    assert.equal(pkg.dependencies?.['@spartan/token-tools'], undefined);
  });
}

test('the token tools are never publishable', () => {
  assert.equal(JSON.parse(readFileSync('packages/token-tools/package.json', 'utf8')).private, true);
});
