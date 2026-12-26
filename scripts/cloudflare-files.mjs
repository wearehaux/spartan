// Writes the Cloudflare redirect and header rules into the exported docs site (out/), after `next build`.
import { access, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import linearDocs from '../lib/linear-docs.json' with { type: 'json' };

// The root opens the docs. Routes that moved to Linear keep working; the docs home ('') is real content.
export const redirects = [
  ['/', '/docs'],
  ...Object.entries(linearDocs).filter(([slug]) => slug !== '').map(([slug, destination]) => [`/docs/${slug}`, destination]),
];

// The docs embed Storybook from the same origin. The search index has no file extension, so its type is set here.
export const headers = {
  '/storybook/*': { 'X-Frame-Options': 'SAMEORIGIN' },
  '/api/search': { 'Content-Type': 'application/json; charset=utf-8' },
  '/_next/static/*': { 'Cache-Control': 'public, max-age=31536000, immutable' },
};

export const redirectsFile = () => redirects.map(([from, to]) => `${from} ${to} 307\n`).join('');
export const headersFile = () =>
  Object.entries(headers).map(([path, rules]) => `${path}\n${Object.entries(rules).map(([name, value]) => `  ${name}: ${value}\n`).join('')}`).join('\n');

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = new URL('../out/', import.meta.url);
  await access(new URL('docs.html', out)).catch(() => {
    console.error('out/docs.html is missing. Run `pnpm docs:build`.');
    process.exit(1);
  });
  await writeFile(new URL('_redirects', out), redirectsFile());
  await writeFile(new URL('_headers', out), headersFile());
  console.log(`Wrote ${redirects.length} redirects and ${Object.keys(headers).length} header rules to out/`);
}
