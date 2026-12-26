// Real keyboard and pointer checks for sp-search-input against the built Storybook. ui-sdk Autocomplete owns the
// combobox role, highlight and popup inside the host's shadow root; these run with trusted input events.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright-core';
import type { Server } from 'node:http';
import { launch, openCanvas, setMarkup, startServer } from './harness';

let browser: Browser, server: Server, base: string;
before(async () => { ({ server, base } = await startServer()); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });

const OPTIONS = JSON.stringify([{ key: 'in', value: 'Projects' }, { key: 'in', value: 'Tasks' }, { key: 'status', value: 'Open' }, { key: 'owner', value: 'me' }]);
const SUGGESTIONS = JSON.stringify([{ value: 'quarterly report' }, { value: 'quarterly planning' }, { value: 'quota usage' }]);
const open = async (attrs = '', reducedMotion: 'reduce' | 'no-preference' = 'reduce'): Promise<Page> => {
  const page = await openCanvas(browser, base, 'templates-search-input--default');
  page.setDefaultTimeout(8000);
  await page.emulateMedia({ reducedMotion });
  await page.waitForFunction(() => customElements.get('sp-search-input') && customElements.get('ui-autocomplete'));
  await setMarkup(page, `<button id="before">Before</button><sp-search-input id="s" style="display:block;inline-size:480px" recent='["billing export","team report"]' filter-options='${OPTIONS}' suggestions='${SUGGESTIONS}' ${attrs}></sp-search-input><input id="other" aria-label="Other field">`);
  await page.locator('#s').evaluate(async el => { await (el as any).updateComplete; });
  await page.evaluate(() => { (window as any).events = []; for (const t of ['search', 'filter-change']) document.addEventListener('sp-search-input-' + t, e => (window as any).events.push(t + ':' + JSON.stringify((e as CustomEvent).detail))); });
  return page;
};
const events = (p: Page) => p.evaluate(() => (window as any).events as string[]);
const labels = (p: Page) => p.locator('#s').evaluate(el => [...el.shadowRoot!.querySelectorAll('ui-autocomplete-item')].map(i => i.getAttribute('label')));
const filters = (p: Page) => p.locator('#s').evaluate((el: any) => el.filters.map((f: any) => f.key + ':' + f.value));
const active = (p: Page) => p.locator('#s').evaluate(el => { const input = (el as any).input as HTMLInputElement; const id = input.getAttribute('aria-activedescendant'); return id ? el.shadowRoot!.getElementById(id)?.getAttribute('label') ?? null : null; });
const inInput = (p: Page) => p.locator('#s').evaluate(el => el.shadowRoot!.activeElement === (el as any).input);

test('slash focuses the field from the page but not from another text field', async () => {
  const p = await open();
  await p.focus('#other');
  await p.keyboard.press('/');
  assert.equal(await inInput(p), false);
  assert.equal(await p.inputValue('#other'), '/');
  await p.focus('#before');
  await p.keyboard.press('/');
  assert.equal(await inInput(p), true);
  assert.equal(await p.locator('#s').evaluate((el: any) => el.input.value), '', 'the slash is not typed');
  await p.close();
});

test('focus shows recent searches and filters; arrows highlight without moving focus; Enter adds a filter chip', async () => {
  const p = await open();
  const input = p.getByRole('combobox', { name: 'Search' });
  await input.click();
  assert.deepEqual(await labels(p), ['billing export', 'team report', 'in:Projects', 'in:Tasks', 'status:Open', 'owner:me']);
  await p.keyboard.type('stat');
  assert.deepEqual(await labels(p), ['status:Open']);
  await p.keyboard.press('ArrowDown');
  assert.equal(await active(p), 'status:Open');
  assert.equal(await inInput(p), true);
  await p.keyboard.press('Enter');
  assert.deepEqual(await filters(p), ['status:Open']);
  assert.equal(await input.inputValue(), '');
  // Backspace in the empty input removes the last chip.
  await p.keyboard.press('Backspace');
  assert.deepEqual(await filters(p), []);
  assert.equal((await events(p)).length, 2);
  await p.close();
});

test('Enter searches the typed text with the filters; a suggestion runs the search; Escape closes', async () => {
  const p = await open(`filters='[{"key":"in","value":"Projects"}]'`);
  const input = p.getByRole('combobox', { name: 'Search' });
  await input.click();
  await p.keyboard.type('quar');
  assert.deepEqual(await labels(p), ['quarterly report', 'quarterly planning']);
  await p.keyboard.press('Enter');
  assert.deepEqual(await events(p), ['search:{"query":"quar","filters":[{"key":"in","value":"Projects"}],"source":"enter"}']);
  await p.keyboard.press('Backspace');
  await p.keyboard.type('rt');
  await p.keyboard.press('ArrowDown');
  await p.keyboard.press('ArrowDown');
  assert.equal(await active(p), 'quarterly planning');
  await p.keyboard.press('Enter');
  assert.equal(await input.inputValue(), 'quarterly planning');
  assert.match((await events(p))[1], /"query":"quarterly planning".*"source":"suggestion"/);
  await p.keyboard.press('Escape');
  // The popup closes a moment after the key on a slower machine, so wait for it instead of reading it at once.
  await p.waitForFunction(() => !document.getElementById('s')!.shadowRoot!.querySelector('.popup')!.matches(':popover-open'));
  await p.close();
});

test('chip remove buttons are reachable with Tab and named; clear empties text and filters', async () => {
  const p = await open(`value="plan" filters='[{"key":"in","value":"Projects"},{"key":"owner","value":"me"}]'`);
  await p.focus('#before');
  await p.keyboard.press('Tab');
  assert.equal(await p.evaluate(() => { let a: Element | null = document.activeElement; while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement; return a?.getAttribute('aria-label'); }), 'Remove filter in:Projects');
  await p.keyboard.press('Enter');
  assert.deepEqual(await filters(p), ['owner:me']);
  assert.equal(await inInput(p), true, 'focus returns to the input');
  await p.getByRole('button', { name: 'Clear search' }).click();
  assert.deepEqual(await filters(p), []);
  assert.equal(await p.locator('#s').evaluate((el: any) => el.value), '');
  await p.close();
});

test('loading swaps the icon for a spinner and shows a status row', async () => {
  const p = await open('value="quar" loading', 'no-preference');
  await p.getByRole('combobox', { name: 'Search' }).click();
  const s = await p.locator('#s').evaluate(el => ({ glyph: getComputedStyle(el.shadowRoot!.querySelector('.search-glyph')!).opacity, busy: el.shadowRoot!.querySelector('ui-autocomplete-list')!.getAttribute('aria-busy'), status: el.shadowRoot!.querySelector('.status')?.textContent?.trim() }));
  assert.equal(s.status, 'Searching');
  assert.equal(s.busy, 'true');
  await p.waitForTimeout(300);
  assert.equal(await p.locator('#s').evaluate(el => getComputedStyle(el.shadowRoot!.querySelector('.search-glyph')!).opacity), '0');
  await p.close();
});

test('the layout holds at 320px and remove buttons have 44px hit areas', async () => {
  const p = await open(`filters='[{"key":"in","value":"Projects"},{"key":"status","value":"Open"}]'`);
  await p.setViewportSize({ width: 320, height: 600 });
  await p.locator('#s').evaluate(el => { (el as HTMLElement).style.inlineSize = '288px'; });
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= 320), true);
  const hit = await p.locator('#s').evaluate(el => { const b = el.shadowRoot!.querySelector('.chip-remove')!; const r = b.getBoundingClientRect(); const after = getComputedStyle(b, '::after'); return { w: r.width - 2 * parseFloat(after.insetInlineStart), h: r.height - 2 * parseFloat(after.insetBlockStart) }; });
  assert.ok(hit.w >= 44 && hit.h >= 44, JSON.stringify(hit));
  await p.close();
});
