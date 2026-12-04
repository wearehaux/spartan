// Real-pointer and real-keyboard checks for sp-hover-card against the built Storybook. The card content is
// slotted light DOM, which ui-sdk's containment tests cannot see, so the wrapper decides when moving the pointer
// or focus into the card counts as staying; story tests use synthetic events and cannot prove that.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright-core';
import type { Server } from 'node:http';
import { launch, openCanvas, setAttrs, setMarkup, startServer } from './harness';
import { focusPath } from './keys';
import { look, prep, STYLES, surfaceRadius } from './overlay';

let browser: Browser, server: Server, base: string;
before(async () => { ({ server, base } = await startServer()); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });

const OPEN = 300, CLOSE = 250;
const CARD = `<div slot="content"><strong>Spartan</strong><p>A design system.</p><a id="profile" href="#profile">Profile</a><button id="follow" type="button">Follow</button></div>`;
const card = async (attrs = '', content = CARD, place = 'position:fixed;left:300px;top:300px'): Promise<Page> => {
  const page = await openCanvas(browser, base);
  await prep(page);
  await page.addStyleTag({ content: 'body{margin:0}' });
  await setMarkup(page, `<button id="before" style="position:fixed;left:200px;top:300px">Before</button><div style="${place}"><sp-hover-card id="h" open-delay="${OPEN}" close-delay="${CLOSE}" ${attrs}><a id="trig" href="#spartan">@spartan</a>${content}</sp-hover-card></div><button id="after" style="position:fixed;right:20px;bottom:20px">After</button>`);
  await page.locator('#h').evaluate(el => (el as any).updateComplete);
  await page.waitForFunction(() => !!customElements.get('ui-hover-card') && !!(document.querySelector('#h')!.shadowRoot!.querySelector('ui-hover-card') as any)?.api);
  await page.evaluate(() => { const h = document.querySelector('#h')!; (h as any).log = []; h.addEventListener('sp-open-change', e => (h as any).log.push((e as CustomEvent).detail.reason + ':' + (e as CustomEvent).detail.open)); });
  return page;
};
const isOpen = (page: Page) => page.locator('#h').evaluate(el => (el as any).open as boolean);
const log = (page: Page) => page.locator('#h').evaluate(el => (el as any).log as string[]);
const waitShown = (page: Page) => page.waitForFunction(() => { const c = document.querySelector('#h')!.shadowRoot!.querySelector('ui-hover-card-content') as HTMLElement; return c.hasAttribute('data-open') && c.getBoundingClientRect().width > 0 && c.getAnimations().length === 0; });
const waitHidden = (page: Page) => page.waitForFunction(() => !(document.querySelector('#h') as any).open && !document.querySelector('#h')!.shadowRoot!.querySelector('ui-hover-card-content')!.hasAttribute('data-open'));
const center = async (page: Page, sel: string) => { const b = (await page.locator(sel).boundingBox())!; return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
const hover = async (page: Page, sel: string) => { const c = await center(page, sel); await page.mouse.move(c.x, c.y, { steps: 4 }); };
const cardBox = (page: Page) => page.locator('#h').evaluate(el => { const r = el.shadowRoot!.querySelector('ui-hover-card-content')!.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, x: r.x + r.width / 2, y: r.y + r.height / 2 }; });

test('hovering opens it only after the open delay and leaving closes it after the close delay', async () => {
  const page = await card();
  const start = Date.now();
  await hover(page, '#trig');
  await page.waitForTimeout(OPEN / 3);
  assert.equal(await isOpen(page), false, 'waiting out the delay');
  await waitShown(page);
  assert.ok(Date.now() - start >= OPEN - 50, `opened after the delay (${Date.now() - start}ms)`);
  const gone = Date.now();
  await page.mouse.move(5, 5, { steps: 4 });
  await page.waitForTimeout(CLOSE / 3);
  assert.equal(await isOpen(page), true, 'the close delay keeps it a moment');
  await waitHidden(page);
  assert.ok(Date.now() - gone >= CLOSE - 60, `closed after the close delay (${Date.now() - gone}ms)`);
  assert.deepEqual(await log(page), ['trigger-hover:true', 'trigger-hover:false']);
  await page.close();
});

test('the pointer can travel from the trigger across the gap into the card and the card stays open while it is inside', async () => {
  const page = await card();
  await hover(page, '#trig'); await waitShown(page);
  const c = await cardBox(page);
  await page.mouse.move(c.x, c.y, { steps: 12 });
  await page.waitForTimeout(CLOSE + 300);
  assert.equal(await isOpen(page), true, 'still open with the pointer inside, past the close delay');
  await page.locator('#follow').hover();
  await page.waitForTimeout(CLOSE + 100);
  assert.equal(await isOpen(page), true, 'and over an interactive control in it');
  await page.mouse.move(5, 5, { steps: 6 });
  await waitHidden(page);
  await page.close();
});

test('a press inside the card does not close it; a press outside does', async () => {
  const page = await card();
  await hover(page, '#trig'); await waitShown(page);
  await page.locator('#follow').click();
  await page.waitForTimeout(250);
  assert.equal(await isOpen(page), true, 'pressing a card control keeps it open');
  await page.locator('#after').click();
  await waitHidden(page);
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'after');
  await page.close();
});

test('keyboard focus on the trigger opens it after the open delay; leaving the trigger before then cancels it', async () => {
  let page = await card();
  await page.locator('#before').focus();
  const start = Date.now();
  await page.keyboard.press('Tab');
  assert.equal(await focusPath(page), 'a#trig');
  await waitShown(page);
  assert.ok(Date.now() - start >= OPEN - 50, `after the delay (${Date.now() - start}ms)`);
  assert.equal((await log(page))[0], 'trigger-focus:true');
  await page.close();

  page = await card();
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  await page.waitForTimeout(OPEN / 4);
  await page.keyboard.press('Tab');
  await page.waitForTimeout(OPEN + 200);
  assert.equal(await isOpen(page), false, 'focus left before the delay ran out');
  await page.close();
});

test('programmatic focus on the trigger does not open it', async () => {
  const page = await card();
  await page.locator('#trig').focus();
  await page.waitForTimeout(OPEN + 250);
  assert.equal(await isOpen(page), false);
  await page.close();
});

test('Tab from the trigger moves into the card, Tab out of the card moves on to the page, and the card never traps focus', async () => {
  const page = await card();
  await page.locator('#before').focus(); await page.keyboard.press('Tab'); await waitShown(page);
  await page.keyboard.press('Tab');
  assert.equal(await focusPath(page), 'a#profile', 'into the card');
  assert.equal(await isOpen(page), true, 'moving into the card keeps it open');
  await page.keyboard.press('Tab');
  assert.equal(await focusPath(page), 'button#follow"Follow"');
  assert.equal(await isOpen(page), true);
  await page.keyboard.press('Tab');
  assert.equal(await focusPath(page), 'button#after"After"', 'out of the card to the next control on the page');
  await waitHidden(page);
  assert.equal((await log(page)).at(-1), 'focus-out:false');
  await page.close();
});

test('Shift+Tab from the card goes back to the trigger and Escape closes it and returns focus to the trigger from inside the card', async () => {
  const page = await card();
  await page.locator('#before').focus(); await page.keyboard.press('Tab'); await waitShown(page);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  assert.equal(await focusPath(page), 'a#trig');
  await page.keyboard.press('Tab');
  assert.equal(await focusPath(page), 'a#profile');
  await page.keyboard.press('Escape');
  await waitHidden(page);
  await page.waitForFunction(() => document.activeElement?.id === 'trig');
  assert.equal((await log(page)).at(-1), 'escape-key:false');
  await page.waitForTimeout(OPEN + 250);
  assert.equal(await isOpen(page), false, 'focus returning to the trigger does not reopen it');
  await page.close();
});

test('Escape while the pointer rests on the trigger closes it', async () => {
  const page = await card();
  await hover(page, '#trig'); await waitShown(page);
  await page.keyboard.press('Escape');
  await waitHidden(page);
  assert.equal((await log(page)).at(-1), 'escape-key:false');
  await page.close();
});

test('the card is a plain region of its own content, and the trigger stays a working link', async () => {
  const page = await card();
  await page.locator('#trig').click();
  assert.equal(await page.evaluate(() => location.hash), '#spartan', 'the trigger link works with or without the card');
  await hover(page, '#trig');
  await page.mouse.move(5, 5);
  assert.equal(await page.locator('#h').evaluate(el => el.shadowRoot!.querySelector('ui-hover-card-content')!.getAttribute('role')), null, 'no dialog semantics on a supplementary card');
  await page.close();
});

test('disabled never opens it by pointer or focus', async () => {
  const page = await card('disabled');
  await hover(page, '#trig'); await page.waitForTimeout(OPEN + 250);
  assert.equal(await isOpen(page), false);
  await page.locator('#before').focus(); await page.keyboard.press('Tab'); await page.waitForTimeout(OPEN + 250);
  assert.equal(await isOpen(page), false);
  await page.close();
});

test('placement: below by default, flips above near the bottom edge, shifts back inside near the right edge', async () => {
  const geo = (page: Page) => page.evaluate(() => { const t = document.querySelector('#trig')!.getBoundingClientRect(), c = document.querySelector('#h')!.shadowRoot!.querySelector('ui-hover-card-content')!, r = c.getBoundingClientRect(); return { below: r.top >= t.bottom, above: r.bottom <= t.top, inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, side: c.getAttribute('data-side') }; });
  let page = await card();
  await hover(page, '#trig'); await waitShown(page);
  assert.deepEqual(await geo(page), { below: true, above: false, inside: true, side: 'bottom' });
  await page.close();

  page = await card('', CARD, 'position:fixed;left:300px;bottom:6px');
  await hover(page, '#trig'); await waitShown(page);
  assert.deepEqual(await geo(page), { below: false, above: true, inside: true, side: 'top' });
  await page.close();

  page = await card('', CARD, 'position:fixed;right:4px;top:200px');
  await hover(page, '#trig'); await waitShown(page);
  const g = await geo(page);
  assert.equal(g.inside, true, `shifted to stay inside: ${JSON.stringify(g)}`);
  await page.close();
});

test('the card follows the Style (radius, border or shadow) and the color scheme', async () => {
  const page = await card();
  await hover(page, '#trig'); await waitShown(page);
  const seen: Record<string, Awaited<ReturnType<typeof look>>> = {};
  for (const style of STYLES) {
    await setAttrs(page, { style });
    seen[style] = await look(page.locator('#h'), 'ui-hover-card-content');
    assert.equal(seen[style].radius, surfaceRadius(style), style);
  }
  assert.equal(seen.Ares.border, '2px');
  assert.equal(seen.Atlas.border, '1px');
  assert.deepEqual([seen.Atlas.shadowed, seen.Selene.shadowed, seen.Helios.shadowed, seen.Ares.shadowed], [false, false, true, false], 'only Helios lifts the card with a shadow');
  await setAttrs(page, { style: 'Atlas' });
  const light = (await look(page.locator('#h'), 'ui-hover-card-content')).background;
  await setAttrs(page, { 'color-scheme': 'Dark' });
  assert.notEqual((await look(page.locator('#h'), 'ui-hover-card-content')).background, light, 'dark scheme changes the card');
  await page.close();
});
