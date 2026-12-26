// Real-keyboard and real-mouse checks for sp-avatar-group against the built Storybook. The overflow button lives in
// this component's shadow root and the avatars are slotted light DOM; story tests use synthetic events and cannot Tab
// into the shadow root, so the tab order, Enter and Space, the hidden extras and the mirrored overlap are proven here.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright-core';
import type { Server } from 'node:http';
import { launch, openCanvas, setAttrs, setMarkup, startServer } from './harness';
import { focusLeaf, focusPath } from './keys';
import { fieldRadius, prep, STYLES } from './overlay';

let browser: Browser, server: Server, base: string;
before(async () => { ({ server, base } = await startServer()); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });

const PEOPLE = ['Ada Lovelace', 'Grace Hopper', 'Katherine Johnson', 'Alan Turing', 'Margaret Hamilton'];
const avatars = (names = PEOPLE) => names.map(name => `<sp-avatar name="${name}"></sp-avatar>`).join('');
const group = async (attrs = 'max="3" interactive-overflow', inner = avatars()): Promise<Page> => {
  const page = await openCanvas(browser, base);
  await prep(page);
  await page.addStyleTag({ content: 'body{margin:0}' });
  await setMarkup(page, `<button id="before">Before</button><sp-avatar-group id="g" label="Collaborators" ${attrs}>${inner}</sp-avatar-group><button id="after">After</button>`);
  await page.locator('#g').evaluate(el => (el as any).updateComplete);
  await page.locator('#g').evaluate(el => { (el as any).log = []; el.addEventListener('sp-avatar-group-overflow', e => { const d = (e as CustomEvent).detail; (el as any).log.push(`${d.count}:${d.items.map((i: any) => i.name).join('|')}`); }); });
  return page;
};
const log = (page: Page) => page.locator('#g').evaluate(el => (el as any).log as string[]);
const settle = (page: Page) => page.locator('#g').evaluate(el => (el as any).updateComplete);
const summary = (page: Page) => page.locator('#g').evaluate(el => el.shadowRoot!.querySelector('.sr')?.textContent?.trim() ?? null);
const overflowText = (page: Page) => page.locator('#g').evaluate(el => el.shadowRoot!.querySelector('.overflow-text')?.textContent?.trim() ?? null);
// Left edges of the shown avatars and of the overflow control, in document order.
const xs = (page: Page) => page.locator('#g').evaluate(el => {
  const rect = (e: Element) => { const r = e.getBoundingClientRect(); return { left: Math.round(r.left), right: Math.round(r.right), w: Math.round(r.width) }; };
  return { avatars: [...el.children].filter(c => c.localName === 'sp-avatar' && !c.hasAttribute('hidden')).map(rect), hidden: [...el.children].filter(c => c.hasAttribute('hidden')).map(rect), overflow: el.shadowRoot!.querySelector('.overflow') ? rect(el.shadowRoot!.querySelector('.overflow')!) : null };
});

test('Tab reaches the overflow button once, between the surrounding controls; the avatars themselves are not tab stops', async () => {
  const page = await group();
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  assert.deepEqual(await focusLeaf(page).then(f => [f.tag, f.name]), ['button', 'and 2 more']);
  assert.equal(await focusPath(page), 'sp-avatar-group#g > button"+2"', 'focus is the button in the shadow root, whose visible text is +2');
  await page.keyboard.press('Tab'); assert.equal((await focusLeaf(page)).id, 'after');
  await page.keyboard.press('Shift+Tab'); assert.equal((await focusLeaf(page)).name, 'and 2 more');
  await page.keyboard.press('Shift+Tab'); assert.equal((await focusLeaf(page)).id, 'before');
  await page.close();
});

test('Enter, Space and a real click on the overflow button fire sp-avatar-group-overflow with the hidden count and people', async () => {
  const page = await group();
  const button = page.locator('#g').getByRole('button', { name: 'and 2 more' });
  await button.focus(); await page.keyboard.press('Enter'); await page.keyboard.press('Space'); await button.click();
  assert.deepEqual(await log(page), Array(3).fill('2:Alan Turing|Margaret Hamilton'));
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'g', 'focus stays on the button');
  await page.close();
});

test('without interactive-overflow there is no button, no extra tab stop, and a click fires nothing', async () => {
  const page = await group('max="3"');
  assert.equal(await page.locator('#g').evaluate(el => !!el.shadowRoot!.querySelector('button')), false);
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  assert.equal((await focusLeaf(page)).id, 'after');
  const o = (await xs(page)).overflow!; await page.mouse.click(o.left + o.w / 2, 20);
  assert.deepEqual(await log(page), []);
  assert.equal(await overflowText(page), '+2');
  await page.close();
});

test('the accessible summary names the people and the hidden count, and the visual stack is hidden from assistive technology', async () => {
  const page = await group('max="3"');
  assert.equal(await summary(page), 'Ada Lovelace, Grace Hopper, Katherine Johnson and 2 more');
  assert.equal(await page.locator('#g').evaluate(el => el.shadowRoot!.querySelector('.stack')!.getAttribute('aria-hidden')), 'true');
  assert.match(await page.locator('#g').ariaSnapshot(), /group "Collaborators"/);
  await page.locator('#g').evaluate(el => el.removeAttribute('max')); await settle(page);
  assert.equal(await summary(page), 'Ada Lovelace, Grace Hopper, Katherine Johnson, Alan Turing and Margaret Hamilton');
  await page.locator('#g').evaluate(el => ((el as any).summary = 'Five collaborators')); await settle(page);
  assert.equal(await summary(page), 'Five collaborators', 'summary replaces the generated text');
  await page.close();
  const interactive = await group();
  assert.equal(await summary(interactive), 'Ada Lovelace, Grace Hopper, Katherine Johnson', 'with the button, the summary stops before it so the two read as one sentence');
  await interactive.close();
});

test('adding and removing slotted avatars updates the +N text, the button name, the count in the event and the summary', async () => {
  const page = await group();
  await page.locator('#g').evaluate(el => el.insertAdjacentHTML('beforeend', '<sp-avatar name="Linus Torvalds"></sp-avatar>')); await settle(page);
  await page.waitForFunction(() => document.querySelector('#g')!.shadowRoot!.querySelector('.overflow-text')!.textContent!.trim() === '+3');
  const button = page.locator('#g').getByRole('button', { name: 'and 3 more' });
  await button.focus(); await page.keyboard.press('Enter');
  assert.deepEqual(await log(page), ['3:Alan Turing|Margaret Hamilton|Linus Torvalds']);
  await page.locator('#g').evaluate(el => { el.children[4].remove(); el.children[3].remove(); el.children[3].remove(); }); await settle(page);
  await page.waitForFunction(() => !document.querySelector('#g')!.shadowRoot!.querySelector('.overflow'));
  assert.equal(await page.locator('#g').evaluate(el => !!el.shadowRoot!.querySelector('button')), false, 'no overflow when nothing is hidden');
  await page.locator('#g').evaluate(el => el.insertAdjacentHTML('beforeend', Array.from({ length: 100 }, () => '<sp-avatar name="Extra"></sp-avatar>').join(''))); await settle(page);
  await page.waitForFunction(() => document.querySelector('#g')!.shadowRoot!.querySelector('.overflow-text')?.textContent?.trim() === '99+');
  await page.close();
});

test('max shows that many avatars plus the overflow, hides the rest with no box, and a higher max shows them again', async () => {
  const page = await group('max="3"');
  let g = await xs(page);
  assert.equal(g.avatars.length, 3); assert.equal(g.hidden.length, 2);
  assert.ok(g.hidden.every(h => h.w === 0), 'hidden avatars take no space');
  assert.ok(g.overflow && g.overflow.left >= g.avatars[2].left, 'the +N sits after the shown avatars');
  await page.locator('#g').evaluate(el => ((el as any).max = 5)); await settle(page);
  g = await xs(page);
  assert.equal(g.avatars.length, 5); assert.equal(g.overflow, null);
  await page.locator('#g').evaluate(el => ((el as any).max = 0)); await settle(page);
  assert.equal((await xs(page)).avatars.length, 5, 'max 0 shows everyone');
  await page.close();
});

test('avatars overlap by the spacing step and the stack mirrors under dir=rtl', async () => {
  const page = await group('max="3" interactive-overflow');
  const pitch = (g: Awaited<ReturnType<typeof xs>>) => g.avatars.slice(1).map((a, i) => g.avatars[i].left - a.left);
  let g = await xs(page);
  assert.equal(g.avatars[0].w, 40);
  assert.deepEqual(g.avatars.slice(1).map((a, i) => a.left - g.avatars[i].left), [30, 30], 'default spacing overlaps 25 percent of a 40px avatar');
  for (const [spacing, step] of [['tight', 24], ['loose', 36]] as const) {
    await page.locator('#g').evaluate((el, s) => el.setAttribute('spacing', s), spacing); await settle(page);
    g = await xs(page); assert.deepEqual(g.avatars.slice(1).map((a, i) => a.left - g.avatars[i].left), [step, step], spacing);
  }
  await page.locator('#g').evaluate(el => el.setAttribute('spacing', 'default'));
  await page.evaluate(() => { document.documentElement.dir = 'rtl'; }); await settle(page);
  g = await xs(page);
  assert.deepEqual(pitch(g), [30, 30], 'rtl: each next avatar sits 30px to the left of the previous one');
  assert.ok(g.overflow!.left < g.avatars[2].left, 'rtl: the +N is the leftmost');
  await page.close();
});

test('stack order decides which avatar paints on top where two overlap', async () => {
  const page = await group('max="3"');
  const topAt = () => page.evaluate(() => { const g = document.querySelector('#g')!, [a, b] = [...g.children] as HTMLElement[]; const r = b.getBoundingClientRect(), x = r.left + 3, y = r.top + r.height / 2; return document.elementFromPoint(x, y) === b ? 'second' : document.elementFromPoint(x, y) === a ? 'first' : 'other'; });
  assert.equal(await topAt(), 'second', 'last-on-top: the later avatar covers the earlier one');
  await page.locator('#g').evaluate(el => el.setAttribute('stack-order', 'first-on-top')); await settle(page);
  assert.equal(await topAt(), 'first');
  await page.close();
});

test('avatar shape follows the Style field radius for square avatars, and the ring color follows the color scheme', async () => {
  const page = await group('max="3" shape="square"', PEOPLE.map(name => `<sp-avatar name="${name}" shape="square"></sp-avatar>`).join(''));
  const read = () => page.locator('#g').evaluate(el => { const s = getComputedStyle(el.children[0]); return { radius: parseFloat(s.borderTopLeftRadius), ring: s.boxShadow, size: el.children[0].getBoundingClientRect().width }; });
  for (const style of STYLES) { await setAttrs(page, { style }); const r = await read(); assert.equal(r.radius, Math.min(parseFloat(fieldRadius(style)), r.size / 4), style); }
  await setAttrs(page, { style: 'Atlas' });
  const light = (await read()).ring; await setAttrs(page, { 'color-scheme': 'Dark' });
  await page.waitForFunction(light => getComputedStyle(document.querySelector('#g')!.children[0]).boxShadow !== light, light);
  await page.close();
});
