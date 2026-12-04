// Real keyboard and pointer checks for sp-empty-state against the built Storybook.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright-core';
import type { Server } from 'node:http';
import { launch, openCanvas, setMarkup, startServer } from './harness';

let browser: Browser, server: Server, base: string;
before(async () => { ({ server, base } = await startServer()); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });

const open = async (attrs = '', reducedMotion: 'reduce' | 'no-preference' = 'no-preference'): Promise<Page> => {
  const page = await openCanvas(browser, base, 'templates-empty-state--default');
  page.setDefaultTimeout(8000);
  await page.emulateMedia({ reducedMotion });
  await page.waitForFunction(() => customElements.get('sp-empty-state'));
  await setMarkup(page, `<button id="before">Before</button><sp-empty-state id="e" heading="No projects yet" description="Create one to get started." primary-action="New project" secondary-action="Import" learn-more-href="#docs" ${attrs}></sp-empty-state>`);
  await page.locator('#e').evaluate(async el => { await (el as any).updateComplete; });
  await page.evaluate(() => { (window as any).events = []; document.addEventListener('sp-empty-state-action', e => (window as any).events.push((e as CustomEvent).detail.action)); });
  return page;
};

test('heading, actions and link are exposed; Tab and Enter activate them in order', async () => {
  const p = await open();
  assert.equal(await p.getByRole('heading', { name: 'No projects yet', level: 2 }).count(), 1);
  await p.focus('#before');
  await p.keyboard.press('Tab');
  await p.keyboard.press('Enter');
  await p.keyboard.press('Tab');
  await p.keyboard.press('Enter');
  assert.deepEqual(await p.evaluate(() => (window as any).events), ['secondary', 'primary']);
  await p.keyboard.press('Tab');
  await p.keyboard.press('Enter');
  assert.match(p.url(), /#docs$/);
  await p.close();
});

test('with animate the four pieces stagger 80ms apart and finish within 400ms; without it nothing moves', async () => {
  const p = await open('animate');
  const timing = await p.locator('#e').evaluate(el => [...el.shadowRoot!.querySelectorAll('.piece')].map(n => { const t = n.getAnimations()[0].effect!.getComputedTiming(); return { delay: Number(t.delay), end: Number(t.endTime) }; }));
  assert.deepEqual(timing.map(t => t.delay), [0, 80, 160, 240]);
  assert.ok(Math.max(...timing.map(t => t.end)) <= 400);
  const still = await open();
  assert.ok(await still.locator('#e').evaluate(el => [...el.shadowRoot!.querySelectorAll('.piece')].every(n => n.getAnimations().length === 0)));
  const reduced = await open('animate', 'reduce');
  const names = await reduced.locator('#e').evaluate(el => [...el.shadowRoot!.querySelectorAll('.piece')].map(n => (n.getAnimations()[0] as CSSAnimation).animationName));
  assert.ok(names.every(n => n === 'fade'), names.join());
  await p.close(); await still.close(); await reduced.close();
});

test('kinds, sizes and a narrow card stack the buttons at 320px', async () => {
  const p = await open('kind="error" size="sm"');
  await p.setViewportSize({ width: 320, height: 600 });
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= 320), true);
  const s = await p.locator('#e').evaluate(el => ({ dir: getComputedStyle(el.shadowRoot!.querySelector('.buttons')!).flexDirection, hidden: el.shadowRoot!.querySelector('.illustration')!.getAttribute('aria-hidden') }));
  assert.deepEqual(s, { dir: 'column', hidden: 'true' });
  const link = await p.locator('#e').evaluate(el => el.shadowRoot!.querySelector('.learn-more')!.getBoundingClientRect().height);
  assert.ok(link >= 44);
  await p.close();
});
