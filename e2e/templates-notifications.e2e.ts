// Real-input checks for sp-notifications against the built Storybook: Tab order, Enter and Space on the row
// actions, pointer hits on the 44px Mark as read target, live arrivals with the count tick and announcement,
// the popover variant's open and close with focus return, and the reduced motion path.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright-core';
import type { Server } from 'node:http';
import { launch, openCanvas, setMarkup, startServer } from './harness';
import { focusLeaf } from './keys';
import { prep } from './overlay';

let browser: Browser, server: Server, base: string;
before(async () => { ({ server, base } = await startServer()); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });

const ITEMS = JSON.stringify([
  { id: 'n1', actor: { name: 'Maya Chen' }, action: 'mentioned you in', target: { label: 'Q3 roadmap', href: '#q3' }, time: '-4m', mention: true },
  { id: 'n2', actor: { name: 'Jonas Weber' }, action: 'invited you to', target: { label: 'Growth team', href: '#growth' }, time: '-38m', kind: 'invite' },
  { id: 'n3', actor: { name: 'Leo Martins' }, action: 'commented on', target: { label: 'Pricing page', href: '#pricing' }, time: '-1d', read: true },
]).replace(/'/g, '&#39;');

const open = async (attrs = '', reducedMotion: 'reduce' | 'no-preference' = 'no-preference'): Promise<Page> => {
  const page = await openCanvas(browser, base, 'templates-notifications--empty');
  await prep(page);
  await page.emulateMedia({ reducedMotion });
  await page.waitForFunction(() => customElements.get('sp-notifications'));
  await setMarkup(page, `<button id="before">Before</button><div style="inline-size:420px"><sp-notifications id="n" ${attrs} items='${ITEMS}'></sp-notifications></div><button id="after">After</button>`);
  await page.waitForFunction(() => !!(document.getElementById('n') as any)?.shadowRoot?.querySelector('sp-tabs'));
  await page.evaluate(() => {
    (window as any).events = [];
    for (const type of ['sp-notifications-read', 'sp-notifications-respond', 'sp-notifications-open'])
      document.addEventListener(type, e => { (window as any).events.push(type + ':' + JSON.stringify((e as CustomEvent).detail.ids ?? (e as CustomEvent).detail.id)); if (type === 'sp-notifications-open') e.preventDefault(); });
  });
  return page;
};
const events = (page: Page) => page.evaluate(() => (window as any).events as string[]);
const unread = (page: Page) => page.evaluate(() => (document.getElementById('n') as any).unreadCount as number);
const live = (page: Page) => page.evaluate(() => document.getElementById('n')!.shadowRoot!.querySelector('[role="status"]')!.textContent);
/** The class of the element that holds focus inside the host's shadow root, through nested shadow roots. */
const focused = (page: Page) => page.locator('#n').evaluate(el => {
  let at: Element | null = el.shadowRoot!.activeElement;
  while (at?.shadowRoot?.activeElement && at.getRootNode() !== el.shadowRoot) at = at.shadowRoot.activeElement;
  return at ? `${at.localName}.${at.className}`.trim() : '';
});
const inner = (page: Page, selector: string) => page.locator('#n').evaluateHandle((el, s) => el.shadowRoot!.querySelector(s), selector);

test('items arrive from the JSON attribute, Tab reaches Mark all read, and Enter marks everything read with an announcement', async () => {
  const page = await open();
  assert.equal(await unread(page), 2);
  await page.locator('#before').focus();
  await page.keyboard.press('Tab');
  assert.equal(await focused(page), 'sp-button.hit mark-all');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => (document.getElementById('n') as any).unreadCount === 0);
  assert.deepEqual(await events(page), ['sp-notifications-read:["n1","n2"]']);
  await page.waitForFunction(() => document.getElementById('n')!.shadowRoot!.querySelector('[role="status"]')!.textContent === 'All notifications marked as read.');
  await page.close();
});

test('the unread dot sits in a 44px Mark as read button that a pointer can hit at its edge', async () => {
  const page = await open();
  const box = await (await inner(page, '[data-id="n1"] .mark-read')).asElement()!.boundingBox();
  assert.ok(box && box.width >= 44 && box.height >= 44, `target ${box?.width}x${box?.height}`);
  // Near the corner of the target, well away from the 8px dot.
  await page.mouse.click(box!.x + 8, box!.y + box!.height - 8);
  await page.waitForFunction(() => !(document.getElementById('n') as any).shadowRoot.querySelector('[data-id="n1"]').hasAttribute('data-unread'));
  assert.equal(await unread(page), 1);
  // The dot fades with an interruptible transition instead of vanishing.
  const dot = await page.locator('#n').evaluate(el => getComputedStyle(el.shadowRoot!.querySelector('[data-id="n1"] .dot')!).transitionProperty);
  assert.match(dot, /opacity/);
  await page.close();
});

test('Space on Accept responds to an invite and keeps focus in the row', async () => {
  const page = await open();
  await (await inner(page, '[data-id="n2"] sp-button')).asElement()!.focus();
  await page.keyboard.press('Space');
  await page.waitForFunction(() => (document.getElementById('n') as any).items.find((i: any) => i.id === 'n2').response === 'accepted');
  assert.deepEqual(await events(page), ['sp-notifications-respond:"n2"']);
  assert.equal((await focusLeaf(page)).name, 'Accepted');
  await page.close();
});

test('opening a target link fires a cancelable open event and marks the item read', async () => {
  const page = await open();
  await (await inner(page, '[data-id="n1"] .target')).asElement()!.click();
  assert.deepEqual(await events(page), ['sp-notifications-open:"n1"', 'sp-notifications-read:["n1"]']);
  assert.equal(new URL(page.url()).hash, '');
  await page.close();
});

test('push() lands on top, opens its row, ticks the bell count and speaks politely', async () => {
  const page = await open('variant="popover"');
  const count = () => page.locator('#n').evaluate(el => el.shadowRoot!.querySelector('.count')?.textContent?.trim());
  assert.equal(await count(), '2');
  await page.locator('#n').evaluate((el: any) => el.push({ id: 'live', actor: { name: 'Sam Okafor' }, action: 'shared', target: { label: 'Churn analysis' }, time: Date.now() }));
  assert.equal(await count(), '3');
  const tick = await page.locator('#n').evaluate(el => getComputedStyle(el.shadowRoot!.querySelector('.tick')!).animationName);
  assert.equal(tick, 'tick');
  const row = await page.locator('#n').evaluate(el => { const r = el.shadowRoot!.querySelector('.item')!; return { id: (r as HTMLElement).dataset.id, arrived: r.hasAttribute('data-arrived'), anim: getComputedStyle(r).animationName }; });
  assert.deepEqual(row, { id: 'live', arrived: true, anim: 'open' });
  await page.waitForFunction(() => document.getElementById('n')!.shadowRoot!.querySelector('[role="status"]')!.textContent === 'New notification: Sam Okafor shared Churn analysis.');
  assert.match(await live(page) ?? '', /Sam Okafor/);
  await page.close();
});

test('the bell opens the panel with Enter, Escape closes it and focus returns to the bell', async () => {
  const page = await open('variant="popover"');
  await page.waitForFunction(() => document.getElementById('n')!.shadowRoot!.querySelector('sp-popover')!.shadowRoot!.querySelector('ui-popover-content')?.getAttribute('data-slot') === 'popover-content');
  await page.locator('#before').focus();
  await page.keyboard.press('Tab');
  assert.equal((await focusLeaf(page)).name, 'Notifications, 2 unread');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => (document.getElementById('n') as any).open === true);
  await page.waitForFunction(() => (document.getElementById('n') as any).shadowRoot.querySelector('.popover-content .item').getBoundingClientRect().height > 0);
  // Focus moved into the panel.
  await page.waitForFunction(() => document.getElementById('n')!.shadowRoot!.activeElement?.classList.contains('mark-all'));
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => (document.getElementById('n') as any).open === false);
  await page.waitForFunction(() => { let el: Element | null = document.activeElement; while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement; return el?.getAttribute('aria-label') === 'Notifications, 2 unread'; });
  await page.close();
});

test('with reduced motion an arrival only fades and the entrance has no stagger', async () => {
  const page = await open('animate', 'reduce');
  await page.locator('#n').evaluate((el: any) => el.push({ id: 'live', actor: { name: 'Hana Kim' }, action: 'shared', time: Date.now() }));
  const frames = await page.locator('#n').evaluate(el => el.shadowRoot!.querySelector('.item .row')!.getAnimations().flatMap(a => (a.effect as KeyframeEffect).getKeyframes().map(k => Object.keys(k).filter(p => !['offset', 'easing', 'composite', 'computedOffset'].includes(p)))).flat());
  assert.ok(frames.includes('opacity'));
  assert.ok(!frames.includes('translate'), `moved: ${frames}`);
  await page.close();
});
