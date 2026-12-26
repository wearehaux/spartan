// Real keyboard and pointer checks for sp-plan-picker against the built Storybook: native radio arrows, Tab order,
// the cycle switch with its digit roll and savings badge, keyboard changes being instant, reduced motion, the
// JSON attribute path that the docs examples use, and a 320 px container.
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

const PLANS = JSON.stringify([
  { id: 'starter', name: 'Starter', monthly: 0, annual: 0, features: ['Up to 3 projects'] },
  { id: 'team', name: 'Team', monthly: 25, annual: 20, recommended: true, features: ['Unlimited projects'] },
  { id: 'business', name: 'Business', monthly: 60, annual: 48, features: ['SAML single sign-on'] },
]).replace(/'/g, '&#39;');
const PICKER = (attrs = '') => `<button id="before">Before</button><sp-plan-picker id="p" plans='${PLANS}' ${attrs}></sp-plan-picker><button id="after">After</button>`;

const open = async (markup: string, reducedMotion: 'reduce' | 'no-preference' = 'no-preference'): Promise<Page> => {
  const page = await openCanvas(browser, base, 'templates-plan-picker--default');
  await page.emulateMedia({ reducedMotion });
  await prep(page);
  await setMarkup(page, markup);
  await page.waitForFunction(() => document.getElementById('p')?.shadowRoot?.querySelectorAll('input[type=radio]').length === 3);
  await page.evaluate(() => {
    (window as any).events = [];
    for (const type of ['sp-plan-picker-change', 'sp-plan-picker-cycle-change', 'sp-plan-picker-select'])
      document.addEventListener(type, e => (window as any).events.push(`${type.replace('sp-plan-picker-', '')}:${JSON.stringify((e as CustomEvent).detail)}`));
    (window as any).instant = false;
    new MutationObserver(() => { if (document.getElementById('p')!.hasAttribute('data-instant')) (window as any).instant = true; }).observe(document.getElementById('p')!, { attributes: true });
  });
  return page;
};
const events = (page: Page) => page.evaluate(() => (window as any).events as string[]);
const value = (page: Page) => page.evaluate(() => (document.getElementById('p') as any).value);
const sr = (page: Page, id: string) => page.evaluate(id => document.getElementById('p')!.shadowRoot!.getElementById(`price-${id}`)!.textContent!.trim(), id);

test('Tab reaches the cycle switch, then the checked tier; arrows check tiers; Tab and Enter press its action', async () => {
  const page = await open(PICKER());
  await page.locator('#before').focus();
  await page.keyboard.press('Tab');
  assert.equal((await focusLeaf(page)).name.includes('Monthly'), true);
  // Native radio group: one stop, on the checked tier, between the actions in DOM order.
  await page.keyboard.press('Tab');
  assert.equal((await focusLeaf(page)).tag, 'button', 'the Starter action');
  await page.keyboard.press('Tab');
  assert.deepEqual(await focusLeaf(page), { tag: 'input', role: '', name: 'Team', id: '' });
  await page.keyboard.press('ArrowRight');
  assert.equal(await value(page), 'business');
  assert.equal((await focusLeaf(page)).name, 'Business');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  assert.equal(await value(page), 'starter');
  assert.equal(await page.evaluate(() => (window as any).instant), true, 'keyboard changes skip the transitions');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Tab');
  assert.equal((await focusLeaf(page)).tag, 'button');
  await page.keyboard.press('Enter');
  assert.deepEqual(await events(page), [
    'change:{"plan":"business","cycle":"monthly"}', 'change:{"plan":"team","cycle":"monthly"}', 'change:{"plan":"starter","cycle":"monthly"}', 'change:{"plan":"team","cycle":"monthly"}', 'select:{"plan":"team","cycle":"monthly","price":25}',
  ]);
  await page.close();
});

test('a pointer switch to Annual rolls the digits and shows the savings badge; the roll is a transition', async () => {
  const page = await open(PICKER());
  const annual = page.locator('#p sp-segmented-control [part~=item][value=annual]');
  await annual.click();
  await page.waitForFunction(() => (document.getElementById('p') as any).cycle === 'annual');
  assert.match(await sr(page, 'team'), /^\$20 per month\. Billed \$240 yearly\.$/);
  const roll = await page.evaluate(() => {
    const strip = document.getElementById('p')!.shadowRoot!.querySelectorAll('.plan')[1].querySelector('.strip') as HTMLElement;
    const s = getComputedStyle(strip);
    return { duration: s.transitionDuration, property: s.transitionProperty, d: strip.style.getPropertyValue('--_d') };
  });
  assert.deepEqual(roll, { duration: '0.4s', property: 'translate', d: '2' });
  const badge = page.locator('#p .savings');
  assert.equal(await badge.getAttribute('data-shown'), '');
  assert.equal(await badge.textContent(), 'Save 20%');
  await page.waitForFunction(() => getComputedStyle(document.getElementById('p')!.shadowRoot!.querySelector('.savings')!).opacity === '1');
  assert.equal(await page.evaluate(() => (window as any).instant), false);
  assert.deepEqual(await events(page), ['cycle-change:{"cycle":"annual"}']);
  // Clicking anywhere on a card checks it.
  await page.locator('#p .plan').nth(2).locator('.features').click();
  assert.equal(await value(page), 'business');
  await page.close();
});

test('reduced motion: no roll, no slide; the badge only fades', async () => {
  const page = await open(PICKER('cycle="annual" animate'), 'reduce');
  const s = await page.evaluate(() => {
    const root = document.getElementById('p')!.shadowRoot!;
    const strip = getComputedStyle(root.querySelector('.strip')!), badge = getComputedStyle(root.querySelector('.savings')!), plan = getComputedStyle(root.querySelector('.plan')!);
    return { strip: strip.transitionProperty + ' ' + strip.transitionDuration, badge: badge.transitionProperty, scale: badge.scale, plan: plan.animationName };
  });
  assert.deepEqual(s, { strip: 'none 0s', badge: 'opacity, visibility', scale: '1', plan: 'sp-plan-fade' });
  await page.close();
});

test('current plan, compact list and a 320 px container', async () => {
  const page = await open(`<div style="inline-size:320px">${PICKER('layout="list" current="starter"')}</div>`);
  const info = await page.evaluate(() => {
    const el = document.getElementById('p')!, root = el.shadowRoot!;
    const first = root.querySelector('.plan')!;
    return { overflow: el.scrollWidth <= 320, disabled: first.querySelector('sp-button')!.hasAttribute('disabled'), text: first.querySelector('sp-button')!.textContent!.replace(/\s+/g, ' ').trim(), features: root.querySelectorAll('.features').length };
  });
  assert.deepEqual(info, { overflow: true, disabled: true, text: 'Current plan, billed monthly', features: 0 });
  await page.close();
});
