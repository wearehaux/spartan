// Renders the licensed Central Icons package (round, outlined, radius 2, stroke 1.5,
// the style the Figma guideline requires) to static SVG markup for Storybook only.
// Output is git-ignored and never part of the published package or dist.
// The licensed package is an optional dependency of the private @spartan/story-icons package, so
// @iroshandezilva/spartan-components never lists it. Without it installed (its preinstall needs CENTRAL_LICENSE_KEY), an empty set is written and the stories fall back to a plain icon.
// Docs site builds (SPARTAN_PUBLIC_BUILD) and hosted builds (Cloudflare sets WORKERS_CI, Vercel sets VERCEL) are public and
// the license forbids sharing the icons publicly, so they always get the empty set, even when the package is installed. check-public-icons.mjs verifies the built Storybook.
// Usage: node scripts/generate-story-icons.mjs [output file]
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const OUT = process.argv[2] ? pathToFileURL(process.argv[2]) : new URL('../.storybook/generated/icons.json', import.meta.url);
const PACKAGE = '@central-icons-react/round-outlined-radius-2-stroke-1.5';
mkdirSync(new URL('./', OUT), { recursive: true });

if (process.env.SPARTAN_PUBLIC_BUILD || process.env.WORKERS_CI || process.env.VERCEL) {
  writeFileSync(OUT, '[]\n');
  console.log('Public build: the licensed icon set is left out. Storybook shows the fallback icon only.');
  process.exit(0);
}

const require = createRequire(import.meta.resolve('@spartan/story-icons/package.json'));
let icons;
try {
  icons = await import(require.resolve(PACKAGE));
} catch {
  writeFileSync(OUT, '[]\n');
  console.warn(`${PACKAGE} is not installed (set CENTRAL_LICENSE_KEY and run pnpm install). Storybook will show the fallback icon only.`);
  process.exit(0);
}

const { createElement } = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

// Each entry: [name, search words, svg]. The vendor's accessible label, such as
// "plus-small, add small", doubles as the search keywords.
const entries = [];
for (const [name, Icon] of Object.entries(icons)) {
  if (!/^Icon[A-Z0-9]/.test(name) || (typeof Icon !== 'object' && typeof Icon !== 'function')) continue;
  // The package also exports every icon as <Name>Default; skip those aliases.
  if (name.endsWith('Default') && name.slice(0, -'Default'.length) in icons) continue;
  const labelled = renderToStaticMarkup(createElement(Icon, { mode: 'raw', ariaHidden: false }));
  const words = (labelled.match(/<title>([^<]*)<\/title>/)?.[1] ?? '').toLowerCase();
  const svg = renderToStaticMarkup(createElement(Icon, { mode: 'raw' })).replace(/ (width|height)="[^"]*"/g, '').replace(/ aria-hidden="true"/, '');
  entries.push([name, words, svg]);
}
entries.sort((a, b) => a[0].localeCompare(b[0]));
writeFileSync(OUT, JSON.stringify(entries) + '\n');
console.log(`Wrote ${entries.length} icons for Storybook.`);
