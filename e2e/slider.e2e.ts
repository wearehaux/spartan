// Real-keyboard and real-pointer checks for sp-slider against the built Storybook: Tab focus, arrow, Home, End and
// Page keys, a real mouse drag, the form value, and range mode with two thumbs.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright-core';
import type { Server } from 'node:http';
import { launch, openCanvas, setMarkup, startServer } from './harness';
import { focusLeaf } from './keys';

let browser: Browser, server: Server, base: string;
before(async () => { ({ server, base } = await startServer()); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });

const open = async (markup: string): Promise<Page> => {
  const page = await openCanvas(browser, base);
  assert.ok(await page.evaluate(() => !!customElements.get('sp-slider')), 'sp-slider is registered');
  await setMarkup(page, markup);
  await page.getByRole('slider').first().waitFor();
  return page;
};
// The slider shrinks to its content in the canvas, so give it a real width for the pointer tests.
const slider = (attrs = '') => open(`<button id="before">Before</button><div style="width:320px"><sp-slider id="s" label="Volume" ${attrs}></sp-slider></div><button id="after">After</button>`);
const val = (page: Page) => page.locator('#s').evaluate(el => (el as any).value as number | number[]);
const thumb = (page: Page, name = 'Volume') => page.getByRole('slider', { name, exact: true });
const watch = (page: Page) => page.locator('#s').evaluate(el => { (el as any).log = []; for (const name of ['input', 'change']) el.addEventListener(name, () => (el as any).log.push(name + ':' + JSON.stringify((el as any).value))); });
const log = (page: Page) => page.locator('#s').evaluate(el => (el as any).log as string[]);
// The slider's track box, to aim the real mouse at a fraction of the scale.
const trackBox = async (page: Page) => (await page.locator('#s').evaluate(el => { const r = el.shadowRoot!.querySelector('ui-slider-control')!.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }));

test('Tab focuses the thumb once, then leaves; the thumb is a named slider with value, min and max', async () => {
  const page = await slider('value="40"');
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  assert.equal((await focusLeaf(page)).tag, 'input');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 's');
  const t = thumb(page);
  assert.equal(await t.evaluate(el => el === (el.getRootNode() as ShadowRoot).activeElement), true);
  assert.deepEqual(await t.evaluate(el => [(el as HTMLInputElement).value, (el as HTMLInputElement).min, (el as HTMLInputElement).max]), ['40', '0', '100']);
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'after');
  await page.keyboard.press('Shift+Tab');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 's');
  await page.keyboard.press('Shift+Tab');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'before');
  await page.close();
});

test('arrow keys move by one step, Page keys and Shift+arrow by the large step, Home and End to the bounds', async () => {
  const page = await slider('value="50"');
  await watch(page);
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowRight'); assert.equal(await val(page), 51);
  await page.keyboard.press('ArrowUp'); assert.equal(await val(page), 52);
  await page.keyboard.press('ArrowLeft'); assert.equal(await val(page), 51);
  await page.keyboard.press('ArrowDown'); assert.equal(await val(page), 50);
  await page.keyboard.press('PageUp'); assert.equal(await val(page), 60, 'ten steps when large-step is unset');
  await page.keyboard.press('PageDown'); await page.keyboard.press('PageDown'); assert.equal(await val(page), 40);
  await page.keyboard.press('Shift+ArrowRight'); assert.equal(await val(page), 50, 'Shift with an arrow moves by the large step');
  await page.keyboard.press('Home'); assert.equal(await val(page), 0);
  await page.keyboard.press('ArrowLeft'); assert.equal(await val(page), 0, 'clamped at min');
  await page.keyboard.press('End'); assert.equal(await val(page), 100);
  await page.keyboard.press('ArrowRight'); assert.equal(await val(page), 100, 'clamped at max');
  assert.equal(await thumb(page).inputValue(), '100');
  const events = await log(page);
  assert.equal(events.filter(e => e.startsWith('input')).length, events.filter(e => e.startsWith('change')).length, 'one change per input for discrete key presses');
  assert.deepEqual(events.slice(0, 4), ['input:51', 'change:51', 'input:52', 'change:52']);
  await page.close();
});

test('step, min, max and large-step are honored by the keyboard', async () => {
  const page = await slider('min="10" max="30" step="5" large-step="10" value="15"');
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowRight'); assert.equal(await val(page), 20);
  await page.keyboard.press('PageUp'); assert.equal(await val(page), 30);
  await page.keyboard.press('Home'); assert.equal(await val(page), 10);
  await page.keyboard.press('PageUp'); assert.equal(await val(page), 20);
  await page.close();
});

test('real mouse drag moves the thumb: input fires while dragging and a single change fires on release', async () => {
  const page = await slider('value="0"');
  await watch(page);
  const box = await trackBox(page);
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + 2, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.25, y, { steps: 5 });
  assert.ok(Math.abs((await val(page) as number) - 25) <= 3, `value near 25 mid-drag, got ${await val(page)}`);
  const mid = await log(page);
  assert.ok(mid.some(e => e.startsWith('input')), 'input fires during the drag');
  assert.ok(!mid.some(e => e.startsWith('change')), 'change waits for the release');
  await page.mouse.move(box.x + box.width * 0.75, y, { steps: 5 });
  await page.mouse.up();
  const v = await val(page) as number;
  assert.ok(Math.abs(v - 75) <= 3, `value near 75 after drag, got ${v}`);
  const events = await log(page);
  assert.equal(events.filter(e => e.startsWith('change')).length, 1, 'exactly one change');
  assert.equal(events.at(-1), `change:${v}`);
  assert.equal(await thumb(page).evaluate(el => el === (el.getRootNode() as ShadowRoot).activeElement), true, 'the dragged thumb holds focus');
  await page.close();
});

test('clicking the track jumps the thumb there and dragging past the ends clamps to min and max', async () => {
  const page = await slider('value="50"');
  const box = await trackBox(page); const y = box.y + box.height / 2;
  await page.mouse.click(box.x + box.width * 0.2, y);
  assert.ok(Math.abs((await val(page) as number) - 20) <= 3, `got ${await val(page)}`);
  await page.mouse.move(box.x + box.width * 0.2, y); await page.mouse.down();
  await page.mouse.move(box.x + box.width + 80, y, { steps: 4 }); await page.mouse.up();
  assert.equal(await val(page), 100);
  await page.mouse.move(box.x + box.width - 3, y); await page.mouse.down();
  await page.mouse.move(box.x - 80, y, { steps: 4 }); await page.mouse.up();
  assert.equal(await val(page), 0);
  await page.close();
});

test('the form submits the current value under the name; a reset returns to the default; no name submits nothing', async () => {
  const page = await open('<form id="f"><sp-slider id="s" label="Volume" name="volume" value="30"></sp-slider><button type="reset">Reset</button></form>');
  const data = () => page.locator('#f').evaluate(el => [...new FormData(el as HTMLFormElement)]);
  assert.deepEqual(await data(), [['volume', '30']]);
  await thumb(page).focus(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('PageUp');
  assert.deepEqual(await data(), [['volume', '41']]);
  await page.keyboard.press('End');
  assert.deepEqual(await data(), [['volume', '100']]);
  await page.getByRole('button', { name: 'Reset' }).click();
  assert.deepEqual(await data(), [['volume', '30']]); assert.equal(await val(page), 30);
  await page.locator('#s').evaluate(async el => { (el as any).name = ''; await (el as any).updateComplete; });
  assert.deepEqual(await data(), []);
  await page.close();
});

test('range mode: two named thumbs, each its own Tab stop, that never cross, and the form submits "start/end"', async () => {
  const page = await open('<form id="f"><button id="before">Before</button><sp-slider id="s" label="Price" name="price" range value="20/80"></sp-slider><button id="after">After</button></form>');
  assert.equal(await page.getByRole('slider').count(), 2);
  const lo = thumb(page, 'Price minimum'), hi = thumb(page, 'Price maximum');
  assert.equal(await lo.count(), 1); assert.equal(await hi.count(), 1);
  await watch(page);
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  assert.equal(await lo.evaluate(el => el === (el.getRootNode() as ShadowRoot).activeElement), true, 'first Tab lands on the start thumb');
  await page.keyboard.press('ArrowRight'); assert.deepEqual(await val(page), [21, 80]);
  await page.keyboard.press('Tab');
  assert.equal(await hi.evaluate(el => el === (el.getRootNode() as ShadowRoot).activeElement), true, 'second Tab lands on the end thumb');
  await page.keyboard.press('ArrowLeft'); assert.deepEqual(await val(page), [21, 79]);
  await page.keyboard.press('Home');
  assert.deepEqual(await val(page), [21, 21], 'the end thumb stops at the start thumb');
  await page.keyboard.press('ArrowLeft'); assert.deepEqual(await val(page), [21, 21]);
  assert.deepEqual(await page.locator('#f').evaluate(el => [...new FormData(el as HTMLFormElement)]), [['price', '21/21']]);
  await page.keyboard.press('End'); assert.deepEqual(await val(page), [21, 100]);
  assert.deepEqual(await page.locator('#f').evaluate(el => [...new FormData(el as HTMLFormElement)]), [['price', '21/100']]);
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'after');
  await page.close();
});

test('range mode: a real drag moves the nearest thumb and leaves the other alone', async () => {
  const page = await slider('range value="20/80" aria-label="Price"');
  const box = await trackBox(page); const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width * 0.8, y); await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.6, y, { steps: 5 }); await page.mouse.up();
  const [a, b] = await val(page) as number[];
  assert.equal(a, 20); assert.ok(Math.abs(b - 60) <= 3, `end thumb near 60, got ${b}`);
  await page.mouse.move(box.x + box.width * 0.2, y); await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.4, y, { steps: 5 }); await page.mouse.up();
  const [c, d] = await val(page) as number[];
  assert.ok(Math.abs(c - 40) <= 3, `start thumb near 40, got ${c}`); assert.equal(d, b);
  await page.close();
});

test('read-only keeps focus but ignores keys and the pointer; disabled is skipped by Tab and submits nothing', async () => {
  const page = await open('<form id="f"><button id="before">Before</button><sp-slider id="s" label="Volume" name="v" value="40" readonly></sp-slider><sp-slider id="d" label="Other" name="o" value="10" disabled></sp-slider><button id="after">After</button></form>');
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 's', 'read-only is focusable');
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('End');
  assert.equal(await val(page), 40);
  const box = await trackBox(page); await page.mouse.click(box.x + box.width * 0.9, box.y + box.height / 2);
  assert.equal(await val(page), 40);
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'after', 'the disabled slider is skipped');
  assert.deepEqual(await page.locator('#f').evaluate(el => [...new FormData(el as HTMLFormElement)]), [['v', '40']], 'read-only submits, disabled does not');
  await page.close();
});

test('setting value from script clamps and snaps without firing events', async () => {
  const page = await slider('step="5"');
  await watch(page);
  await page.locator('#s').evaluate(async el => { (el as any).value = 47; await (el as any).updateComplete; });
  assert.equal(await val(page), 45);
  assert.equal(await thumb(page).inputValue(), '45');
  await page.locator('#s').evaluate(async el => { (el as any).value = 500; await (el as any).updateComplete; });
  assert.equal(await val(page), 100);
  assert.deepEqual(await log(page), []);
  await page.close();
});

test('an external <label for> and the visible label focus the first thumb', async () => {
  const page = await open('<label id="l" for="s">External volume</label><sp-slider id="s"></sp-slider>');
  assert.equal(await thumb(page, 'External volume').count(), 1, 'the external label names the thumb');
  await page.locator('#l').click();
  assert.equal(await page.evaluate(() => document.activeElement?.id), 's');
  assert.equal(await thumb(page, 'External volume').evaluate(el => el === (el.getRootNode() as ShadowRoot).activeElement), true);
  await page.close();
});

test('show-value renders the formatted value and follows the keyboard', async () => {
  const page = await slider('value="30" show-value');
  await page.locator('#before').focus(); await page.keyboard.press('Tab'); await page.keyboard.press('ArrowRight');
  assert.match(await page.locator('#s').evaluate(el => el.shadowRoot!.querySelector('.value')!.textContent!), /31/);
  await page.close();
});

test('a fine pointer grows the thumb on hover and presses it while grabbed; keys and reduced motion never scale it', async () => {
  const page = await slider('value="50"');
  const state = () => page.locator('#s').evaluate(async el => { const t = el.shadowRoot!.querySelector('ui-slider-thumb') as HTMLElement, fill = el.shadowRoot!.querySelector('ui-slider-indicator') as HTMLElement; await Promise.all(t.getAnimations().map(a => a.finished.catch(() => undefined))); return { scale: getComputedStyle(t).scale, thumbMoves: getComputedStyle(t).transitionProperty, fill: getComputedStyle(fill).transitionDuration }; });
  let v = await state();
  assert.deepEqual(v, { scale: 'none', thumbMoves: 'scale', fill: '0s' }, 'only the thumb scale transitions; position and fill are direct');
  await thumb(page).focus(); await page.keyboard.press('ArrowRight');
  assert.equal((await state()).scale, 'none', 'a keyboard change does not scale the thumb');
  const box = await page.locator('#s').evaluate(el => { const r = el.shadowRoot!.querySelector('ui-slider-thumb')!.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await page.mouse.move(box.x, box.y);
  assert.equal((await state()).scale, '1.1');
  await page.mouse.down();
  const pressed = Number((await state()).scale);
  assert.ok(pressed > 1 && pressed < 1.1, `grabbing presses the hovered size: ${pressed}`);
  await page.mouse.up();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.mouse.move(box.x + 1, box.y);
  assert.equal((await state()).scale, 'none', 'reduced motion removes the scale');
  await page.close();
});
