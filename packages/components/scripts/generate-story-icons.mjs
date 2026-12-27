// Collects the Phosphor icons (Regular weight, MIT license) into one file for Storybook's Icons panel and stories.
// The output is git-ignored and never part of the published package or dist.
// The Phosphor license is written beside it, and Storybook serves it at licenses/phosphor-icons.txt, because every build contains the icons.
// Usage: node scripts/generate-story-icons.mjs [output file]
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const OUT = process.argv[2] ? pathToFileURL(process.argv[2]) : new URL('../.storybook/generated/icons.json', import.meta.url);
const require = createRequire(import.meta.resolve('@spartan/story-icons/package.json'));
const core = new URL('../', pathToFileURL(require.resolve('@phosphor-icons/core')));
const { icons } = await import(new URL('dist/index.mjs', core));

// Each entry: [name, search words, svg]. Phosphor marks new and updated icons with tags such as *new*, which are not search words.
const entries = icons.map(icon => [
  icon.pascal_name,
  [icon.name, ...icon.tags.filter(tag => !tag.startsWith('*'))].join(', ').toLowerCase(),
  readFileSync(new URL(`assets/regular/${icon.name}.svg`, core), 'utf8').trim(),
]).sort((a, b) => a[0].localeCompare(b[0]));

const licenses = new URL('./licenses/', OUT);
mkdirSync(licenses, { recursive: true });
copyFileSync(fileURLToPath(new URL('LICENSE', core)), new URL('phosphor-icons.txt', licenses));
writeFileSync(OUT, JSON.stringify(entries) + '\n');
console.log(`Wrote ${entries.length} Phosphor icons for Storybook.`);
