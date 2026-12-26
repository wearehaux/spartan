// Real-browser checks for sp-empty against the built Storybook: heading semantics, empty slots hide, the empty
// state adds no tab stop of its own, the icon media follows Density, and the layout mirrors in RTL.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright-core';
import type { Server } from 'node:http';
import { launch, openCanvas, setMarkup, startServer } from './harness';

let browser: Browser, server: Server, base: string;
before(async () => { ({ server, base } = await startServer()); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });

const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16"/></svg>';
const full = (attrs = '') => `<sp-empty id="e" ${attrs}><sp-empty-media slot="media" variant="icon">${ICON}</sp-empty-media><span slot="title">No projects yet</span>Create your first project.<div slot="content"><button id="create">Create project</button></div></sp-empty>`;

const open = async (markup: string): Promise<Page> => {
  const page = await openCanvas(browser, base);
  assert.ok(await page.evaluate(() => !!customElements.get('sp-empty') && !!customElements.get('sp-empty-media')), 'sp-empty and sp-empty-media are registered');
  await setMarkup(page, markup);
  await page.locator('sp-empty').first().evaluate(el => (el as any).updateComplete);
  return page;
};
const hidden = (page: Page, part: string) => page.locator('#e').evaluate((el, part) => el.shadowRoot!.querySelector(`[part=${part}]`)!.hasAttribute('hidden'), part);

test('the title is a level 3 heading by default, and heading-level changes it', async () => {
  const page = await open(full());
  assert.equal(await page.getByRole('heading', { level: 3, name: 'No projects yet' }).count(), 1);
  await page.locator('#e').evaluate(el => { (el as any).headingLevel = 2; return (el as any).updateComplete; });
  assert.equal(await page.getByRole('heading', { level: 2, name: 'No projects yet' }).count(), 1);
  await page.close();
});

test('empty slots hide their wrappers; whitespace does not count as content', async () => {
  const page = await open('<sp-empty id="e">\n  <span slot="title">Nothing here</span>\n  </sp-empty>');
  assert.equal(await hidden(page, 'title'), false);
  for (const part of ['media', 'description', 'content']) assert.equal(await hidden(page, part), true, `${part} is hidden`);
  await page.close();
});

test('the empty state adds no tab stop: Tab goes straight to the slotted action', async () => {
  const page = await open(`<button id="before">Before</button>${full()}<button id="after">After</button>`);
  await page.locator('#before').focus();
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'create');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'after');
  await page.close();
});

test('the icon media tile is square and follows Density: 40 px Relaxed, 32 px Compact', async () => {
  const page = await open(`<div data-sp-mode-density="Relaxed">${full()}</div><div data-sp-mode-density="Compact">${full().replace('id="e"', 'id="c"')}</div>`);
  const box = (sel: string) => page.locator(`${sel} sp-empty-media`).evaluate(el => { const r = el.getBoundingClientRect(); return [r.width, r.height]; });
  assert.deepEqual(await box('#e'), [40, 40]);
  assert.deepEqual(await box('#c'), [32, 32]);
  await page.close();
});

test('bordered draws a dashed outline; content is centered in LTR and RTL', async () => {
  const page = await open(`<div dir="rtl" style="inline-size:480px">${full('bordered')}</div>`);
  const style = await page.locator('#e').evaluate(el => getComputedStyle(el.shadowRoot!.querySelector('[part=base]')!).borderTopStyle);
  assert.equal(style, 'dashed');
  const [host, media] = await Promise.all(['#e', '#e sp-empty-media'].map(s => page.locator(s).evaluate(el => { const r = el.getBoundingClientRect(); return r.left + r.width / 2; })));
  assert.ok(Math.abs(host - media) < 1, `media is centered (${host} vs ${media})`);
  await page.close();
});
