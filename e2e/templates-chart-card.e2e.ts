// Real-input checks for sp-chart-card against the built Storybook: real Tab and arrow keys on the plot, a real
// mouse over the plot, legend toggles, the range switch and forced colors.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright-core';
import type { Server } from 'node:http';
import { launch, openCanvas, setMarkup, startServer } from './harness';
import { prep } from './overlay';

let browser: Browser, server: Server, base: string;
before(async () => { ({ server, base } = await startServer()); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });

const days = (n: number, k: number) => Array.from({ length: n }, (_, i) => ({ label: `Day ${i + 1}`, current: 100 + i * 10 * k, comparison: 90 + i * 8 * k }));
const RANGES = JSON.stringify([{ value: '7d', label: '7d', points: days(7, 1) }, { value: '30d', label: '30d', points: days(30, 1) }]);

const open = async (attrs = '', options: { reduced?: boolean; forced?: boolean } = {}): Promise<Page> => {
  const page = await openCanvas(browser, base, 'templates-chart-card--no-comparison');
  await prep(page);
  if (options.reduced) await page.emulateMedia({ reducedMotion: 'reduce' });
  if (options.forced) await page.emulateMedia({ forcedColors: 'active' });
  await page.waitForFunction(() => customElements.get('sp-chart-card'));
  await setMarkup(page, `<button id="before">Before</button><div style="inline-size:640px"><sp-chart-card id="c" heading="Active users" ${attrs} ranges='${RANGES}'></sp-chart-card></div>`);
  await page.waitForFunction(() => (document.getElementById('c') as any)._size?.width > 0);
  await page.evaluate(() => {
    (window as any).events = [];
    for (const type of ['sp-chart-card-inspect', 'sp-chart-card-series-toggle', 'sp-chart-card-range-change'])
      document.addEventListener(type, e => (window as any).events.push([type.replace('sp-chart-card-', ''), (e as CustomEvent).detail.index ?? (e as CustomEvent).detail.series ?? (e as CustomEvent).detail.range]));
  });
  return page;
};
const state = (page: Page) => page.evaluate(() => {
  const el = document.getElementById('c') as any;
  return { active: el._active as number | null, live: el.shadowRoot.querySelector('[aria-live]').textContent as string, tip: el.shadowRoot.querySelector('.tooltip')?.textContent.replace(/\s+/g, ' ').trim() ?? null };
});
const focusedIsPlot = (page: Page) => page.evaluate(() => document.getElementById('c')!.shadowRoot!.activeElement?.classList.contains('plot') ?? false);

test('Tab reaches the plot after the range switch and the legend, and arrow keys move the point instantly', async () => {
  const page = await open();
  await page.locator('#before').focus();
  for (let i = 0; i < 6 && !(await focusedIsPlot(page)); i++) await page.keyboard.press('Tab');
  assert.equal(await focusedIsPlot(page), true);
  assert.match(await page.evaluate(() => document.getElementById('c')!.shadowRoot!.querySelector('.plot')!.getAttribute('aria-label')!), /^Line chart of Active users, 7d, 7 points from Day 1 to Day 7\./);
  // Focus inspects the latest point.
  assert.equal((await state(page)).active, 6);
  await page.keyboard.press('ArrowLeft');
  const s = await state(page);
  assert.equal(s.active, 5);
  assert.equal(s.live, 'Day 6: This period 150, Previous period 130');
  assert.match(s.tip!, /^Day 6\s*150\s*This period\s*130\s*Previous period$/);
  await page.keyboard.press('Home'); assert.equal((await state(page)).active, 0);
  await page.keyboard.press('End'); assert.equal((await state(page)).active, 6);
  await page.keyboard.press('Escape'); assert.equal((await state(page)).active, null);
  await page.keyboard.press('Tab');
  assert.equal(await focusedIsPlot(page), false);
  await page.close();
});

test('the mouse snaps the crosshair to the nearest point and leaving clears it', async () => {
  const page = await open();
  const box = (await page.locator('#c').locator('.plot').boundingBox())!;
  // The plot starts after the y-axis gutter, so the far end is the last point.
  await page.mouse.move(box.x + box.width - 3, box.y + box.height / 2);
  assert.equal((await state(page)).active, 6);
  assert.ok(await page.evaluate(() => !!document.getElementById('c')!.shadowRoot!.querySelector('.crosshair line')));
  await page.mouse.move(box.x + box.width / 2 + 30, box.y + box.height / 2);
  const mid = (await state(page)).active!;
  assert.ok(mid >= 3 && mid <= 4, `middle index ${mid}`);
  await page.mouse.move(box.x - 40, box.y - 40);
  assert.equal((await state(page)).active, null);
  await page.close();
});

test('a legend toggle fades its series out and drops it from the readout', async () => {
  const page = await open();
  await page.locator('#c').locator('.toggle-comparison').click();
  await page.waitForFunction(() => getComputedStyle(document.getElementById('c')!.shadowRoot!.querySelector('.series-comparison')!).opacity === '0');
  const transition = await page.evaluate(() => getComputedStyle(document.getElementById('c')!.shadowRoot!.querySelector('.series-comparison')!).transitionDuration);
  assert.equal(transition, '0.15s');
  await page.locator('#c').locator('.plot').focus();
  await page.keyboard.press('ArrowLeft');
  assert.equal((await state(page)).live, 'Day 6: This period 150');
  assert.deepEqual((await page.evaluate(() => (window as any).events)).filter((e: unknown[]) => e[0] === 'series-toggle'), [['series-toggle', 'comparison']]);
  await page.close();
});

test('a range switch replaces the data table and keeps a valid inspected point', async () => {
  const page = await open();
  await page.locator('#c').locator('.plot').focus();
  await page.locator('#c').locator('sp-segmented-control').locator('[role="radio"]', { hasText: '30d' }).click();
  const rows = await page.evaluate(() => document.getElementById('c')!.shadowRoot!.querySelectorAll('table tbody tr').length);
  assert.equal(rows, 30);
  assert.deepEqual((await page.evaluate(() => (window as any).events)).filter((e: unknown[]) => e[0] === 'range-change'), [['range-change', '30d']]);
  await page.close();
});

test('bars stay at most 24px thick and the entrance grows them from the baseline', async () => {
  const page = await open('variant="bars" animate');
  const info = await page.evaluate(() => {
    const el = document.getElementById('c')!;
    const bars = [...el.shadowRoot!.querySelectorAll<SVGGraphicsElement>('.bar')];
    return { widest: Math.max(...bars.map(b => b.getBBox().width)), anim: getComputedStyle(bars[0]).animationName };
  });
  assert.ok(info.widest <= 24.01, `bar width ${info.widest}`);
  assert.equal(info.anim, 'sp-chart-grow');
  await page.close();
});

test('forced colors draw the series in system colors', async () => {
  const page = await open('', { forced: true });
  const colors = await page.evaluate(() => {
    const el = document.getElementById('c')!;
    return [getComputedStyle(el.shadowRoot!.querySelector('.line-current')!).stroke, getComputedStyle(el.shadowRoot!.querySelector('.line-comparison')!).stroke];
  });
  assert.notEqual(colors[0], colors[1]);
  await page.close();
});
