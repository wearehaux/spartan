// Real-input checks for sp-stat-cards against the built Storybook: a pointer period switch rolls the numbers,
// a keyboard switch is instant, reduced motion skips the roll, and `animate` plays the entrance once.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright-core';
import type { Server } from 'node:http';
import { launch, openCanvas, setMarkup, startServer } from './harness';
import { prep } from './overlay';

let browser: Browser, server: Server, base: string;
before(async () => { ({ server, base } = await startServer()); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });

const series = (n: number, a: number, b: number) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
const PERIODS = JSON.stringify([
  { value: '7d', label: '7d', comparison: 'vs previous 7 days', metrics: [
    { id: 'revenue', label: 'Revenue', value: 1000, previous: 800, trend: series(7, 100, 160), format: { style: 'currency', currency: 'USD', maximumFractionDigits: 0 } },
    { id: 'users', label: 'Active users', value: 50, previous: 60, trend: series(7, 10, 5) },
  ] },
  { value: '30d', label: '30d', comparison: 'vs previous 30 days', metrics: [
    { id: 'revenue', label: 'Revenue', value: 9000, previous: 8000, trend: series(30, 200, 300), format: { style: 'currency', currency: 'USD', maximumFractionDigits: 0 } },
    { id: 'users', label: 'Active users', value: 450, previous: 400, trend: series(30, 5, 20) },
  ] },
]);

const open = async (attrs = '', reduced = false): Promise<Page> => {
  const page = await openCanvas(browser, base, 'templates-stat-cards--compact');
  await prep(page);
  if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForFunction(() => customElements.get('sp-stat-cards'));
  await setMarkup(page, `<button id="before">Before</button><sp-stat-cards id="s" heading="Overview" ${attrs} periods='${PERIODS}'></sp-stat-cards>`);
  await page.waitForFunction(() => document.getElementById('s')!.shadowRoot!.querySelector('sp-segmented-control')?.shadowRoot?.querySelector('[role="radio"]'));
  await page.evaluate(() => { (window as any).events = []; document.addEventListener('sp-stat-cards-period-change', e => (window as any).events.push((e as CustomEvent).detail)); });
  return page;
};
const values = (page: Page) => page.evaluate(() => [...document.getElementById('s')!.shadowRoot!.querySelectorAll('.value')].map(v => v.textContent!.trim()));
const radio = (page: Page, label: string) => page.locator('#s').locator('sp-segmented-control').locator('[role="radio"]', { hasText: label });

test('a pointer switch rolls the values through intermediate numbers to the new period', async () => {
  const page = await open();
  assert.deepEqual(await values(page), ['$1,000', '50']);
  await radio(page, '30d').click();
  await page.waitForTimeout(120);
  const mid = await values(page);
  const revenue = Number(mid[0].replace(/[$,]/g, ''));
  assert.ok(revenue > 1000 && revenue < 9000, `mid-roll revenue ${mid[0]}`);
  await page.waitForFunction(() => document.getElementById('s')!.shadowRoot!.querySelector('.value')!.textContent === '$9,000');
  assert.deepEqual(await values(page), ['$9,000', '450']);
  assert.deepEqual(await page.evaluate(() => (window as any).events), [{ period: '30d', previous: '7d' }]);
  // The accessible value never rolls.
  assert.equal(await page.evaluate(() => document.getElementById('s')!.shadowRoot!.querySelector('.figure .sr')!.textContent), '$9,000');
  await page.close();
});

test('a switch made with the arrow keys is instant', async () => {
  const page = await open();
  await page.locator('#before').focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => document.getElementById('s')!.getAttribute('period') === '30d');
  // The first frame after the switch already shows the new numbers: no roll.
  await page.evaluate(() => new Promise(requestAnimationFrame));
  assert.deepEqual(await values(page), ['$9,000', '450']);
  await page.close();
});

test('reduced motion swaps the numbers at once', async () => {
  const page = await open('', true);
  await radio(page, '30d').click();
  await page.evaluate(() => new Promise(requestAnimationFrame));
  assert.deepEqual(await values(page), ['$9,000', '450']);
  await page.close();
});

test('animate plays the entrance once: staggered cards, drawn sparklines, values rolling card by card', async () => {
  const page = await open('variant="default" animate');
  const state = await page.evaluate(() => {
    const el = document.getElementById('s')!;
    const items = [...el.shadowRoot!.querySelectorAll('.item')].map(i => getComputedStyle(i));
    const line = getComputedStyle(el.shadowRoot!.querySelector('.spark-line')!);
    return { entering: el.hasAttribute('data-entering'), names: items.map(s => s.animationName), delays: items.map(s => s.animationDelay), line: line.animationName };
  });
  assert.equal(state.entering, true);
  assert.deepEqual(state.names, ['sp-stat-rise', 'sp-stat-rise']);
  assert.deepEqual(state.delays, ['0s', '0.06s']);
  assert.equal(state.line, 'sp-stat-draw');
  // Each value rolls with its own card: the first card counts up while the second is still at zero.
  await page.waitForFunction(() => {
    const v = [...document.getElementById('s')!.shadowRoot!.querySelectorAll('.value')].map(e => e.textContent);
    return v[0] !== '$0' && v[0] !== '$1,000';
  }, undefined, { timeout: 2000 });
  const early = await values(page);
  assert.ok(Number(early[1].replace(/\D/g, '')) <= 50 * 0.6, `second card lags the first: ${early.join(', ')}`);
  await page.waitForFunction(() => !document.getElementById('s')!.hasAttribute('data-entering'), undefined, { timeout: 3000 });
  assert.deepEqual(await values(page), ['$1,000', '50']);
  await page.close();
});

test('the cards stack in a 320px container without horizontal overflow', async () => {
  const page = await open();
  await page.setViewportSize({ width: 320, height: 800 });
  const { scroll, client, columns } = await page.evaluate(() => {
    const el = document.getElementById('s')!; const grid = el.shadowRoot!.querySelector('.grid')!;
    return { scroll: el.scrollWidth, client: el.clientWidth, columns: getComputedStyle(grid).gridTemplateColumns.split(' ').length };
  });
  assert.ok(scroll <= client + 1);
  assert.equal(columns, 1);
  await page.close();
});
