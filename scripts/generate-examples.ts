/**
 * One example file feeds the docs preview, the code panel and agents: content/examples/<component>/<NN-name>.html.
 * The numeric prefix orders the variants and is dropped from the name. An optional first line
 * `<!-- layout: row | column | block -->` sets how the preview stage lays the example out and is not shown in the code.
 * An optional `<!-- demo ... -->` block scripts the pointer that acts the example out (see lib/preview-demo.ts); it is
 * checked here, so a step that does not parse fails the build, and it is not shown in the code either.
 *
 *   pnpm examples:build   writes lib/examples.generated.json
 *   pnpm examples:build --check   fails when the generated file is stale (used by tests)
 */
import { readdirSync, readFileSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { parseDemo, type DemoStep } from '../lib/preview-demo.ts';

export type Example = { id: string; component: string; name: string; label: string; layout: 'row' | 'column' | 'block'; code: string; demo?: DemoStep[] };

const root = join(import.meta.dirname, '..');
const dir = join(root, 'content/examples');
const out = join(root, 'lib/examples.generated.json');

export function collectExamples(): Example[] {
  const examples: Example[] = [];
  for (const component of readdirSync(dir).sort()) {
    const folder = join(dir, component);
    if (!statSync(folder).isDirectory()) continue;
    for (const file of readdirSync(folder).filter(f => f.endsWith('.html')).sort()) {
      let raw = readFileSync(join(folder, file), 'utf8');
      const demoBlock = raw.match(/<!--\s*demo[ \t]*\n([\s\S]*?)-->[ \t]*\n?/);
      if (demoBlock) raw = raw.replace(demoBlock[0], '');
      const demo = demoBlock ? parseDemo(demoBlock[1], `content/examples/${component}/${file}`) : [];
      const directive = raw.match(/^<!--\s*layout:\s*(row|column|block)\s*-->\s*\n/);
      const name = file.replace(/\.html$/, '').replace(/^\d+-/, '');
      const label = name.replace(/-/g, ' ').replace(/^./, c => c.toUpperCase());
      examples.push({ id: `${component}/${name}`, component, name, label, layout: (directive?.[1] as 'row' | 'column' | 'block') ?? 'row', code: (directive ? raw.slice(directive[0].length) : raw).trim() + '\n', ...(demo.length ? { demo } : {}) });
    }
  }
  return examples;
}

export const renderExamples = () => JSON.stringify(collectExamples(), null, 2) + '\n';

if (import.meta.main ?? process.argv[1]?.endsWith('generate-examples.ts')) {
  const next = renderExamples();
  if (process.argv.includes('--check')) {
    if (!existsSync(out) || readFileSync(out, 'utf8') !== next) { console.error('lib/examples.generated.json is stale. Run pnpm examples:build.'); process.exit(1); }
    console.log('Examples are current.');
  } else {
    writeFileSync(out, next);
    console.log(`Wrote ${collectExamples().length} examples to lib/examples.generated.json`);
  }
}
