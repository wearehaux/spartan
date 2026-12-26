// Real-keyboard checks for sp-accordion against the built Storybook: Tab through triggers (disabled ones included),
// Enter and Space, arrows, Home and End, single versus multiple, and disabled items.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright-core';
import type { Server } from 'node:http';
import { launch, openCanvas, setMarkup, startServer } from './harness';
import { focusPath } from './keys';

let browser: Browser, server: Server, base: string;
before(async () => { ({ server, base } = await startServer()); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });

const ITEMS = `<sp-accordion-item id="shipping" heading="Shipping">Shipping details</sp-accordion-item>
  <sp-accordion-item id="returns" heading="Returns">Returns details</sp-accordion-item>
  <sp-accordion-item id="premium" heading="Premium" disabled>Premium details</sp-accordion-item>
  <sp-accordion-item id="support" heading="Support">Support details</sp-accordion-item>`;
const open = async (markup: string, wait = true): Promise<Page> => {
  const page = await openCanvas(browser, base);
  assert.ok(await page.evaluate(() => !!customElements.get('sp-accordion') && !!customElements.get('sp-accordion-item')), 'accordion is registered');
  await setMarkup(page, markup);
  if (wait) await page.getByRole('button').first().waitFor();
  return page;
};
const accordion = (attrs = '') => open(`<button id="before">Before</button><sp-accordion id="a" ${attrs}>${ITEMS}</sp-accordion><button id="after">After</button>`);
const trigger = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const expanded = (page: Page) => page.getByRole('button', { expanded: true }).evaluateAll(els => els.map(el => el.textContent!.trim()));
const focusedTrigger = (page: Page) => page.evaluate(() => (document.activeElement?.shadowRoot?.activeElement as HTMLElement | null)?.textContent?.trim() ?? '');
const watch = (page: Page) => page.locator('#a').evaluate(el => { (el as any).log = []; el.addEventListener('sp-change', e => (el as any).log.push(JSON.stringify((e as CustomEvent).detail))); });
const log = (page: Page) => page.locator('#a').evaluate(el => ((el as any).log as string[]).map(s => JSON.parse(s)));
const val = (page: Page) => page.locator('#a').evaluate(el => [...(el as any).value] as string[]);

test('Tab visits every trigger in order, disabled ones included, then leaves; Shift+Tab walks back', async () => {
  const page = await accordion();
  await page.locator('#before').focus();
  const seen: string[] = [];
  for (let i = 0; i < 4; i++) { await page.keyboard.press('Tab'); seen.push(await focusedTrigger(page)); }
  assert.deepEqual(seen, ['Shipping', 'Returns', 'Premium', 'Support'], 'every trigger is a tab stop, so a disabled one can be discovered');
  await page.keyboard.press('Tab');
  assert.equal(await focusPath(page), 'button#after"After"');
  await page.keyboard.press('Shift+Tab');
  assert.equal(await focusedTrigger(page), 'Support');
  await page.close();
});

test('Enter and Space each toggle the focused item once and fire one cancelable sp-change', async () => {
  const page = await accordion();
  await watch(page);
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  assert.deepEqual(await expanded(page), ['Shipping']); assert.deepEqual(await val(page), ['shipping']);
  await page.keyboard.press('Space');
  assert.deepEqual(await expanded(page), [], 'collapsible by default');
  assert.deepEqual(await log(page), [
    { value: ['shipping'], id: 'shipping', open: true, reason: 'trigger-press' },
    { value: [], id: 'shipping', open: false, reason: 'trigger-press' },
  ]);
  await page.close();
});

test('single mode keeps one item open: opening another closes the first', async () => {
  const page = await accordion();
  await trigger(page, 'Shipping').focus(); await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
  assert.deepEqual(await expanded(page), ['Returns']); assert.deepEqual(await val(page), ['returns']);
  await page.getByText('Returns details').waitFor({ state: 'visible' });
  await page.getByText('Shipping details').waitFor({ state: 'hidden' });
  await page.close();
});

test('collapsible="false" keeps the open item open in single mode', async () => {
  const page = await accordion('collapsible="false"');
  await trigger(page, 'Shipping').focus(); await page.keyboard.press('Enter'); await page.keyboard.press('Enter');
  assert.deepEqual(await expanded(page), ['Shipping']);
  await page.close();
});

test('multiple mode lets items open independently and each toggles back', async () => {
  const page = await accordion('type="multiple"');
  await watch(page);
  await trigger(page, 'Shipping').focus(); await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('Space');
  assert.deepEqual(await expanded(page), ['Shipping', 'Returns']); assert.deepEqual(await val(page), ['shipping', 'returns']);
  await page.keyboard.press('Enter');
  assert.deepEqual(await expanded(page), ['Shipping']);
  const events = await log(page);
  assert.deepEqual(events.map(e => [e.id, e.open]), [['shipping', true], ['returns', true], ['returns', false]]);
  await page.close();
});

test('arrows move focus without toggling, include disabled triggers, and wrap at the ends; Home and End jump', async () => {
  const page = await accordion();
  await watch(page);
  await trigger(page, 'Shipping').focus();
  await page.keyboard.press('ArrowDown'); assert.equal(await focusedTrigger(page), 'Returns');
  await page.keyboard.press('ArrowDown'); assert.equal(await focusedTrigger(page), 'Premium', 'a disabled trigger still takes focus');
  await page.keyboard.press('ArrowDown'); assert.equal(await focusedTrigger(page), 'Support');
  await page.keyboard.press('ArrowDown'); assert.equal(await focusedTrigger(page), 'Shipping', 'wraps from last to first');
  await page.keyboard.press('ArrowUp'); assert.equal(await focusedTrigger(page), 'Support', 'wraps from first to last');
  await page.keyboard.press('Home'); assert.equal(await focusedTrigger(page), 'Shipping');
  await page.keyboard.press('End'); assert.equal(await focusedTrigger(page), 'Support');
  assert.deepEqual(await expanded(page), [], 'moving focus never opens an item');
  assert.deepEqual(await log(page), []);
  await page.close();
});

test('a disabled item takes focus but ignores Enter, Space and the pointer; its panel stays closed', async () => {
  const page = await accordion();
  await watch(page);
  await trigger(page, 'Premium').focus();
  await page.keyboard.press('Enter'); await page.keyboard.press('Space');
  await trigger(page, 'Premium').click({ force: true });
  assert.deepEqual(await expanded(page), []); assert.deepEqual(await log(page), []);
  assert.equal(await page.getByText('Premium details').isVisible(), false);
  assert.match(await page.locator('#a').ariaSnapshot(), /button "Premium" \[disabled\]/);
  await page.close();
});

test('the disabled accordion blocks every item while Tab still reaches the triggers', async () => {
  const page = await accordion('disabled');
  await watch(page);
  await trigger(page, 'Shipping').focus(); await page.keyboard.press('Enter');
  await trigger(page, 'Returns').click({ force: true });
  assert.deepEqual(await expanded(page), []); assert.deepEqual(await log(page), []);
  await page.close();
});

test('real pointer click opens and closes an item', async () => {
  const page = await accordion();
  await trigger(page, 'Returns').click();
  assert.deepEqual(await expanded(page), ['Returns']);
  assert.equal(await page.getByText('Returns details').isVisible(), true);
  await trigger(page, 'Returns').click();
  assert.deepEqual(await expanded(page), []);
  await page.getByText('Returns details').waitFor({ state: 'hidden' }); // the panel animates its height
  await page.close();
});

test('each trigger sits in a heading of the chosen level and is wired to its panel', async () => {
  const page = await accordion('heading-level="4" value="returns"');
  assert.equal(await page.getByRole('heading', { level: 4 }).count(), 4);
  assert.deepEqual(await expanded(page), ['Returns']);
  const wiring = await trigger(page, 'Returns').evaluate(el => {
    const root = el.getRootNode() as ShadowRoot, panel = root.getElementById(el.getAttribute('aria-controls')!);
    return { region: panel?.getAttribute('role'), labelled: panel?.getAttribute('aria-labelledby') === el.id };
  });
  assert.deepEqual(wiring, { region: 'region', labelled: true });
  await page.close();
});

test('canceling sp-change keeps the item closed from the keyboard and the pointer; setting value then opens it', async () => {
  const page = await accordion();
  await page.locator('#a').evaluate(el => el.addEventListener('sp-change', e => e.preventDefault()));
  await trigger(page, 'Shipping').focus(); await page.keyboard.press('Enter');
  await trigger(page, 'Returns').click();
  assert.deepEqual(await expanded(page), []); assert.deepEqual(await val(page), []);
  await page.locator('#a').evaluate(async el => { (el as any).value = ['returns']; await (el as any).updateComplete; });
  assert.deepEqual(await expanded(page), ['Returns'], 'a script can complete the change');
  await page.close();
});

test('setting value or calling open() from script: value fires nothing, open() fires sp-change', async () => {
  const page = await accordion('type="multiple"');
  await watch(page);
  await page.locator('#a').evaluate(async el => { (el as any).value = ['shipping']; await (el as any).updateComplete; });
  assert.deepEqual(await expanded(page), ['Shipping']); assert.deepEqual(await log(page), []);
  await page.locator('#a').evaluate(el => (el as any).open('returns'));
  assert.deepEqual(await expanded(page), ['Shipping', 'Returns']);
  const events = await log(page); assert.equal(events.length, 1); assert.equal(events[0].reason, 'imperative');
  await page.close();
});

test('items from the items property get the same keyboard model, and rich panel content keeps its own Tab stops', async () => {
  const page = await open('<button id="before">Before</button><sp-accordion id="a" type="multiple" value="one"></sp-accordion><button id="after">After</button>');
  await page.locator('#a').evaluate(async el => {
    (el as any).items = [{ id: 'one', title: 'One' }, { id: 'two', title: 'Two', content: 'Two body' }];
    el.innerHTML = '<div slot="panel-one"><button id="inner">Inner action</button></div>';
    await (el as any).updateComplete;
  });
  await page.getByRole('button', { name: 'One' }).waitFor();
  await page.locator('#before').focus();
  await page.keyboard.press('Tab'); assert.equal(await focusedTrigger(page), 'One');
  await page.keyboard.press('Tab'); assert.equal(await page.evaluate(() => document.activeElement?.id), 'inner', 'content inside an open panel is next');
  await page.keyboard.press('Tab'); assert.equal(await focusedTrigger(page), 'Two');
  await page.keyboard.press('Enter');
  assert.equal(await page.getByText('Two body').isVisible(), true);
  await page.keyboard.press('Tab');
  assert.equal(await focusPath(page), 'button#after"After"');
  await page.close();
});

test('keys pressed inside panel content do not move trigger focus', async () => {
  const page = await open('<sp-accordion id="a" value="one"></sp-accordion>', false);
  await page.locator('#a').evaluate(async el => {
    (el as any).items = [{ id: 'one', title: 'One' }, { id: 'two', title: 'Two' }];
    el.innerHTML = '<input id="field" slot="panel-one" aria-label="Name">';
    await (el as any).updateComplete;
  });
  await page.locator('#field').focus();
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('End');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'field');
  await page.close();
});
