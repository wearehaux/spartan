import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import linearDocs from '../lib/linear-docs.json' with { type: 'json' };
import nextConfig from '../next.config.mjs';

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
  const redirects = await (nextConfig as { redirects: () => Promise<{ source: string; destination: string }[]> }).redirects();
  for (const [slug, destination] of Object.entries(linearDocs)) {
    if (slug === '') continue;
    assert.deepEqual(redirects.find(r => r.source === `/docs/${slug}`)?.destination, destination, slug);
  }
  assert.equal(redirects.some(r => r.source === '/docs/'), false, 'the docs home is real content');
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
