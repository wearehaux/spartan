// Real-keyboard checks for sp-alert against the built Storybook: Tab to the dismiss button, Enter and Space dismiss,
// the cancelable dismiss event, live-region roles, and Tab order with slotted actions.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright-core';
import type { Server } from 'node:http';
import { launch, openCanvas, setMarkup, startServer } from './harness';
import { focusPath } from './keys';

let browser: Browser, server: Server, base: string;
before(async () => { ({ server, base } = await startServer()); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });

const open = async (markup: string): Promise<Page> => {
  const page = await openCanvas(browser, base);
  assert.ok(await page.evaluate(() => !!customElements.get('sp-alert')), 'sp-alert is registered');
  await setMarkup(page, markup);
  await page.locator('sp-alert').first().evaluate(el => (el as any).updateComplete);
  return page;
};
const alert = (attrs = '', inner = '<span slot="title">Heads up</span>Your trial ends tomorrow.') => open(`<button id="before">Before</button><sp-alert id="a" ${attrs}>${inner}</sp-alert><button id="after">After</button>`);
const dismissBtn = (page: Page) => page.getByRole('button', { name: 'Dismiss' });
const watch = (page: Page) => page.locator('#a').evaluate(el => { (el as any).count = 0; el.addEventListener('dismiss', () => (el as any).count++); });
const count = (page: Page) => page.locator('#a').evaluate(el => (el as any).count as number);
const isOpen = (page: Page) => page.locator('#a').evaluate(el => (el as any).open as boolean);

test('Tab reaches the dismiss button; Enter dismisses once, hides the alert and fires one bubbling, composed dismiss', async () => {
  const page = await alert('dismissible');
  await page.evaluate(() => { (window as any).seen = []; document.addEventListener('dismiss', e => (window as any).seen.push([e.bubbles, e.composed, e.cancelable, (e.target as Element).id])); });
  await watch(page);
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  assert.equal(await focusPath(page), 'sp-alert#a > button""', 'the dismiss button is the only tab stop in the alert');
  await page.keyboard.press('Enter');
  assert.equal(await count(page), 1); assert.equal(await isOpen(page), false);
  assert.deepEqual(await page.evaluate(() => (window as any).seen), [[true, true, true, 'a']]);
  assert.equal(await page.locator('#a').getAttribute('open'), null, 'open is reflected');
  assert.equal(await page.getByText('Your trial ends tomorrow.').isVisible(), false);
  assert.equal(await dismissBtn(page).isVisible(), false, 'the dismiss button leaves with the alert');
  await page.close();
});

test('Space dismisses too, as on any native button', async () => {
  const page = await alert('dismissible');
  await watch(page);
  await dismissBtn(page).focus(); await page.keyboard.press('Space');
  assert.equal(await count(page), 1); assert.equal(await isOpen(page), false);
  await page.close();
});

test('canceling the dismiss event keeps the alert open and focus on the button; a second try can then dismiss', async () => {
  const page = await alert('dismissible');
  await page.locator('#a').evaluate(el => { (el as any).block = true; el.addEventListener('dismiss', e => { if ((el as any).block) e.preventDefault(); }); });
  await watch(page);
  await page.locator('#before').focus(); await page.keyboard.press('Tab'); await page.keyboard.press('Enter');
  assert.equal(await count(page), 1); assert.equal(await isOpen(page), true);
  assert.equal(await page.getByText('Your trial ends tomorrow.').isVisible(), true);
  assert.equal(await focusPath(page), 'sp-alert#a > button""', 'focus stays on the dismiss button');
  await page.locator('#a').evaluate(el => ((el as any).block = false));
  await page.keyboard.press('Space');
  assert.equal(await count(page), 2); assert.equal(await isOpen(page), false);
  await page.close();
});

test('a real pointer click dismisses, and a canceled click keeps the alert open', async () => {
  const page = await alert('dismissible');
  await page.locator('#a').evaluate(el => el.addEventListener('dismiss', e => e.preventDefault(), { once: true }));
  await watch(page);
  await dismissBtn(page).click();
  assert.equal(await isOpen(page), true);
  await dismissBtn(page).click();
  assert.equal(await isOpen(page), false); assert.equal(await count(page), 2);
  await page.close();
});

test('an alert without dismissible has no button and no Tab stop; open can be set again to bring it back', async () => {
  const page = await alert();
  assert.equal(await page.getByRole('button', { name: 'Dismiss' }).count(), 0);
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  assert.equal(await focusPath(page), 'button#after"After"');
  await page.locator('#a').evaluate(async el => { (el as any).dismissible = true; (el as any).open = false; await (el as any).updateComplete; });
  assert.equal(await page.getByText('Your trial ends tomorrow.').isVisible(), false);
  await page.locator('#a').evaluate(async el => { (el as any).open = true; await (el as any).updateComplete; });
  assert.equal(await page.getByText('Your trial ends tomorrow.').isVisible(), true);
  assert.equal(await dismissBtn(page).isVisible(), true);
  await page.close();
});

test('slotted actions come before the dismiss button in Tab order, and Shift+Tab reverses it', async () => {
  const page = await alert('dismissible', '<span slot="title">Update</span>A new version is ready.<button slot="actions" id="act1">Reload</button><a slot="actions" id="act2" href="#x">Notes</a>');
  await page.locator('#before').focus();
  await page.keyboard.press('Tab'); assert.equal(await page.evaluate(() => document.activeElement?.id), 'act1');
  await page.keyboard.press('Tab'); assert.equal(await page.evaluate(() => document.activeElement?.id), 'act2');
  await page.keyboard.press('Tab'); assert.equal(await focusPath(page), 'sp-alert#a > button""');
  await page.keyboard.press('Tab'); assert.equal(await focusPath(page), 'button#after"After"');
  await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Shift+Tab');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'act2');
  await page.close();
});

test('the live-region role is status for every tone but danger, which is alert; alert-role overrides and none removes it', async () => {
  const page = await open(['neutral', 'info', 'success', 'warning', 'danger'].map(t => `<sp-alert id="${t}" tone="${t}">Message ${t}</sp-alert>`).join('')
    + '<sp-alert id="forced" tone="info" alert-role="alert">Forced</sp-alert><sp-alert id="none" tone="danger" alert-role="none">Silent</sp-alert>');
  const roles = await page.locator('sp-alert').evaluateAll(els => els.map(el => [el.id, el.shadowRoot!.querySelector('.base')!.getAttribute('role')]));
  assert.deepEqual(roles, [['neutral', 'status'], ['info', 'status'], ['success', 'status'], ['warning', 'status'], ['danger', 'alert'], ['forced', 'alert'], ['none', null]]);
  assert.equal(await page.getByRole('alert').count(), 2); assert.equal(await page.getByRole('status').count(), 4);
  await page.close();
});

test('the tone is named in text, not by color alone; neutral and no-icon have no glyph; a custom tone label wins', async () => {
  const page = await open('<sp-alert id="w" tone="warning">Careful</sp-alert><sp-alert id="n" tone="neutral">Plain</sp-alert><sp-alert id="x" tone="danger" no-icon>Quiet</sp-alert><sp-alert id="c" tone="success" tone-label="Saved">Done</sp-alert>');
  assert.equal(await page.locator('#w').getByRole('img', { name: 'Warning' }).count(), 1);
  assert.equal(await page.locator('#c').getByRole('img', { name: 'Saved' }).count(), 1);
  assert.equal(await page.locator('#n').getByRole('img').count(), 0);
  assert.equal(await page.locator('#x').getByRole('img').count(), 0);
  await page.close();
});

test('the dismiss label is customizable and the dismiss button has a visible focus ring from the keyboard', async () => {
  const page = await alert('dismissible dismiss-label="Close notice"');
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  assert.equal(await page.getByRole('button', { name: 'Close notice' }).count(), 1);
  const ring = await page.locator('#a').evaluate(el => { const b = el.shadowRoot!.querySelector('.dismiss')!, s = getComputedStyle(b), a = getComputedStyle(b, '::after'); return { matches: b.matches(':focus-visible'), outline: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0, after: a.content !== 'none' && a.borderTopStyle !== 'none' }; });
  assert.equal(ring.matches, true);
  assert.ok(ring.outline || ring.after, JSON.stringify(ring));
  await page.close();
});

test('motion: an alert added after page load fades in once, a reopened alert plays it again, and reduced motion keeps only the fade', async () => {
  const page = await alert();
  const state = () => page.locator('#a').evaluate(el => { const b = el.shadowRoot!.querySelector('.base')!; return { entering: b.hasAttribute('data-entering'), name: getComputedStyle(b).animationName }; });
  const rest = () => page.waitForFunction(() => !document.querySelector('#a')!.shadowRoot!.querySelector('.base')!.hasAttribute('data-entering'));
  // Added after load: it enters, then the marker clears so it rests with no animation.
  await rest();
  assert.deepEqual(await state(), { entering: false, name: 'none' });
  // Reopened: the enter plays again.
  await page.locator('#a').evaluate(async el => { (el as any).open = false; await (el as any).updateComplete; (el as any).open = true; await (el as any).updateComplete; });
  assert.deepEqual(await state(), { entering: true, name: 'alert-enter' });
  await rest();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('#a').evaluate(async el => { (el as any).open = false; await (el as any).updateComplete; (el as any).open = true; await (el as any).updateComplete; });
  assert.deepEqual(await state(), { entering: true, name: 'alert-fade' });
  await rest();
  await page.close();
});
