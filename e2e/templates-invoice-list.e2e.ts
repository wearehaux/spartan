// Real keyboard and pointer checks for sp-invoice-list against the built Storybook: Tab order through the filter and
// the download buttons, the tooltip on hover and focus, Enter on a download, a keyboard filter change (instant),
// a pointer filter change (fade), the staggered entrance, the empty and loading states, and the stacked layout in
// a 320 px container.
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

const INVOICES = JSON.stringify([
  { id: 'a', number: 'INV-2051', date: '2026-11-01', amount: 590, status: 'overdue' },
  { id: 'b', number: 'INV-1045', date: '2026-10-01', amount: 228, status: 'paid' },
  { id: 'c', number: 'INV-1044', date: '2026-09-01', amount: 196.5, status: 'paid' },
  { id: 'd', number: 'INV-1043', date: '2026-08-01', amount: 196.5, status: 'refunded' },
]);
const LIST = (attrs = '') => `<button id="before">Before</button><sp-invoice-list id="l" invoices='${INVOICES}' ${attrs}></sp-invoice-list>`;

const open = async (markup: string, reducedMotion: 'reduce' | 'no-preference' = 'no-preference'): Promise<Page> => {
  const page = await openCanvas(browser, base, 'templates-invoice-list--default');
  await page.emulateMedia({ reducedMotion });
  await prep(page);
  await setMarkup(page, markup);
  await page.waitForFunction(() => !!document.getElementById('l')?.shadowRoot?.querySelector('sp-select')?.shadowRoot?.querySelector('.control'));
  await page.evaluate(() => {
    (window as any).events = []; (window as any).refresh = false;
    for (const type of ['sp-invoice-list-download', 'sp-invoice-list-filter-change'])
      document.addEventListener(type, e => { const d = (e as CustomEvent).detail; (window as any).events.push(`${type.replace('sp-invoice-list-', '')}:${d.invoice?.id ?? d.filter}`); });
    new MutationObserver(() => { if (document.getElementById('l')!.hasAttribute('data-refresh')) (window as any).refresh = true; }).observe(document.getElementById('l')!, { attributes: true });
  });
  return page;
};
const events = (page: Page) => page.evaluate(() => (window as any).events as string[]);
const rowCount = (page: Page) => page.evaluate(() => document.getElementById('l')!.shadowRoot!.querySelectorAll('.body .row').length);

test('Tab visits the filter then each download button; Enter downloads; the tooltip shows on focus', async () => {
  const page = await open(LIST());
  await page.locator('#before').focus();
  await page.keyboard.press('Tab');
  assert.equal((await focusLeaf(page)).role, 'combobox');
  await page.keyboard.press('Tab');
  assert.deepEqual(await focusLeaf(page), { tag: 'button', role: '', name: 'Download invoice INV-2051', id: '' });
  await page.waitForFunction(() => document.getElementById('l')!.shadowRoot!.querySelector('sp-tooltip')!.open);
  assert.equal(await page.locator('#l sp-tooltip').first().getAttribute('content'), 'Download PDF');
  await page.keyboard.press('Tab');
  assert.equal((await focusLeaf(page)).name, 'Download invoice INV-1045');
  await page.keyboard.press('Enter');
  assert.deepEqual(await events(page), ['download:b']);
  await page.close();
});

test('a keyboard filter change narrows the rows at once; a pointer change fades them in', async () => {
  const page = await open(LIST());
  await page.locator('#l sp-select').evaluate(el => (el as any).trigger.focus());
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => (document.getElementById('l')!.shadowRoot!.querySelector('sp-select') as any).open);
  for (let i = 0; i < 6 && !/Paid/.test(await page.evaluate(() => { const s = document.getElementById('l')!.shadowRoot!.querySelector('sp-select')!.shadowRoot!; const id = s.querySelector('[aria-activedescendant]')?.getAttribute('aria-activedescendant'); return id ? s.getElementById(id)?.textContent ?? '' : ''; })); i++) await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => (document.getElementById('l') as any).filter === 'paid');
  assert.equal(await rowCount(page), 2);
  assert.equal(await page.evaluate(() => (window as any).refresh), false, 'keyboard changes are instant');
  await page.locator('#l sp-select').evaluate(el => (el as any).trigger.click());
  await page.waitForFunction(() => (document.getElementById('l')!.shadowRoot!.querySelector('sp-select') as any).open);
  await page.locator('#l sp-select ui-select-item[value="all"]').click();
  await page.waitForFunction(() => (document.getElementById('l') as any).filter === 'all');
  assert.equal(await rowCount(page), 4);
  assert.equal(await page.evaluate(() => (window as any).refresh), true);
  assert.deepEqual(await events(page), ['filter-change:paid', 'filter-change:all']);
  await page.close();
});

test('animate staggers the rows by 40 ms; reduced motion only fades', async () => {
  let page = await open(LIST('animate'));
  assert.deepEqual(await page.evaluate(() => [...document.getElementById('l')!.shadowRoot!.querySelectorAll('.body .row')].map(r => `${getComputedStyle(r).animationName} ${getComputedStyle(r).animationDelay}`)),
    ['sp-invoice-in 0s', 'sp-invoice-in 0.04s', 'sp-invoice-in 0.08s', 'sp-invoice-in 0.12s']);
  await page.close();
  page = await open(LIST('animate'), 'reduce');
  assert.deepEqual(await page.evaluate(() => [...new Set([...document.getElementById('l')!.shadowRoot!.querySelectorAll('.body .row')].map(r => `${getComputedStyle(r).animationName} ${getComputedStyle(r).animationDelay}`))]), ['sp-invoice-fade 0s']);
  await page.close();
});

test('loading, empty, overdue notice and the 320 px stacked layout', async () => {
  const page = await open(`<div style="inline-size:320px">${LIST('loading')}</div>`);
  assert.equal(await page.locator('#l [role=table]').getAttribute('aria-busy'), 'true');
  assert.ok(await page.locator('#l sp-skeleton').count() > 0);
  await page.locator('#l').evaluate(async el => { (el as any).loading = false; await (el as any).updateComplete; });
  const info = await page.evaluate(() => {
    const el = document.getElementById('l')!, root = el.shadowRoot!, row = root.querySelector('.body .row')!;
    const head = root.querySelector('.head')!.getBoundingClientRect();
    return { fits: el.scrollWidth <= 320, areas: getComputedStyle(row).gridTemplateAreas, headHidden: head.width <= 2, notice: [root.querySelector('sp-alert [slot=title]')!.textContent, [...root.querySelector('sp-alert')!.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('')].join(' | ') };
  });
  assert.deepEqual(info, { fits: true, areas: '"number amount action" "date status action"', headHidden: true, notice: '1 invoice is overdue | Pay $590.00 to keep your workspace active.' });
  await page.locator('#l').evaluate(async el => { (el as any).invoices = []; await (el as any).updateComplete; });
  assert.equal(await page.locator('#l .empty-title').textContent(), 'No invoices yet');
  await page.close();
});
