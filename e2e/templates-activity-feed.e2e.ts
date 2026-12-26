// Real-input checks for sp-activity-feed against the built Storybook: localized day groups, the segmented filter
// with real arrow keys (instant) and a pointer (cross-fade), Load more with Enter, live push(), and the
// connector line between events of one day.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright-core';
import type { Server } from 'node:http';
import { launch, openCanvas, setMarkup, startServer } from './harness';
import { focusLeaf } from './keys';
import { prep } from './overlay';

let browser: Browser, server: Server, base: string;
before(async () => { ({ server, base } = await startServer()); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });

const ITEMS = JSON.stringify([
  { id: 'a1', time: '-1h', icon: 'comment', text: '**Maya Chen** commented on **Q3 roadmap**' },
  { id: 'a2', time: '-2h', icon: 'status', text: '**Jonas Weber** moved **Invoice export** to **Done**' },
  { id: 'a3', time: '-1d', icon: 'comment', text: '**Ana Souza** replied on **Onboarding**' },
  { id: 'a4', time: '-3d', icon: 'create', text: '**Sam Okafor** created **Annual plan**' },
]);

const open = async (attrs = ''): Promise<Page> => {
  const page = await openCanvas(browser, base, 'templates-activity-feed--empty');
  await prep(page);
  await page.waitForFunction(() => customElements.get('sp-activity-feed'));
  await setMarkup(page, `<button id="before">Before</button><div style="inline-size:520px"><sp-activity-feed id="f" ${attrs} items='${ITEMS}'></sp-activity-feed></div>`);
  // Noon today, so -1h and -2h stay on today whenever the test runs.
  await page.locator('#f').evaluate(async (el: any) => { const d = new Date(); d.setHours(12, 0, 0, 0); el.now = d.getTime(); await el.updateComplete; });
  await page.evaluate(() => {
    (window as any).events = [];
    for (const type of ['sp-activity-feed-load-more', 'sp-activity-feed-filter-change'])
      document.addEventListener(type, e => (window as any).events.push(type + ':' + JSON.stringify((e as CustomEvent).detail ?? null)));
  });
  return page;
};
const ids = (page: Page) => page.locator('#f').evaluate(el => [...el.shadowRoot!.querySelectorAll<HTMLElement>('.event')].map(e => e.dataset.id));
const days = (page: Page) => page.locator('#f').evaluate(el => [...el.shadowRoot!.querySelectorAll('.day')].map(d => d.textContent));
const events = (page: Page) => page.evaluate(() => (window as any).events as string[]);

test('events group under localized day headings, with bold entities and a connector between same-day events', async () => {
  const page = await open('locale="de"');
  const labels = await days(page);
  assert.deepEqual(labels.slice(0, 2), ['Heute', 'Gestern']);
  assert.equal(labels.length, 3);
  const strong = await page.locator('#f').evaluate(el => [...el.shadowRoot!.querySelectorAll('[data-id="a2"] strong')].map(s => s.textContent));
  assert.deepEqual(strong, ['Jonas Weber', 'Invoice export', 'Done']);
  const lines = await page.locator('#f').evaluate(el => [...el.shadowRoot!.querySelectorAll<HTMLElement>('.event')].map(e => `${e.dataset.id}:${getComputedStyle(e, '::before').content !== 'none'}`));
  assert.deepEqual(lines, ['a1:true', 'a2:false', 'a3:false', 'a4:false']);
  await page.close();
});

test('arrow keys change the filter at once; a pointer choice cross-fades the list', async () => {
  const page = await open('filters');
  await page.waitForFunction(() => !!document.getElementById('f')!.shadowRoot!.querySelector('sp-segmented-control')!.shadowRoot?.querySelector('[part~="item"]'));
  await page.locator('#before').focus();
  await page.keyboard.press('Tab');
  assert.equal((await focusLeaf(page)).name.includes('All'), true);
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => (document.getElementById('f') as any).filter === 'comment');
  assert.deepEqual(await ids(page), ['a1', 'a3']);
  assert.equal(await page.locator('#f').evaluate(el => el.hasAttribute('data-filtering')), false);
  const changes = await page.locator('#f').evaluateHandle(el => el.shadowRoot!.querySelector('sp-segmented-control')!.shadowRoot!.querySelectorAll('[part~="item"]')[2]);
  await changes.asElement()!.click();
  await page.waitForFunction(() => (document.getElementById('f') as any).filter === 'change');
  assert.equal(await page.locator('#f').evaluate(el => el.hasAttribute('data-filtering')), true);
  assert.deepEqual(await ids(page), ['a2', 'a4']);
  assert.deepEqual(await events(page), ['sp-activity-feed-filter-change:{"filter":"comment"}', 'sp-activity-feed-filter-change:{"filter":"change"}']);
  await page.close();
});

test('Enter on Load more asks for a page, shows loading, and appendItems() fades the page in', async () => {
  const page = await open('has-more');
  const more = await page.locator('#f').evaluateHandle(el => el.shadowRoot!.querySelector('.more'));
  await more.asElement()!.focus();
  await page.keyboard.press('Enter');
  assert.deepEqual(await events(page), ['sp-activity-feed-load-more:null']);
  assert.equal(await page.locator('#f').evaluate((el: any) => el.loading), true);
  await page.locator('#f').evaluate((el: any) => el.appendItems([{ id: 'o1', time: '-6d', icon: 'edit', text: '**Hana Kim** renamed **Usage**' }]));
  const row = await page.locator('#f').evaluate((el: any) => ({ loading: el.loading, appended: el.shadowRoot.querySelector('[data-id="o1"]').hasAttribute('data-appended'), anim: getComputedStyle(el.shadowRoot.querySelector('[data-id="o1"]')).animationName }));
  assert.deepEqual(row, { loading: false, appended: true, anim: 'rise' });
  await page.waitForFunction(() => document.getElementById('f')!.shadowRoot!.querySelector('[role="status"]')!.textContent === '1 older event loaded.');
  await page.close();
});

test('push() opens a live event at the top of Today and announces its sentence', async () => {
  const page = await open();
  await page.locator('#f').evaluate((el: any) => el.push({ id: 'live', time: el.now, icon: 'edit', text: '**Alex Rivera** changed **Q3 roadmap**' }));
  assert.equal((await ids(page))[0], 'live');
  assert.equal(await page.locator('#f').evaluate(el => getComputedStyle(el.shadowRoot!.querySelector('[data-id="live"]')!).animationName), 'open');
  await page.waitForFunction(() => document.getElementById('f')!.shadowRoot!.querySelector('[role="status"]')!.textContent === 'Alex Rivera changed Q3 roadmap');
  await page.close();
});
