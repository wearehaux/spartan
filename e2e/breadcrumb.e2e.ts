// Real-keyboard and real-mouse checks for sp-breadcrumb against the built Storybook. The trail and the overflow
// menu live in one shadow root, and the menu is ui-sdk; story tests use synthetic events and cannot Tab into a shadow
// root or prove where focus goes after Escape, so Playwright presses the keys and clicks the links.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright-core';
import type { Server } from 'node:http';
import { launch, openCanvas, setAttrs, setMarkup, startServer } from './harness';
import { focusLeaf, focusPath } from './keys';
import { buttonRadius, prep, STYLES } from './overlay';

let browser: Browser, server: Server, base: string;
before(async () => { ({ server, base } = await startServer()); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });

const ITEMS = [['Home', '#home'], ['Projects', '#projects'], ['Design', '#design'], ['Components', '#components']]
  .map(([label, href]) => `<sp-breadcrumb-item label="${label}" href="${href}"></sp-breadcrumb-item>`).join('') + '<sp-breadcrumb-item label="Button"></sp-breadcrumb-item>';
const trail = async (attrs = '', items = ITEMS, width = '640px'): Promise<Page> => {
  const page = await openCanvas(browser, base);
  await prep(page);
  await page.addStyleTag({ content: 'body{margin:0}' });
  await setMarkup(page, `<button id="before">Before</button><sp-breadcrumb id="b" ${attrs} style="display:block;inline-size:${width}">${items}</sp-breadcrumb><button id="after">After</button>`);
  await page.locator('#b').evaluate(el => (el as any).updateComplete);
  await page.locator('#b').evaluate(el => {
    (el as any).log = [];
    el.addEventListener('sp-breadcrumb-navigate', e => { const d = (e as CustomEvent).detail; (el as any).log.push(`${d.source}:${d.index}:${d.href}`); });
    // Stops a modified click from opening a new tab after the component has seen it.
    document.addEventListener('click', e => { if ((e as MouseEvent).ctrlKey || (e as MouseEvent).button !== 0) e.preventDefault(); });
  });
  return page;
};
const log = (page: Page) => page.locator('#b').evaluate(el => (el as any).log as string[]);
const hash = (page: Page) => page.evaluate(() => location.hash);
const tabs = async (page: Page, n: number) => { const seen: string[] = []; for (let i = 0; i < n; i++) { await page.keyboard.press('Tab'); seen.push((await focusLeaf(page)).name || (await focusPath(page))); } return seen; };
const menuOpen = (page: Page) => page.locator('#b').evaluate(el => el.shadowRoot!.querySelector('ui-menu-content')!.hasAttribute('data-open'));
const settleOpen = (page: Page, open: boolean) => page.waitForFunction(o => { const c = document.querySelector('#b')!.shadowRoot!.querySelector('ui-menu-content') as HTMLElement; return c.hasAttribute('data-open') === o && (!o || c.getAnimations().length === 0); }, open);
const COLLAPSED = 'max-items="3"';

test('Tab visits each link in order and skips the current page, then leaves the trail; Shift+Tab walks back', async () => {
  const page = await trail();
  await page.locator('#before').focus();
  assert.deepEqual(await tabs(page, 5), ['Home', 'Projects', 'Design', 'Components', 'After']);
  assert.deepEqual(await tabs(page, 0), []);
  await page.keyboard.press('Shift+Tab');
  assert.equal((await focusLeaf(page)).name, 'Components');
  const snap = await page.locator('#b').ariaSnapshot();
  assert.match(snap, /navigation "Breadcrumb"/); assert.match(snap, /link "Home"/);
  assert.equal(await page.locator('#b').evaluate(el => { const page = el.shadowRoot!.querySelector('[aria-current=page]')!; return [page.localName, page.textContent!.trim(), page.getAttribute('tabindex') ?? 'none', el.shadowRoot!.querySelectorAll('a').length].join('|'); }), 'span|Button|none|4', 'the current page is plain text with aria-current and is not a link');
  await page.close();
});

test('Enter on a link fires sp-breadcrumb-navigate and follows it; a canceled event keeps the page', async () => {
  const page = await trail();
  await page.locator('#before').focus(); await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  assert.deepEqual(await log(page), ['link:1:#projects']); assert.equal(await hash(page), '#projects');
  await page.locator('#b').evaluate(el => el.addEventListener('sp-breadcrumb-navigate', e => e.preventDefault()));
  await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Enter');
  assert.deepEqual(await log(page), ['link:1:#projects', 'link:0:#home']);
  assert.equal(await hash(page), '#projects', 'preventDefault stops the browser from following the link');
  await page.close();
});

test('a modified or non-primary click is left to the browser: ctrl-click and middle click fire no navigate event', async () => {
  const page = await trail();
  const link = page.locator('#b').getByRole('link', { name: 'Projects' });
  await page.keyboard.down('Control'); await link.click(); await page.keyboard.up('Control');
  await link.click({ button: 'middle' });
  await page.waitForTimeout(100);
  assert.deepEqual(await log(page), []);
  await link.click();
  assert.deepEqual(await log(page), ['link:1:#projects'], 'a plain click still routes');
  await page.close();
});

test('a collapsed trail shows the first link, an ellipsis button, and the tail; the hidden items are only in the menu', async () => {
  const page = await trail(COLLAPSED);
  await page.locator('#before').focus();
  assert.deepEqual(await tabs(page, 4), ['Home', 'Show hidden pages', 'Components', 'After']);
  const snap = await page.locator('#b').ariaSnapshot();
  assert.match(snap, /button "Show hidden pages"/); assert.doesNotMatch(snap, /Projects|Design/, 'the closed menu is out of the accessibility tree');
  assert.deepEqual(await page.locator('#b').evaluate(el => [...el.shadowRoot!.querySelectorAll('ui-menu-item a')].map(a => a.textContent!.trim())), ['Projects', 'Design'], 'the hidden steps are real links in the menu');
  const visible = await page.locator('#b').evaluate(el => [...el.shadowRoot!.querySelectorAll('.link')].map(a => a.textContent!.trim()));
  assert.deepEqual(visible, ['Home', 'Components']);
  // The 44px hit area is a pseudo-element that grows past the visible button, so a real click 19px above and below its
  // center, outside the 24px box, still reaches the button.
  const box = await page.locator('#b').evaluate(el => { const r = el.shadowRoot!.querySelector('.ellipsis')!.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  for (const dy of [-19, 19]) {
    await page.mouse.click(box.x, box.y + dy); await settleOpen(page, true);
    await page.keyboard.press('Escape'); await settleOpen(page, false);
  }
  await page.close();
});

test('the ellipsis opens with Enter, Space and ArrowDown; arrows move through the hidden items; Escape closes and returns focus to the button', async () => {
  const page = await trail(COLLAPSED);
  const button = page.locator('#b').getByRole('button', { name: 'Show hidden pages' });
  for (const key of ['Enter', 'Space', 'ArrowDown']) {
    await button.focus(); await page.keyboard.press(key); await settleOpen(page, true);
    assert.equal(await page.locator('#b').evaluate(el => el.shadowRoot!.querySelector('.ellipsis')!.getAttribute('aria-expanded')), 'true', key);
    assert.deepEqual(await focusLeaf(page).then(f => [f.role, f.name]), ['menuitem', 'Projects'], `${key} focuses the first hidden item`);
    await page.keyboard.press('ArrowDown'); assert.equal((await focusLeaf(page)).name, 'Design');
    await page.keyboard.press('ArrowUp'); assert.equal((await focusLeaf(page)).name, 'Projects');
    await page.keyboard.press('Escape'); await settleOpen(page, false);
    assert.equal(await focusPath(page), 'sp-breadcrumb#b > button""', `Escape returns focus to the ellipsis button after ${key}`);
    assert.equal(await menuOpen(page), false);
  }
  await page.close();
});

test('choosing a hidden item fires navigate with source menu and its full-trail index; ctrl-click on it does not', async () => {
  const page = await trail(COLLAPSED);
  const button = page.locator('#b').getByRole('button', { name: 'Show hidden pages' });
  await button.focus(); await page.keyboard.press('Enter'); await settleOpen(page, true);
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
  assert.deepEqual(await log(page), ['menu:2:#design']); assert.equal(await hash(page), '#design');
  await settleOpen(page, false);
  await button.click(); await settleOpen(page, true);
  await page.keyboard.down('Control'); await page.locator('#b').getByRole('menuitem', { name: 'Projects' }).click(); await page.keyboard.up('Control');
  await page.waitForTimeout(100);
  assert.deepEqual(await log(page), ['menu:2:#design'], 'a modified click is left to the browser');
  await page.close();
});

test('long labels truncate at 320px with the full text in a native title; short labels have none and nothing scrolls sideways', async () => {
  const long = 'A very long project name that cannot possibly fit in this narrow container';
  const items = `<sp-breadcrumb-item label="Home" href="#home"></sp-breadcrumb-item><sp-breadcrumb-item label="${long}" href="#long"></sp-breadcrumb-item><sp-breadcrumb-item label="Current page title that is also quite long indeed"></sp-breadcrumb-item>`;
  const page = await trail('', items, '320px');
  await page.waitForFunction(() => [...document.querySelector('#b')!.shadowRoot!.querySelectorAll('.label')].some(l => l.hasAttribute('title')));
  const labels = await page.locator('#b').evaluate(el => [...el.shadowRoot!.querySelectorAll('.label')].map(l => ({ text: l.textContent!.trim(), title: l.getAttribute('title'), clipped: l.scrollWidth > l.clientWidth + 1, overflow: getComputedStyle(l).textOverflow })));
  assert.equal(labels[0].title, null); assert.equal(labels[0].clipped, false);
  assert.deepEqual([labels[1].title, labels[1].clipped, labels[1].overflow], [long, true, 'ellipsis']);
  assert.equal(labels[2].clipped, true);
  const widths = await page.evaluate(() => { const b = document.querySelector('#b')!, nav = b.shadowRoot!.querySelector('nav')!; return { nav: nav.scrollWidth, box: b.getBoundingClientRect().width, page: document.documentElement.scrollWidth > innerWidth }; });
  assert.ok(widths.nav <= widths.box + 1, `the trail stays inside 320px: ${JSON.stringify(widths)}`); assert.equal(widths.page, false);
  await page.close();
});

test('items given as data render the same trail, an explicit current wins over the last item, and adding a child updates it', async () => {
  const page = await trail('', '');
  await page.locator('#b').evaluate(el => { (el as any).items = [{ label: 'Docs', href: '#docs' }, { label: 'Guide', href: '#guide', current: true }, { label: 'Next', href: '#next' }]; });
  await page.locator('#b').evaluate(el => (el as any).updateComplete);
  const links = () => page.locator('#b').evaluate(el => [...el.shadowRoot!.querySelectorAll('a.link')].map(a => a.textContent!.trim()));
  assert.deepEqual(await links(), ['Docs', 'Next']);
  assert.equal(await page.locator('#b').evaluate(el => el.shadowRoot!.querySelector('[aria-current=page]')!.textContent!.trim()), 'Guide');
  await page.locator('#b').evaluate(el => { (el as any).items = undefined; el.insertAdjacentHTML('beforeend', '<sp-breadcrumb-item label="Added" href="#added"></sp-breadcrumb-item><sp-breadcrumb-item label="Here"></sp-breadcrumb-item>'); });
  await page.waitForFunction(() => document.querySelector('#b')!.shadowRoot!.querySelectorAll('li').length === 2);
  assert.deepEqual(await links(), ['Added']);
  await page.close();
});

test('link radius follows the Style, the trail reads right to left under dir=rtl, and dark scheme changes the text color', async () => {
  const page = await trail();
  const radius = () => page.locator('#b').evaluate(el => getComputedStyle(el.shadowRoot!.querySelector('a.link')!).borderTopLeftRadius);
  for (const style of STYLES) { await setAttrs(page, { style }); assert.equal(await radius(), buttonRadius(style), style); }
  await setAttrs(page, { style: 'Atlas' });
  const color = () => page.locator('#b').evaluate(el => getComputedStyle(el.shadowRoot!.querySelector('a.link')!).color);
  const light = await color(); await setAttrs(page, { 'color-scheme': 'Dark' });
  await page.waitForFunction(light => getComputedStyle(document.querySelector('#b')!.shadowRoot!.querySelector('a.link')!).color !== light, light);
  await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
  const xs = await page.locator('#b').evaluate(el => [...el.shadowRoot!.querySelectorAll('li')].map(li => li.getBoundingClientRect().left));
  assert.deepEqual([...xs].sort((a, b) => b - a), xs, 'the first step is the rightmost');
  await page.close();
});
