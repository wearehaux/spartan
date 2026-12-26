// Real-keyboard and real-mouse checks for sp-pagination against the built Storybook. ui-sdk owns the controls and
// they render in this component's shadow root; story tests use synthetic events and cannot Tab into it, so the tab
// order, Enter and Space, the disabled ends and the auto-compact layout are proven here with Playwright input.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright-core';
import type { Server } from 'node:http';
import { launch, openCanvas, setAttrs, setMarkup, startServer } from './harness';
import { focusLeaf } from './keys';
import { buttonRadius, prep, STYLES } from './overlay';

let browser: Browser, server: Server, base: string;
before(async () => { ({ server, base } = await startServer()); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });

const pager = async (attrs = 'count="10" page="5"', width = '640px'): Promise<Page> => {
  const page = await openCanvas(browser, base);
  await prep(page);
  await page.addStyleTag({ content: 'body{margin:0}' });
  await setMarkup(page, `<button id="before">Before</button><sp-pagination id="p" ${attrs} style="display:block;inline-size:${width}"></sp-pagination><button id="after">After</button>`);
  await page.locator('#p').evaluate(el => (el as any).updateComplete);
  // ui-sdk adds the page entries in a microtask, so wait for them.
  await page.waitForFunction(() => document.querySelector('#p')!.shadowRoot!.querySelectorAll('ui-pagination-item').length > 3);
  await page.locator('#p').evaluate(el => { (el as any).log = []; el.addEventListener('sp-page-change', e => { const d = (e as CustomEvent).detail; (el as any).log.push(`${d.page}:${d.reason}:${d.source}`); }); });
  return page;
};
const log = (page: Page) => page.locator('#p').evaluate(el => (el as any).log as string[]);
const current = (page: Page) => page.locator('#p').evaluate(el => el.shadowRoot!.querySelector('[aria-current=page]:is(button, a)')?.textContent?.trim() ?? '');
const name = async (page: Page) => (await focusLeaf(page)).name;
const tabs = async (page: Page, n: number, key = 'Tab') => { const seen: string[] = []; for (let i = 0; i < n; i++) { await page.keyboard.press(key); seen.push(await name(page)); } return seen; };
const settle = (page: Page, page_: number) => page.waitForFunction(n => (document.querySelector('#p') as any).page === n, page_);
const control = (page: Page, label: string, role: 'button' | 'link' = 'button') => page.locator('#p').getByRole(role, { name: label, exact: true });
const hash = (page: Page) => page.evaluate(() => location.hash);

test('every page and step is a tab stop in order, gaps are not; Shift+Tab walks back; the current page has aria-current', async () => {
  const page = await pager();
  await page.locator('#before').focus();
  assert.deepEqual(await tabs(page, 8), ['Previous page', '1', '4', '5', '6', '10', 'Next page', 'After']);
  assert.deepEqual(await tabs(page, 3, 'Shift+Tab'), ['Next page', '10', '6']);
  assert.equal(await current(page), '5');
  assert.match(await page.locator('#p').ariaSnapshot(), /navigation "Pagination"/);
  assert.equal(await page.locator('#p').evaluate(el => el.shadowRoot!.querySelector('ui-pagination-ellipsis')!.closest('li, ui-pagination-item')!.querySelectorAll('button, a').length), 0, 'a gap holds no control');
  await page.close();
});

test('the disabled ends stay focusable (aria-disabled, not removed from the tab order) and do nothing on Enter or Space', async () => {
  const page = await pager('count="3" page="1"');
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  assert.equal(await name(page), 'Previous page', 'Tab lands on the disabled Previous');
  assert.equal(await page.evaluate(() => { let e: any = document.activeElement; while (e.shadowRoot?.activeElement) e = e.shadowRoot.activeElement; return e.getAttribute('aria-disabled'); }), 'true');
  await page.keyboard.press('Enter'); await page.keyboard.press('Space');
  assert.deepEqual(await log(page), []); assert.equal(await current(page), '1');
  await page.locator('#p').evaluate(el => ((el as any).page = 3)); await settle(page, 3);
  await control(page, 'Next page').focus(); await page.keyboard.press('Enter'); await page.keyboard.press('Space');
  assert.deepEqual(await log(page), [], 'Next at the last page does nothing');
  await page.locator('#p').evaluate(el => ((el as any).disabled = true));
  await control(page, '2').focus(); await page.keyboard.press('Enter');
  assert.deepEqual(await log(page), [], 'a disabled pagination changes nothing');
  assert.equal(await name(page), '2', 'and focus stays where it was');
  await page.close();
});

test('Enter and Space on a page, Next and Previous change the page and fire sp-page-change with the reason; setting page fires nothing', async () => {
  const page = await pager();
  await control(page, '6').focus(); await page.keyboard.press('Enter');
  assert.equal(await current(page), '6');
  await control(page, 'Next page').focus(); await page.keyboard.press('Space');
  assert.equal(await current(page), '7');
  await control(page, 'Previous page').focus(); await page.keyboard.press('Enter');
  await control(page, 'Previous page').focus(); await page.keyboard.press('Space');
  assert.equal(await current(page), '5');
  assert.deepEqual((await log(page)).map(e => e.split(':').slice(0, 2).join(':')), ['6:item-press', '7:next-press', '6:previous-press', '5:previous-press']);
  await page.locator('#p').evaluate(el => ((el as any).page = 9)); await settle(page, 9);
  assert.equal(await current(page), '9'); assert.equal((await log(page)).length, 4, 'a script setting page is not a person choosing');
  await page.close();
});

test('First and Last steps appear with first-last, are focusable, and jump to the ends', async () => {
  const page = await pager('count="10" page="5" first-last');
  await page.locator('#before').focus();
  assert.deepEqual(await tabs(page, 3), ['First page', 'Previous page', '1']);
  await control(page, 'Last page').focus(); await page.keyboard.press('Enter');
  assert.equal(await current(page), '10');
  await control(page, 'First page').focus(); await page.keyboard.press('Space');
  assert.equal(await current(page), '1');
  assert.deepEqual((await log(page)).map(e => e.split(':').slice(0, 2).join(':')), ['10:last-press', '1:first-press']);
  await page.close();
});

test('when Next becomes disabled at the last page, focus stays on it inside the control, and Shift+Tab goes to the current page', async () => {
  const page = await pager('count="3" page="2"');
  await control(page, 'Next page').focus(); await page.keyboard.press('Enter');
  assert.equal(await current(page), '3'); assert.deepEqual((await log(page)).map(e => e.split(':').slice(0, 2).join(':')), ['3:next-press']);
  assert.equal(await name(page), 'Next page', 'focus is not thrown to the page body');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'p');
  assert.equal(await control(page, 'Next page').getAttribute('aria-disabled'), 'true');
  await page.keyboard.press('Enter');
  assert.equal((await log(page)).length, 1, 'a further press on the disabled Next changes nothing');
  await page.keyboard.press('Shift+Tab'); assert.equal(await name(page), '3');
  await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); assert.equal(await name(page), 'After');
  await page.close();
});

test('a real mouse click chooses a page and reports source mouse', async () => {
  const page = await pager();
  await control(page, '6').click();
  await control(page, 'Next page').click();
  assert.deepEqual(await log(page), ['6:item-press:mouse', '7:next-press:mouse']); assert.equal(await current(page), '7');
  await page.close();
});

test('preventDefault on sp-page-change keeps the current page', async () => {
  const page = await pager();
  await page.locator('#p').evaluate(el => el.addEventListener('sp-page-change', e => e.preventDefault()));
  await control(page, '6').focus(); await page.keyboard.press('Enter');
  await control(page, 'Next page').click();
  assert.equal(await current(page), '5'); assert.equal(await page.locator('#p').evaluate(el => (el as any).page), 5);
  assert.equal((await log(page)).length, 2, 'the choices were still announced');
  await page.close();
});

test('auto variant collapses to Previous, "Page 10 of 20" and Next at 320px, with three tab stops, and expands again when there is room', async () => {
  const page = await pager('count="20" page="10"', '288px');
  await page.setViewportSize({ width: 320, height: 700 });
  await page.waitForFunction(() => (document.querySelector('#p') as any).collapsed);
  assert.equal(await page.locator('#p').evaluate(el => el.shadowRoot!.querySelector('.status')!.textContent!.trim()), 'Page 10 of 20');
  assert.equal(await page.locator('#p').evaluate(el => getComputedStyle(el.shadowRoot!.querySelector('.status-item')!).display !== 'none' && el.shadowRoot!.querySelector('.status')!.getBoundingClientRect().width > 0), true, 'the status text is visible');
  await page.locator('#before').focus();
  assert.deepEqual(await tabs(page, 3), ['Previous page', 'Next page', 'After']);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await control(page, 'Next page').focus(); await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.querySelector('#p')!.shadowRoot!.querySelector('.status')!.textContent!.trim() === 'Page 11 of 20');
  await page.evaluate(() => { (document.querySelector('#p') as HTMLElement).style.inlineSize = '640px'; });
  await page.setViewportSize({ width: 900, height: 700 });
  await page.waitForFunction(() => !(document.querySelector('#p') as any).collapsed);
  assert.equal(await current(page), '11');
  await page.close();
});

test('link mode renders real hrefs; a plain click and Enter route through the event, a modified click does not, and a canceled change does not navigate', async () => {
  const page = await pager('count="10" page="5" href-template="#page-{page}"');
  const hrefs = await page.locator('#p').evaluate(el => [...el.shadowRoot!.querySelectorAll('a.control')].map(a => `${a.textContent!.trim()}=${a.getAttribute('href')}`));
  assert.ok(hrefs.includes('6=#page-6') && hrefs.includes('Next page=#page-6') && hrefs.includes('Previous page=#page-4') && hrefs.includes('10=#page-10'), hrefs.join());
  await page.evaluate(() => document.addEventListener('click', e => { if ((e as MouseEvent).ctrlKey) e.preventDefault(); }));
  await page.keyboard.down('Control'); await control(page, '6', 'link').click(); await page.keyboard.up('Control');
  await page.waitForTimeout(100);
  assert.deepEqual(await log(page), [], 'a modified click is left to the browser'); assert.equal(await current(page), '5');
  await control(page, '6', 'link').focus(); await page.keyboard.press('Enter');
  assert.deepEqual((await log(page)).map(e => e.split(':').slice(0, 2).join(':')), ['6:item-press']);
  assert.equal(await hash(page), '#page-6'); assert.equal(await current(page), '6');
  await page.locator('#p').evaluate(el => el.addEventListener('sp-page-change', e => e.preventDefault()));
  await control(page, '7', 'link').click();
  assert.equal(await hash(page), '#page-6', 'preventDefault stops the link from navigating'); assert.equal(await current(page), '6');
  await page.close();
});

test('page buttons follow the Style radius, and the current page color follows the color scheme', async () => {
  const page = await pager();
  const radius = () => page.locator('#p').evaluate(el => getComputedStyle(el.shadowRoot!.querySelector('button.page')!).borderTopLeftRadius);
  for (const style of STYLES) { await setAttrs(page, { style }); assert.equal(await radius(), buttonRadius(style), style); }
  await setAttrs(page, { style: 'Atlas' });
  const fill = () => page.locator('#p').evaluate(el => { const c = getComputedStyle(el.shadowRoot!.querySelector('[aria-current=page]:is(button)')!); return c.backgroundColor + '|' + c.color; });
  const light = await fill(); await setAttrs(page, { 'color-scheme': 'Dark' });
  await page.waitForFunction(light => { const c = getComputedStyle(document.querySelector('#p')!.shadowRoot!.querySelector('[aria-current=page]:is(button)')!); return c.backgroundColor + '|' + c.color !== light; }, light);
  await page.close();
});
