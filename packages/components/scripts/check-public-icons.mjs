// Fails when a built Storybook contains the licensed Central Icons set, which may not be shared publicly.
// Runs after every Storybook build and only blocks public builds (docs site, Cloudflare or Vercel), because a local build may hold
// the set for private use. Pass a folder to check it anywhere: node scripts/check-public-icons.mjs <folder>
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// The set has over 2,000 names. A few unrelated identifiers can share the Icon prefix, so allow a handful.
const ALLOWED = 20;
const folder = process.argv[2] ?? (process.env.SPARTAN_PUBLIC_BUILD || process.env.WORKERS_CI || process.env.VERCEL ? fileURLToPath(new URL('../storybook-static', import.meta.url)) : undefined);
if (!folder) process.exit(0);
if (!existsSync(folder)) {
  console.error(`Cannot check for licensed icons: ${folder} does not exist.`);
  process.exit(1);
}

const leaks = [];
for (const file of readdirSync(folder, { recursive: true })) {
  if (!/\.(js|mjs|json|html|map)$/.test(file)) continue;
  const names = new Set(readFileSync(join(folder, file), 'utf8').match(/\bIcon[A-Z][A-Za-z0-9]+/g));
  if (names.size > ALLOWED) leaks.push(`${file} (${names.size} icon names)`);
}
if (leaks.length) {
  console.error(`Licensed Central Icons found in a public Storybook build:\n  ${leaks.join('\n  ')}`);
  process.exit(1);
}
console.log('No licensed icon set in the Storybook build.');
