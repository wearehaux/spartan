// Writes stage/icons.json: the full path markup of each Lucide icon used in the stages.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { icons } from 'lucide-react';
import { readFileSync, writeFileSync } from 'node:fs';
const file = new URL('./stage/icons.json', import.meta.url);
const names = [...new Set([...Object.keys(JSON.parse(readFileSync(file, 'utf8'))), 'users-round', 'git-pull-request', 'file-text'])];
const pascal = n => n.split('-').map(s => s[0].toUpperCase() + s.slice(1)).join('');
const out = {};
for (const n of names) { const I = icons[pascal(n)] ?? icons[pascal(n).replace(/(\d)X(\d)/i, '$1x$2')] ?? icons[pascal(n).replace(/(\d)x(\d)/, '$1X$2')]; if (!I) throw new Error('No icon ' + n); out[n] = renderToStaticMarkup(createElement(I)).replace(/^<svg[^>]*>|<\/svg>$/g, ''); if (!out[n]) throw new Error('Empty ' + n); }
writeFileSync(file, JSON.stringify(out, null, 1)); console.log(Object.keys(out).length, 'icons');
