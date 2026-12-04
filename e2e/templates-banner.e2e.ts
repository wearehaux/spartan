// Real keyboard and pointer checks for sp-banner against the built Storybook.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright-core';
import type { Server } from 'node:http';
import { launch, openCanvas, setMarkup, startServer } from './harness';

let browser: Browser, server: Server, base: string;
before(async () => { ({ server, base } = await startServer()); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });

const open = async (attrs = '', reducedMotion: 'reduce' | 'no-preference' = 'no-preference'): Promise<Page> => {
  const page = await openCanvas(browser, base, 'templates-banner--default');
  page.setDefaultTimeout(8000);
  await page.emulateMedia({ reducedMotion });
  await page.waitForFunction(() => customElements.get('sp-banner'));
  await setMarkup(page, `<button id="before">Before</button><sp-banner id="b" tone="warning" heading="Your trial ends in 3 days" description="Add a billing method." primary-action="Upgrade plan" secondary-action="Compare plans" dismissible ${attrs}></sp-banner><button id="after">After</button>`);
  await page.locator('#b').evaluate(async el => { await (el as any).updateComplete; });
  await page.evaluate(() => { (window as any).events = []; for (const t of ['action', 'dismiss']) document.addEventListener('sp-banner-' + t, e => (window as any).events.push(t + ':' + ((e as CustomEvent).detail?.action ?? ''))); });
  return page;
};
const events = (p: Page) => p.evaluate(() => (window as any).events as string[]);

test('the banner is a named region; Tab reaches secondary, primary and dismiss in order; Enter activates', async () => {
  const p = await open();
  assert.equal(await p.getByRole('region', { name: 'Your trial ends in 3 days' }).count(), 1);
  await p.focus('#before');
  await p.keyboard.press('Tab');
  await p.keyboard.press('Enter');
  await p.keyboard.press('Tab');
  await p.keyboard.press('Enter');
  assert.deepEqual(await events(p), ['action:secondary', 'action:primary']);
  await p.keyboard.press('Tab');
  await p.keyboard.press('Enter');
  assert.deepEqual(await events(p), ['action:secondary', 'action:primary', 'dismiss:']);
  // A keyboard dismissal is instant: hidden and out of the accessibility tree at once.
  await p.waitForTimeout(80);
  assert.equal(await p.getByRole('region').count(), 0);
  assert.equal(await p.locator('#b').evaluate(el => getComputedStyle(el.shadowRoot!.querySelector('.frame')!).visibility), 'hidden');
  await p.close();
});

test('a pointer dismissal collapses the rows and fades; tone picks the primary button variant', async () => {
  const p = await open();
  assert.equal(await p.locator('#b').evaluate(el => el.shadowRoot!.querySelector('.primary')!.getAttribute('variant')), 'warning');
  const before = await p.locator('#b').evaluate(el => el.getBoundingClientRect().height);
  assert.ok(before > 40);
  await p.getByRole('button', { name: 'Dismiss' }).click();
  await p.waitForTimeout(450);
  assert.equal(await p.locator('#b').evaluate(el => Math.round(el.getBoundingClientRect().height)), 0);
  await p.locator('#b').evaluate((el: any) => el.show());
  await p.waitForTimeout(450);
  assert.ok(await p.locator('#b').evaluate(el => el.getBoundingClientRect().height) > 40);
  await p.close();
});

test('the line drawing draws in only with animate and is hidden from assistive technology', async () => {
  const p = await open('animate');
  const anim = await p.locator('#b').evaluate(el => [...el.shadowRoot!.querySelectorAll('.art path')].map(n => n.getAnimations().length));
  assert.ok(anim.every(n => n === 1));
  assert.equal(await p.locator('#b').evaluate(el => el.shadowRoot!.querySelector('.art')!.getAttribute('aria-hidden')), 'true');
  const still = await open('', 'reduce');
  assert.ok(await still.locator('#b').evaluate(el => [...el.shadowRoot!.querySelectorAll('.art path')].every(n => n.getAnimations().length === 0)));
  const reduced = await open('animate', 'reduce');
  assert.ok(await reduced.locator('#b').evaluate(el => [...el.shadowRoot!.querySelectorAll('.art path')].every(n => n.getAnimations().length === 0)), 'reduced motion shows the drawing at rest');
  await p.close(); await still.close(); await reduced.close();
});

test('dismiss has a 44px hit area; compact holds at 320px; RTL mirrors the art', async () => {
  const p = await open('variant="compact" dir="rtl"');
  await p.setViewportSize({ width: 320, height: 600 });
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= 320), true);
  const hit = await p.locator('#b').evaluate(el => { const b = el.shadowRoot!.querySelector('.dismiss')!; const r = b.getBoundingClientRect(); const a = getComputedStyle(b, '::after'); return Math.min(r.width - 2 * parseFloat(a.insetInlineStart), r.height - 2 * parseFloat(a.insetBlockStart)); });
  assert.ok(hit >= 44, String(hit));
  assert.equal(await p.locator('#b').evaluate(el => getComputedStyle(el.shadowRoot!.querySelector('.art')!).scale), '-1 1');
  await p.close();
});
