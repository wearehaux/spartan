// Real-pointer and real-keyboard checks for sp-tooltip against the built Storybook. Opening on hover after a delay
// and on keyboard focus, Escape, and the pointer travelling onto the tip are timing and input behaviors that
// story tests with synthetic events cannot prove, so Playwright moves the mouse and presses the keys here.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright-core';
import type { Server } from 'node:http';
import { launch, openCanvas, setAttrs, setMarkup, startServer } from './harness';
import { focusPath } from './keys';
import { look, prep, STYLES, selectionRadius } from './overlay';

let browser: Browser, server: Server, base: string;
before(async () => { ({ server, base } = await startServer()); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });

const DELAY = 400;
const tooltip = async (markup?: string, attrs = ''): Promise<Page> => {
  const page = await openCanvas(browser, base);
  await prep(page);
  await page.addStyleTag({ content: 'body{margin:0}' });
  await setMarkup(page, markup ?? `<div style="position:fixed;left:300px;top:300px;display:flex;gap:80px"><button id="before">Before</button>
    <sp-tooltip id="t" content="Save changes" open-delay="${DELAY}" ${attrs}><button id="trig">Save</button></sp-tooltip>
    <sp-tooltip id="t2" content="Share this" open-delay="${DELAY}"><button id="trig2">Share</button></sp-tooltip><button id="after">After</button></div>`);
  await page.locator('#t').evaluate(el => (el as any).updateComplete);
  await page.waitForFunction(() => !!customElements.get('ui-tooltip') && !!(document.querySelector('#t')!.shadowRoot!.querySelector('ui-tooltip') as any)?.controller);
  await page.evaluate(() => { for (const t of document.querySelectorAll('sp-tooltip')) { (t as any).log = []; t.addEventListener('sp-open-change', e => (t as any).log.push((e as CustomEvent).detail.reason + ':' + (e as CustomEvent).detail.open)); } });
  return page;
};
const isOpen = (page: Page, id = 't') => page.locator('#' + id).evaluate(el => (el as any).open as boolean);
const log = (page: Page, id = 't') => page.locator('#' + id).evaluate(el => (el as any).log as string[]);
const shown = (page: Page, id = 't') => page.locator('#' + id).evaluate(el => { const c = el.shadowRoot!.querySelector('ui-tooltip-content') as HTMLElement; const r = c.getBoundingClientRect(); return c.hasAttribute('data-open') && r.width > 0 && Number(getComputedStyle(c).opacity) > 0.99; });
const waitShown = (page: Page, id = 't') => page.waitForFunction(i => { const c = document.querySelector('#' + i)!.shadowRoot!.querySelector('ui-tooltip-content') as HTMLElement; return c.hasAttribute('data-open') && c.getBoundingClientRect().width > 0 && Number(getComputedStyle(c).opacity) > 0.99; }, id);
const waitHidden = (page: Page, id = 't') => page.waitForFunction(i => !(document.querySelector('#' + i) as any).open && !document.querySelector('#' + i)!.shadowRoot!.querySelector('ui-tooltip-content')!.hasAttribute('data-open'), id);
const center = async (page: Page, sel: string) => { const b = (await page.locator(sel).boundingBox())!; return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
const hover = async (page: Page, sel: string) => { const c = await center(page, sel); await page.mouse.move(c.x, c.y, { steps: 4 }); };

test('hovering opens it only after the open delay, as role=tooltip with the text, and leaving closes it', async () => {
  const page = await tooltip();
  const start = Date.now();
  await hover(page, '#trig');
  assert.equal(await shown(page), false, 'not shown the moment the pointer arrives');
  await page.waitForTimeout(DELAY / 3);
  assert.equal(await isOpen(page), false, 'still waiting out the delay');
  await waitShown(page);
  assert.ok(Date.now() - start >= DELAY - 50, `opened after the delay, not before (${Date.now() - start}ms)`);
  const tip = await page.locator('#t').evaluate(el => { const c = el.shadowRoot!.querySelector('ui-tooltip-content')!; return { role: c.getAttribute('role'), text: c.textContent!.trim() }; });
  assert.deepEqual(tip, { role: 'tooltip', text: 'Save changes' });
  await page.mouse.move(5, 5, { steps: 4 });
  await waitHidden(page);
  assert.deepEqual(await log(page), ['trigger-hover:true', 'trigger-hover:false']);
  await page.close();
});

test('moving the pointer away before the delay never opens it', async () => {
  const page = await tooltip();
  await hover(page, '#trig');
  await page.waitForTimeout(DELAY / 4);
  await page.mouse.move(5, 5, { steps: 3 });
  await page.waitForTimeout(DELAY + 150);
  assert.equal(await isOpen(page), false);
  assert.deepEqual(await log(page), []);
  await page.close();
});

test('keyboard focus opens it at once, without waiting for the delay, and blur closes it', async () => {
  const page = await tooltip();
  await page.locator('#before').focus();
  const start = Date.now();
  await page.keyboard.press('Tab');
  assert.equal(await focusPath(page), 'button#trig"Save"');
  await waitShown(page);
  assert.ok(Date.now() - start < DELAY, `no delay for keyboard focus (${Date.now() - start}ms)`);
  assert.equal(await page.locator('#t').evaluate(el => (el as any).open), true);
  await page.keyboard.press('Tab');
  await waitHidden(page);
  assert.equal(await focusPath(page), 'button#trig2"Share"');
  assert.deepEqual((await log(page)).slice(0, 2), ['trigger-focus:true', 'focus-out:false']);
  await page.close();
});

test('Escape closes it and leaves focus on the trigger', async () => {
  const page = await tooltip();
  await page.locator('#before').focus(); await page.keyboard.press('Tab'); await waitShown(page);
  await page.keyboard.press('Escape'); await waitHidden(page);
  assert.equal(await focusPath(page), 'button#trig"Save"', 'focus stays on the trigger');
  assert.equal((await log(page)).at(-1), 'escape-key:false');
  await page.close();
});

test('a press on the trigger closes it, and hammering the trigger does not leave it stuck open', async () => {
  const page = await tooltip();
  await hover(page, '#trig'); await waitShown(page);
  await page.mouse.down(); await page.mouse.up();
  await waitHidden(page);
  const c = await center(page, '#trig');
  for (let i = 0; i < 6; i++) await page.mouse.click(c.x, c.y);
  await page.waitForTimeout(DELAY + 200);
  assert.equal(await isOpen(page), false, 'a pointer that keeps pressing never sees the tip reopen');
  await page.close();
});

test('the pointer can move from the trigger onto the tip without closing it', async () => {
  const page = await tooltip();
  await hover(page, '#trig'); await waitShown(page);
  const tip = await page.locator('#t').evaluate(el => { const r = el.shadowRoot!.querySelector('ui-tooltip-content')!.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await page.mouse.move(tip.x, tip.y, { steps: 10 });
  await page.waitForTimeout(250);
  assert.equal(await isOpen(page), true, 'still open over the tip');
  await page.mouse.move(5, 5, { steps: 4 });
  await waitHidden(page);
  await page.close();
});

test('the trigger is described by the text; the tip is never a Tab stop and never takes focus', async () => {
  const page = await tooltip();
  const wired = () => page.evaluate(() => { const t = document.querySelector('#trig')!, id = t.getAttribute('aria-describedby'), m = id ? document.getElementById(id) : null; return { id, text: m?.textContent, hidden: m?.hidden, parent: m?.parentElement?.id }; });
  const w = await wired();
  assert.deepEqual([w.text, w.hidden, w.parent], ['Save changes', true, 't'], JSON.stringify(w));
  await hover(page, '#trig'); await waitShown(page);
  assert.equal(await page.evaluate(() => document.activeElement === document.body), true, 'hover does not move focus');
  await page.locator('#trig').focus(); await page.keyboard.press('Tab');
  assert.equal(await focusPath(page), 'button#trig2"Share"', 'Tab goes straight to the next control, not into the tip');
  await page.close();
});

test('an sp-button trigger is described on the button inside it, slotted content overrides the property, and focus opens it', async () => {
  const page = await tooltip(`<div style="position:fixed;left:300px;top:300px"><sp-tooltip id="t" open-delay="${DELAY}" content="ignored"><sp-button id="trig">Save</sp-button><span slot="content">Save <kbd>S</kbd></span></sp-tooltip></div>`);
  await page.waitForFunction(() => { const b = document.querySelector('#trig')!.shadowRoot?.querySelector('button') as any; return !!b?.ariaDescribedByElements?.length; });
  const got = await page.evaluate(() => { const b = document.querySelector('#trig')!.shadowRoot!.querySelector('button') as any; return b.ariaDescribedByElements.map((e: Element) => e.textContent); });
  assert.deepEqual(got, ['Save S'], 'the description is the flattened slotted text');
  await page.keyboard.press('Tab');
  assert.match(await focusPath(page), /sp-button#trig > button/);
  await waitShown(page);
  await page.close();
});

test('disabled never opens it and takes the description off the trigger', async () => {
  const page = await tooltip(undefined, 'disabled');
  await hover(page, '#trig'); await page.waitForTimeout(DELAY + 200);
  assert.equal(await isOpen(page), false);
  await page.locator('#before').focus(); await page.keyboard.press('Tab'); await page.waitForTimeout(150);
  assert.equal(await isOpen(page), false);
  assert.equal(await page.evaluate(() => document.querySelector('#trig')!.hasAttribute('aria-describedby')), false);
  await page.close();
});

test('a neighbor opens at once while another tooltip is open, and only one is open at a time', async () => {
  const page = await tooltip();
  await hover(page, '#trig'); await waitShown(page);
  const start = Date.now();
  await hover(page, '#trig2');
  await waitShown(page, 't2');
  assert.ok(Date.now() - start < DELAY, `the second skips the delay (${Date.now() - start}ms)`);
  await waitHidden(page, 't');
  assert.deepEqual([await isOpen(page, 't'), await isOpen(page, 't2')], [false, true]);
  await page.close();
});

test('motion: the first tip scales in from its trigger, a neighbor opens instantly with no transition, and the exit is faster', async () => {
  const page = await tooltip();
  const motion = (id: string) => page.locator('#' + id).evaluate(el => { const c = el.shadowRoot!.querySelector('ui-tooltip-content') as HTMLElement; const s = getComputedStyle(c); return { instant: c.hasAttribute('data-instant'), property: s.transitionProperty, duration: s.transitionDuration, origin: s.transformOrigin }; });
  await hover(page, '#trig'); await waitShown(page);
  const first = await motion('t');
  assert.equal(first.instant, false);
  assert.match(first.property, /opacity/); assert.match(first.property, /scale/);
  assert.equal(first.duration.split(', ')[0], '0.15s', 'enters over the fast duration');
  // Close the first through the group: the second opens at once, marked instant, with no transition.
  await hover(page, '#trig2'); await waitShown(page, 't2');
  const second = await motion('t2');
  assert.equal(second.instant, true, 'ui-sdk marks the grouped tip instant');
  assert.equal(second.property, 'none'); assert.equal(second.duration, '0s', 'and it skips the transition');
  // The exit timing is read while the tip carries data-ending-style.
  const exit = await page.locator('#t2').evaluate(el => { const c = el.shadowRoot!.querySelector('ui-tooltip-content') as HTMLElement; c.removeAttribute('data-instant'); c.setAttribute('data-ending-style', ''); const d = getComputedStyle(c).transitionDuration; c.removeAttribute('data-ending-style'); return d; });
  assert.equal(exit.split(', ')[0], '0.1s', 'leaves over the instant duration');
  await page.close();
});

test('placement: above by default, flips below at the top edge, and stays inside the window', async () => {
  let page = await tooltip();
  await hover(page, '#trig'); await waitShown(page);
  const geo = () => page.evaluate(() => { const t = document.querySelector('#trig')!.getBoundingClientRect(), c = document.querySelector('#t')!.shadowRoot!.querySelector('ui-tooltip-content')!, r = c.getBoundingClientRect(); return { above: r.bottom <= t.top, below: r.top >= t.bottom, inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, side: c.getAttribute('data-side') }; });
  assert.deepEqual(await geo(), { above: true, below: false, inside: true, side: 'top' });
  await page.close();

  page = await tooltip(`<div style="position:fixed;left:6px;top:4px"><sp-tooltip id="t" content="A fairly long tip that needs room" open-delay="${DELAY}"><button id="trig">Edge</button></sp-tooltip></div>`);
  await hover(page, '#trig'); await waitShown(page);
  assert.deepEqual(await geo(), { above: false, below: true, inside: true, side: 'bottom' }, 'no room above, so it opens below and shifts to stay inside');
  await page.close();
});

test('the tip follows the Style (selection radius) and the color scheme', async () => {
  const page = await tooltip();
  await hover(page, '#trig'); await waitShown(page);
  for (const style of STYLES) {
    await setAttrs(page, { style });
    assert.equal((await look(page.locator('#t'), 'ui-tooltip-content')).radius, selectionRadius(style), style);
  }
  await setAttrs(page, { style: 'Helios' });
  assert.equal((await look(page.locator('#t'), 'ui-tooltip-content')).shadowed, true, 'Helios lifts the tip with a shadow');
  await setAttrs(page, { style: 'Atlas' });
  const light = (await look(page.locator('#t'), 'ui-tooltip-content')).background;
  await setAttrs(page, { 'color-scheme': 'Dark' });
  assert.notEqual((await look(page.locator('#t'), 'ui-tooltip-content')).background, light, 'dark scheme changes the tip');
  await page.close();
});
