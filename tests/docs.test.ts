import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import linearDocs from '../lib/linear-docs.json' with { type: 'json' };
import { redirects, redirectsFile, headersFile } from '../scripts/cloudflare-files.mjs';

const root = path.resolve(import.meta.dirname, '..');

async function mdxFiles(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await mdxFiles(full)));
    else if (entry.name.endsWith('.mdx')) out.push(full);
  }
  return out;
}

test('retired project routes still redirect to their Linear documents', async () => {
  for (const [slug, destination] of Object.entries(linearDocs)) {
    if (slug === '') continue;
    assert.equal(redirects.find(([from]) => from === `/docs/${slug}`)?.[1], destination, slug);
    assert.ok(redirectsFile().includes(`/docs/${slug} ${destination} 307\n`), slug);
  }
  assert.equal(redirects.some(([from]) => from === '/docs/' || from === '/docs'), false, 'the docs home is real content');
  assert.ok(redirectsFile().startsWith('/ /docs 307\n'), 'the root opens the docs');
  assert.match(headersFile(), /\/storybook\/\*\n  X-Frame-Options: SAMEORIGIN/);
});

test('every published page has a title and description', async () => {
  for (const file of await mdxFiles(path.join(root, 'content/docs'))) {
    const front = (await readFile(file, 'utf8')).match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '';
    assert.match(front, /^title: .+/m, `${file} needs a title`);
    assert.match(front, /^description: .+/m, `${file} needs a description`);
  }
});

test('published docs reference only Storybook stories that exist in the stories source', async () => {
  const stories = new Set<string>();
  for (const [file, title] of [
    ['packages/components/src/components/button/sp-button.stories.ts', 'components-button'],
    ['packages/components/src/templates/plan-picker/sp-plan-picker.stories.ts', 'templates-plan-picker'],
    ['packages/components/src/templates/profile-menu/sp-profile-menu.stories.ts', 'templates-profile-menu'],
    ['packages/components/src/templates/invoice-list/sp-invoice-list.stories.ts', 'templates-invoice-list'],
    ['packages/components/src/templates/stat-cards/sp-stat-cards.stories.ts', 'templates-stat-cards'],
    ['packages/components/src/templates/chart-card/sp-chart-card.stories.ts', 'templates-chart-card'],
    ['packages/components/src/templates/usage-limit/sp-usage-limit.stories.ts', 'templates-usage-limit'],
    ['packages/components/src/templates/notifications/sp-notifications.stories.ts', 'templates-notifications'],
    ['packages/components/src/templates/comments/sp-comments.stories.ts', 'templates-comments'],
    ['packages/components/src/templates/activity-feed/sp-activity-feed.stories.ts', 'templates-activity-feed'],
    ['packages/components/src/templates/onboarding-checklist/sp-onboarding-checklist.stories.ts', 'templates-onboarding-checklist'],
    ['packages/components/src/templates/search-input/sp-search-input.stories.ts', 'templates-search-input'],
    ['packages/components/src/templates/banner/sp-banner.stories.ts', 'templates-banner'],
    ['packages/components/src/templates/empty-state/sp-empty-state.stories.ts', 'templates-empty-state'],
    ['packages/components/src/components/icon-button/sp-icon-button.stories.ts', 'components-icon-button'],
    ['packages/components/src/components/input/sp-input.stories.ts', 'components-input'],
    ['packages/components/src/components/textarea/sp-textarea.stories.ts', 'components-textarea'],
    ['packages/components/src/components/checkbox/sp-checkbox.stories.ts', 'components-checkbox'],
    ['packages/components/src/components/radio-group/sp-radio-group.stories.ts', 'components-radio-group'],
    ['packages/components/src/components/switch/sp-switch.stories.ts', 'components-switch'],
    ['packages/components/src/components/select/sp-select.stories.ts', 'components-select'],
    ['packages/components/src/components/dropdown-menu/sp-dropdown-menu.stories.ts', 'components-dropdown-menu'],
    ['packages/components/src/components/badge/sp-badge.stories.ts', 'components-badge'],
    ['packages/components/src/components/avatar/sp-avatar.stories.ts', 'components-avatar'],
    ['packages/components/src/components/skeleton/sp-skeleton.stories.ts', 'components-skeleton'],
    ['packages/components/src/components/spinner/sp-spinner.stories.ts', 'components-spinner'],
    ['packages/components/src/components/kbd/sp-kbd.stories.ts', 'components-kbd'],
    ['packages/components/src/components/separator/sp-separator.stories.ts', 'components-separator'],
    ['packages/components/src/components/tabs/sp-tabs.stories.ts', 'components-tabs'],
    ['packages/components/src/components/segmented-control/sp-segmented-control.stories.ts', 'components-segmented-control'],
    ['packages/components/src/components/toggle/sp-toggle.stories.ts', 'components-toggle'],
    ['packages/components/src/components/slider/sp-slider.stories.ts', 'components-slider'],
    ['packages/components/src/components/accordion/sp-accordion.stories.ts', 'components-accordion'],
    ['packages/components/src/components/alert/sp-alert.stories.ts', 'components-alert'],
    ['packages/components/src/components/tooltip/sp-tooltip.stories.ts', 'components-tooltip'],
    ['packages/components/src/components/popover/sp-popover.stories.ts', 'components-popover'],
    ['packages/components/src/components/dialog/sp-dialog.stories.ts', 'components-dialog'],
    ['packages/components/src/components/drawer/sp-drawer.stories.ts', 'components-drawer'],
    ['packages/components/src/components/toast/sp-toast.stories.ts', 'components-toast'],
    ['packages/components/src/components/hover-card/sp-hover-card.stories.ts', 'components-hover-card'],
    ['packages/components/src/components/card/sp-card.stories.ts', 'components-card'],
    ['packages/components/src/components/breadcrumb/sp-breadcrumb.stories.ts', 'components-breadcrumb'],
    ['packages/components/src/components/pagination/sp-pagination.stories.ts', 'components-pagination'],
    ['packages/components/src/components/progress/sp-progress.stories.ts', 'components-progress'],
    ['packages/components/src/components/meter/sp-meter.stories.ts', 'components-meter'],
    ['packages/components/src/components/stepper/sp-stepper.stories.ts', 'components-stepper'],
    ['packages/components/src/components/combobox/sp-combobox.stories.ts', 'components-combobox'],
    ['packages/components/src/components/calendar/sp-calendar.stories.ts', 'components-calendar'],
    ['packages/components/src/components/date-picker/sp-date-picker.stories.ts', 'components-date-picker'],
    ['packages/components/src/components/file-upload/sp-file-upload.stories.ts', 'components-file-upload'],
    ['packages/components/src/components/field/sp-field.stories.ts', 'components-field'],
    ['packages/components/src/components/form-layout/sp-form-layout.stories.ts', 'components-form-layout'],
    ['packages/components/src/components/empty/sp-empty.stories.ts', 'components-empty'],
    ['packages/components/src/components/avatar-group/sp-avatar-group.stories.ts', 'components-avatar-group'],
    ['packages/components/src/foundations/theme-contract/theme-contract.stories.ts', 'foundations-theme-contract'],
  ]) {
    for (const [, name] of (await readFile(path.join(root, file), 'utf8')).matchAll(/^export const (\w+): Story/gm)) {
      stories.add(`${title}--${name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()}`);
    }
  }
  for (const file of await mdxFiles(path.join(root, 'content/docs'))) {
    for (const [, id] of (await readFile(file, 'utf8')).matchAll(/(?:story|StorybookLink story)="([^"]+)"/g)) {
      assert.ok(stories.has(id), `${path.relative(root, file)} embeds unknown story ${id}`);
    }
  }
});

test('docs do not use em dashes', async () => {
  for (const file of await mdxFiles(path.join(root, 'content/docs'))) {
    assert.ok(!(await readFile(file, 'utf8')).includes(String.fromCharCode(0x2014)), `${file} contains an em dash`);
  }
});

test('component previews: generated examples are current, use only defined elements, and every preview has examples', async () => {
  const { renderExamples, collectExamples } = await import('../scripts/generate-examples.ts');
  assert.equal(await readFile(path.join(root, 'lib/examples.generated.json'), 'utf8'), renderExamples(), 'run pnpm examples:build');
  const componentsDir = path.join(root, 'packages/components/src/components');
  const defined = new Set<string>();
  const templatesDir = path.join(root, 'packages/components/src/templates');
  for (const dir of [...(await readdir(componentsDir)).map(d => path.join(componentsDir, d)), ...(await readdir(templatesDir)).map(d => path.join(templatesDir, d))]) {
    const define = await readFile(path.join(dir, 'define.ts'), 'utf8').catch(() => '');
    for (const m of define.matchAll(/(?:define\(|\[)'(sp-[a-z-]+)'/g)) defined.add(m[1]);
  }
  const examples = collectExamples();
  for (const e of examples) {
    for (const [, tag] of e.code.matchAll(/<(sp-[a-z-]+)/g)) assert.ok(defined.has(tag), `${e.id} uses <${tag}>, which no define.ts registers`);
    assert.doesNotMatch(e.code, /—/, `${e.id} has an em dash`);
  }
  const ids = new Set(examples.map(e => e.id));
  const components = new Set(examples.map(e => e.component));
  for (const file of await mdxFiles(path.join(root, 'content/docs'))) {
    const mdx = await readFile(file, 'utf8');
    for (const m of mdx.matchAll(/<ComponentPreview\b([^>]*)\/>/g)) {
      const component = m[1].match(/component="([^"]+)"/)?.[1];
      const example = m[1].match(/example="([^"]+)"/)?.[1];
      assert.ok(component || example, `${file}: ComponentPreview needs component or example`);
      if (component) assert.ok(components.has(component), `${file}: no examples for ${component}`);
      if (example) assert.ok(ids.has(example), `${file}: no example ${example}`);
    }
  }
});

test('playground controls and the documented properties match the component source', async () => {
  const { playgrounds, LABEL } = await import('../lib/playgrounds.ts');
  const components = path.join(root, 'packages/components/src/components');
  const shared = await readFile(path.join(components, 'shared/sp-action-base.ts'), 'utf8');
  for (const [name, spec] of Object.entries(playgrounds)) {
    const own = await readFile(path.join(components, name, `${spec.tag}.ts`), 'utf8');
    const source = own.includes('sp-action-base') ? `${own}\n${shared}` : own;
    const typeOf = (prop: string) => source.match(new RegExp(`declare ${prop}\\??: ([^;]+);`))?.[1];
    const defaultOf = (prop: string) => source.match(new RegExp(`this\\.${prop} = '?([^';]*)'?;`))?.[1];
    const valuesOf = (type = '') => [...(type.includes("'") ? type : (source.match(new RegExp(`type ${type} =([^;]+);`))?.[1] ?? '')).matchAll(/'([^']+)'/g)].map(m => m[1]).sort();
    for (const control of spec.groups.flatMap(g => g.controls)) {
      if (control.kind === 'icon') assert.match(source, new RegExp(`@slot ${control.slot} `), `${name} has no slot ${control.slot}`);
      if (!('prop' in control) || control.prop === LABEL) continue;
      assert.ok(typeOf(control.prop), `${name} has no property ${control.prop}`);
      if (control.kind === 'switch') assert.equal(typeOf(control.prop), 'boolean', control.prop);
      else assert.equal(control.default, defaultOf(control.prop), `${name} ${control.prop} default`);
      if (control.kind === 'select' || control.kind === 'choice') assert.deepEqual(control.options.map(o => o.value).sort(), valuesOf(typeOf(control.prop)), `${name} ${control.prop} values`);
    }
    const page = await readFile(path.join(root, `content/docs/components/${name}/code.mdx`), 'utf8');
    const documented = page.match(/label="Properties"[\s\S]*?\/>/)?.[0] ?? '';
    const declared = [...new Set([...source.matchAll(/^  declare (\w+)\??:/gm)].map(m => m[1]))].sort();
    assert.deepEqual([...documented.matchAll(/name: '(\w+)'/g)].map(m => m[1]).sort(), declared, `${name} documented properties`);
  }
});

test('the docs home counts match the code', async () => {
  // The page counts component pages; every component folder must have one, and no page may describe a missing one.
  const names = async (dir: string) => (await readdir(path.join(root, dir), { withFileTypes: true })).filter(e => e.isDirectory() || e.name.endsWith('.mdx')).map(e => e.name.replace('.mdx', '')).filter(n => !['index', 'shared'].includes(n)).sort();
  assert.deepEqual(await names('content/docs/components'), await names('packages/components/src/components'));
  const home = await readFile(path.join(root, 'content/docs/index.mdx'), 'utf8');
  for (const fact of ['components', 'version']) assert.ok(home.includes(`<Fact of="${fact}" />`), fact);
});
