// Real-keyboard and real-mouse checks for sp-stepper against the built Storybook. The steps are native buttons in
// this component's shadow root; story tests use synthetic events and cannot Tab into it, so the tab order, Enter
// and Space, the locked steps of a linear flow, and the layout in each orientation and direction are proven here.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright-core';
import type { Server } from 'node:http';
import { launch, openCanvas, setAttrs, setMarkup, startServer } from './harness';
import { focusPath } from './keys';
import { buttonRadius, prep, STYLES } from './overlay';

let browser: Browser, server: Server, base: string;
before(async () => { ({ server, base } = await startServer()); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });

const STEPS = `<sp-step value="account" label="Account"></sp-step><sp-step value="shipping" label="Shipping"></sp-step><sp-step value="payment" label="Payment"></sp-step><sp-step value="review" label="Review"></sp-step>`;
const stepper = async (attrs = 'clickable current="shipping"', steps = STEPS, width = '720px'): Promise<Page> => {
  const page = await openCanvas(browser, base);
  await prep(page);
  await page.addStyleTag({ content: 'body{margin:0}' });
  await setMarkup(page, `<button id="before">Before</button><sp-stepper id="s" label="Checkout" ${attrs} style="display:block;inline-size:${width}">${steps}</sp-stepper><button id="after">After</button>`);
  await page.locator('#s').evaluate(el => (el as any).updateComplete);
  await page.locator('#s').evaluate(el => { (el as any).log = []; el.addEventListener('sp-step-change', e => { const d = (e as CustomEvent).detail; (el as any).log.push(`${d.from}>${d.to}:${d.fromIndex}>${d.toIndex}:${d.reason}`); }); });
  return page;
};
const log = (page: Page) => page.locator('#s').evaluate(el => (el as any).log as string[]);
const current = (page: Page) => page.locator('#s').evaluate(el => (el as any).currentValue as string);
const names = (page: Page) => page.locator('#s').evaluate(el => [...el.shadowRoot!.querySelectorAll('li')].map(li => `${li.getAttribute('data-value')}:${li.getAttribute('data-status')}:${li.querySelector('.step')!.localName}`));
// The accessible name of the focused step, resolved from its aria-labelledby the way a screen reader reads it.
const focused = (page: Page) => page.evaluate(() => {
  let el: Element | null | undefined = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  const ids = el?.getAttribute('aria-labelledby')?.split(' ') ?? [], root = el?.getRootNode() as Document | ShadowRoot;
  const text = ids.length ? ids.map(id => root.getElementById(id)?.textContent ?? '').join(' ') : el?.textContent ?? '';
  return text.replace(/\s+/g, ' ').replace(/ ,/g, ',').trim();
});
const step = (page: Page, label: string) => page.locator('#s').getByRole('button', { name: new RegExp(`^${label}\\b`) });
const tabs = async (page: Page, n: number, key = 'Tab') => { const seen: string[] = []; for (let i = 0; i < n; i++) { await page.keyboard.press(key); seen.push(await focused(page)); } return seen; };

test('Tab visits every pressable step in order and skips the current one, which is not a button; Shift+Tab walks back', async () => {
  const page = await stepper();
  assert.deepEqual(await names(page), ['account:complete:button', 'shipping:current:div', 'payment:upcoming:button', 'review:upcoming:button']);
  await page.locator('#before').focus();
  assert.deepEqual(await tabs(page, 4), ['Account, completed', 'Payment, not started', 'Review, not started', 'After']);
  assert.deepEqual(await tabs(page, 3, 'Shift+Tab'), ['Review, not started', 'Payment, not started', 'Account, completed']);
  assert.match(await focusPath(page), /^sp-stepper#s > button"Account/, 'focus is a real button inside the stepper shadow root');
  const snap = await page.locator('#s').ariaSnapshot();
  assert.match(snap, /navigation "Checkout"/);
  assert.deepEqual(await page.locator('#s').evaluate(el => [...el.shadowRoot!.querySelectorAll('li[aria-current]')].map(li => `${li.getAttribute('data-value')}=${li.getAttribute('aria-current')}`)), ['shipping=step'], 'exactly one step is aria-current=step');
  assert.equal(await page.locator('#s').evaluate(el => el.shadowRoot!.querySelector('li[aria-current=step] .step')!.localName), 'div', 'the current step is not focusable');
  await page.close();
});

test('Enter and Space on a step fire sp-step-change with from and to, then move the current step', async () => {
  const page = await stepper();
  await step(page, 'Payment').focus(); await page.keyboard.press('Enter');
  assert.equal(await current(page), 'payment');
  await step(page, 'Account').focus(); await page.keyboard.press('Space');
  assert.equal(await current(page), 'account');
  assert.deepEqual(await log(page), ['shipping>payment:1>2:item-press', 'payment>account:2>0:item-press']);
  assert.deepEqual(await names(page), ['account:current:div', 'shipping:upcoming:button', 'payment:upcoming:button', 'review:upcoming:button']);
  await page.close();
});

// Pressing a step makes it the current step, and the current step renders as a plain block instead of a button.
// The stepper moves focus onto the new current step (programmatic only, not a tab stop) so a keyboard user keeps their place.
test('after a keyboard press the focus stays inside the stepper instead of dropping to the page', async () => {
  const page = await stepper();
  await step(page, 'Payment').focus(); await page.keyboard.press('Enter');
  assert.equal(await current(page), 'payment');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 's');
  await page.close();
});

test('a real mouse click moves the step, and preventDefault keeps the current step', async () => {
  const page = await stepper();
  await step(page, 'Review').click();
  assert.equal(await current(page), 'review');
  await page.locator('#s').evaluate(el => el.addEventListener('sp-step-change', e => e.preventDefault()));
  await step(page, 'Account').click();
  assert.equal(await current(page), 'review', 'a canceled change keeps the step'); assert.equal((await log(page)).length, 2, 'it was still announced');
  await page.close();
});

test('without clickable the stepper only shows progress: no step is a tab stop and a click does nothing', async () => {
  const page = await stepper('current="shipping"');
  assert.deepEqual(await names(page), ['account:complete:div', 'shipping:current:div', 'payment:upcoming:div', 'review:upcoming:div']);
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  assert.equal(await focused(page), 'After');
  await page.locator('#s').getByText('Payment').first().click({ force: true });
  assert.deepEqual(await log(page), []);
  await page.close();
});

test('linear: steps past the first incomplete one are aria-disabled but focusable, and Enter, Space and clicks do nothing on them', async () => {
  const page = await stepper('clickable linear current="shipping"');
  const locked = await page.locator('#s').evaluate(el => [...el.shadowRoot!.querySelectorAll('button.step')].map(b => `${b.closest('li')!.getAttribute('data-value')}:${b.getAttribute('aria-disabled')}`));
  assert.deepEqual(locked, ['account:null', 'payment:true', 'review:true']);
  await page.locator('#before').focus();
  assert.deepEqual(await tabs(page, 3), ['Account, completed', 'Payment, not started', 'Review, not started']);
  await page.keyboard.press('Enter'); await page.keyboard.press('Space');
  // A real mouse click at the center of the aria-disabled step (Playwright's own click waits for it to be enabled).
  const at = await step(page, 'Review').boundingBox(); await page.mouse.click(at!.x + at!.width / 2, at!.y + at!.height / 2);
  assert.deepEqual(await log(page), []); assert.equal(await current(page), 'shipping');
  assert.equal(await focused(page), 'Review, not started', 'focus stays on the locked step');
  await step(page, 'Account').focus(); await page.keyboard.press('Enter');
  assert.deepEqual(await log(page), ['shipping>account:1>0:item-press'], 'a reachable step still works');
  await page.close();
});

test('linear: finishing a step unlocks the next, an optional step does not block, and an error does', async () => {
  const page = await stepper('clickable linear current="account"', `<sp-step value="a" label="One"></sp-step><sp-step value="b" label="Two" optional></sp-step><sp-step value="c" label="Three"></sp-step><sp-step value="d" label="Four"></sp-step>`);
  const lockedNow = () => page.locator('#s').evaluate(el => [...el.shadowRoot!.querySelectorAll('button.step')].map(b => b.getAttribute('aria-disabled') === 'true'));
  await page.locator('#s').evaluate(el => ((el as any).current = 'c')); await page.locator('#s').evaluate(el => (el as any).updateComplete);
  assert.deepEqual(await lockedNow(), [false, false, true], 'at Three, One and Two (optional) are reachable, Four is not');
  await page.locator('#s').evaluate(el => el.querySelector('sp-step[value=b]')!.setAttribute('status', 'error'));
  await page.waitForFunction(() => [...document.querySelector('#s')!.shadowRoot!.querySelectorAll('button.step')].some(b => /has an error/.test(b.textContent!)));
  assert.match(await step(page, 'Two').textContent() ?? '', /has an error/);
  await page.close();
});

test('compact draws indicators with a "Step 2 of 4" summary, and every label stays in the accessibility tree', async () => {
  const page = await stepper('clickable compact current="shipping"', STEPS, '320px');
  const summary = await page.locator('#s').evaluate(el => { const s = el.shadowRoot!.querySelector('.summary')!; return [s.querySelector('.count')!.textContent, s.querySelector('.name')!.textContent, s.getAttribute('aria-hidden'), s.getBoundingClientRect().width > 0]; });
  assert.deepEqual(summary, ['Step 2 of 4', 'Shipping', 'true', true]);
  const snap = await page.locator('#s').ariaSnapshot();
  for (const label of ['Account', 'Payment', 'Review']) assert.match(snap, new RegExp(`button "${label}`));
  const visible = await page.locator('#s').evaluate(el => [...el.shadowRoot!.querySelectorAll('.label')].every(l => { const r = l.getBoundingClientRect(); return r.width <= 1 || r.height <= 1; }));
  assert.equal(visible, true, 'labels are visually hidden');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await page.close();
});

test('horizontal lays steps in a row and vertical stacks them; direction mirrors the row', async () => {
  const pos = (page: Page) => page.locator('#s').evaluate(el => [...el.shadowRoot!.querySelectorAll('li')].map(li => { const r = li.getBoundingClientRect(); return { x: r.left, y: r.top }; }));
  const page = await stepper();
  let p = await pos(page);
  assert.ok(p.every((q, i) => i === 0 || (q.x > p[i - 1].x && Math.abs(q.y - p[0].y) < 2)), 'a row, left to right');
  await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
  p = await pos(page);
  assert.ok(p.every((q, i) => i === 0 || q.x < p[i - 1].x), 'right to left under dir=rtl');
  await page.evaluate(() => { document.documentElement.dir = 'ltr'; });
  await page.locator('#s').evaluate(el => el.setAttribute('orientation', 'vertical')); await page.locator('#s').evaluate(el => (el as any).updateComplete);
  p = await pos(page);
  assert.ok(p.every((q, i) => i === 0 || (q.y > p[i - 1].y && Math.abs(q.x - p[0].x) < 2)), 'a column');
  await page.locator('#before').focus();
  assert.deepEqual(await tabs(page, 3), ['Account, completed', 'Payment, not started', 'Review, not started'], 'the tab order is the same in the column');
  await page.close();
});

test('indicator shape follows the Style button radius and the indicator colors follow the color scheme', async () => {
  const page = await stepper();
  const read = () => page.locator('#s').evaluate(el => { const i = el.shadowRoot!.querySelector('li[data-status=upcoming] .indicator')!, s = getComputedStyle(i); return { radius: s.borderTopLeftRadius, bg: [s.backgroundColor, s.color, s.borderTopColor].join('|') }; });
  for (const style of STYLES) { await setAttrs(page, { style }); assert.equal((await read()).radius, buttonRadius(style), style); }
  await setAttrs(page, { style: 'Atlas' });
  const light = (await read()).bg; await setAttrs(page, { 'color-scheme': 'Dark' });
  await page.waitForFunction(light => { const s = getComputedStyle(document.querySelector('#s')!.shadowRoot!.querySelector('li[data-status=upcoming] .indicator')!); return [s.backgroundColor, s.color, s.borderTopColor].join('|') !== light; }, light);
  await page.close();
});
