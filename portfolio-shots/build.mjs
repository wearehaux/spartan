import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import path from 'node:path';
const here = import.meta.dirname;
// The package resolves its SVG masks from import.meta.url; inline them so one bundle works from disk.
const assets = { name: 'svg-assets', setup(b) { b.onLoad({ filter: /packages\/components\/dist\/.*\.js$/ }, a => ({ loader: 'js', contents: readFileSync(a.path, 'utf8').replace(/new URL\('([^']+\.svg)', import\.meta\.url\)\.href/g, (_, f) => JSON.stringify('data:image/svg+xml;base64,' + readFileSync(path.resolve(path.dirname(a.path), f)).toString('base64'))) })); } };
await build({ entryPoints: [path.join(here, 'stage/stage.ts')], bundle: true, format: 'iife', outdir: path.join(here, 'stage/build'), loader: { '.svg': 'dataurl', '.woff2': 'dataurl' }, plugins: [assets], target: 'chrome140', nodePaths: [path.join(here, '../packages/components/node_modules')], logLevel: 'warning', tsconfigRaw: '{"compilerOptions":{"useDefineForClassFields":false}}', logOverride: { 'empty-import-meta': 'silent' }, define: { 'import.meta.url': 'document.baseURI' } });
