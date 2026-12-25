import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Browser, Page } from 'playwright-core';
import type { Server } from 'node:http';
import { launch, startServer, setAttrs, themeAttrs, parseColor, expectedColor, close } from './harness';
import type { TokenSourceV2 } from '@spartan/token-tools/figma-tokens';

const source: TokenSourceV2 = JSON.parse(readFileSync('tokens/source.json', 'utf8'));
let browser: Browser, server: Server, base: string;
before(async () => { ({ server, base } = await startServer()); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });

const open = async (markup: string) => {
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  await page.goto(`${base}/iframe.html?id=components-date-picker--styles&viewMode=story`);
  await page.waitForFunction(() => !!customElements.get('sp-date-picker') && !!customElements.get('ui-date-picker'));
  await page.evaluate(markup => {
    document.getElementById('storybook-root')!.hidden = true;
    let fixture = document.getElementById('date-picker-test-root');
    if (!fixture) { fixture = document.createElement('div'); fixture.id = 'date-picker-test-root'; document.body.append(fixture); }
    fixture.innerHTML = markup;
  }, markup);
  await page.locator('#d').evaluate(async el => { await (el as any).updateComplete; });
  await page.waitForFunction(() => (document.querySelector('#d') as HTMLElement).shadowRoot!.querySelector('[data-slot=date-picker]'));
  return page;
};
const value = (p: Page) => p.locator('#d').evaluate(el => (el as any).value);
const isOpen = (p: Page) => p.locator('#d').evaluate(el => (el as any).open);
const active = (p: Page) => p.locator('#d').evaluate(el => { const a = el.shadowRoot!.activeElement; return a ? (a.getAttribute('value') ?? a.getAttribute('part')) : null; });
const data = (p: Page) => p.locator('form').evaluate(el => [...new FormData(el as HTMLFormElement)]);
const track = (p: Page) => p.locator('#d').evaluate(el => { (el as any).events = []; for (const n of ['input', 'change']) el.addEventListener(n, () => (el as any).events.push(n)); });
const events = (p: Page) => p.locator('#d').evaluate(el => (el as any).events);
const settle = (p: Page) => p.locator('#d').evaluate(async el => { await Promise.all(el.shadowRoot!.getAnimations().map(a => a.finished.catch(() => {}))); });

test('typing commits on Enter as an ISO value with one input and change, and typing alone stays inside', async () => {
  const p = await open('<form><sp-date-picker id="d" label="Due date" name="due" today="2026-10-16" locale="en-US"></sp-date-picker></form>');
  await track(p);
  const input = p.locator('#date-picker-test-root').getByRole('textbox', { name: 'Due date' });
  assert.equal(await input.getAttribute('placeholder'), 'MM/DD/YYYY');
  await input.click();
  await p.keyboard.type('10/16/2026');
  assert.deepEqual(await events(p), [], 'typing fires nothing on the host');
  await p.keyboard.press('Enter');
  assert.equal(await value(p), '2026-10-16');
  assert.deepEqual(await events(p), ['input', 'change']);
  assert.deepEqual(await data(p), [['due', '2026-10-16']]);
  await input.fill('');
  await input.press('Tab');
  assert.equal(await value(p), '');
  assert.deepEqual(await data(p), []);
  await p.close();
});

test('the trigger opens the dialog on the selected date; a pick closes it back to the trigger; Escape and Alt+ArrowDown work', async () => {
  const p = await open('<sp-date-picker id="d" label="Due date" value="2026-10-16" today="2026-10-16" locale="en-US"></sp-date-picker>');
  await track(p);
  const trigger = p.locator('#date-picker-test-root').getByRole('button', { name: 'Choose date' });
  assert.equal(await trigger.getAttribute('aria-haspopup'), 'dialog');
  await trigger.focus();
  await p.keyboard.press('Enter');
  await p.waitForFunction(() => (document.querySelector('#d') as any).open);
  await p.waitForFunction(() => (document.querySelector('#d') as HTMLElement).shadowRoot!.activeElement?.getAttribute('value') === '2026-10-16');
  await p.keyboard.press('ArrowRight');
  await p.keyboard.press('PageDown');
  assert.equal(await active(p), '2026-11-17');
  await p.keyboard.press('Enter');
  await p.waitForFunction(() => !(document.querySelector('#d') as any).open);
  assert.equal(await value(p), '2026-11-17');
  assert.equal(await active(p), 'trigger');
  assert.deepEqual(await events(p), ['input', 'change']);
  await p.keyboard.press('Space');
  await p.waitForFunction(() => (document.querySelector('#d') as any).open);
  await p.keyboard.press('Escape');
  await p.waitForFunction(() => !(document.querySelector('#d') as any).open);
  assert.equal(await active(p), 'trigger');
  await p.locator('#date-picker-test-root').getByRole('textbox', { name: 'Due date' }).focus();
  await p.keyboard.press('Alt+ArrowDown');
  await p.waitForFunction(() => (document.querySelector('#d') as any).open);
  assert.deepEqual(await events(p), ['input', 'change']);
  await p.close();
});

test('range mode types each end, rejects an end before the start, and submits both ends', async () => {
  const p = await open('<form><sp-date-picker id="d" label="Stay" mode="range" start-name="from" end-name="to" today="2026-10-16" locale="en-US"></sp-date-picker><button>Send</button></form>');
  await p.evaluate(() => { (window as any).sent = 0; document.querySelector('form')!.addEventListener('submit', e => { e.preventDefault(); (window as any).sent++; }); });
  const start = p.locator('#date-picker-test-root').getByRole('textbox', { name: 'Stay, Start date' }), end = p.locator('#date-picker-test-root').getByRole('textbox', { name: 'Stay, End date' });
  await start.fill('10/12/2026'); await start.press('Enter');
  assert.equal(await value(p), '', 'the range waits for both ends');
  await end.fill('10/10/2026'); await end.press('Enter');
  assert.equal(await p.locator('#d').evaluate(el => (el as any).validity.badInput), true);
  await p.locator('#date-picker-test-root').getByRole('button', { name: 'Send' }).click();
  assert.equal(await p.evaluate(() => (window as any).sent), 0);
  await end.fill('10/16/2026'); await end.press('Enter');
  assert.equal(await value(p), '2026-10-12,2026-10-16');
  assert.deepEqual(await data(p), [['from', '2026-10-12'], ['to', '2026-10-16']]);
  await p.locator('#date-picker-test-root').getByRole('button', { name: 'Send' }).click();
  assert.equal(await p.evaluate(() => (window as any).sent), 1);
  await p.locator('#d').evaluate(el => { el.removeAttribute('start-name'); el.removeAttribute('end-name'); el.setAttribute('name', 'stay'); });
  await p.waitForTimeout(30);
  assert.deepEqual(await data(p), [['stay', '2026-10-12'], ['stay', '2026-10-16']]);
  await p.close();
});

test('required and bad input block submit, reset restores the default and clears bad text, a disabled fieldset omits data', async () => {
  const p = await open('<form><fieldset><sp-date-picker id="d" label="Due date" name="due" value="2026-10-16" required today="2026-10-16" locale="en-US"></sp-date-picker></fieldset><button>Send</button><button type="reset">Reset</button></form>');
  await p.evaluate(() => { (window as any).sent = 0; document.querySelector('form')!.addEventListener('submit', e => { e.preventDefault(); (window as any).sent++; }); });
  const input = p.locator('#date-picker-test-root').getByRole('textbox', { name: 'Due date' });
  await input.fill('nonsense'); await input.press('Enter');
  assert.equal(await p.locator('#d').evaluate(el => (el as any).validationMessage), 'Enter a valid date.');
  await p.locator('#date-picker-test-root').getByRole('button', { name: 'Send' }).click();
  assert.equal(await p.evaluate(() => (window as any).sent), 0);
  assert.equal(await p.locator('#d').evaluate(el => el.shadowRoot!.querySelector('.field')!.hasAttribute('data-invalid')), true, 'a blocked submit shows the error');
  await p.locator('#date-picker-test-root').getByRole('button', { name: 'Reset' }).click();
  await p.waitForTimeout(30);
  assert.equal(await value(p), '2026-10-16');
  assert.equal(await input.inputValue(), '10/16/2026');
  assert.equal(await p.locator('#d').evaluate(el => (el as any).validity.valid), true);
  await input.fill(''); await input.press('Tab');
  assert.equal(await p.locator('#d').evaluate(el => (el as any).validity.valueMissing), true);
  await p.locator('#d').evaluate(async el => { (el as any).value = '2026-10-20'; await (el as any).updateComplete; });
  await p.locator('fieldset').evaluate(el => (el as HTMLFieldSetElement).disabled = true);
  await p.waitForTimeout(30);
  assert.deepEqual(await data(p), []);
  assert.equal(await input.isDisabled(), true);
  assert.equal(await p.locator('#date-picker-test-root').getByRole('button', { name: 'Choose date' }).isDisabled(), true);
  await p.close();
});

test('presets choose their range, mark the selected one and close; carriers update live', async () => {
  const p = await open('<sp-date-picker id="d" label="Created" mode="range" today="2026-10-16" locale="en-US"><sp-date-picker-preset value="2026-10-10,2026-10-16">Last 7 days</sp-date-picker-preset><sp-date-picker-preset value="2026-09-17,2026-10-16">Last 30 days</sp-date-picker-preset></sp-date-picker>');
  await p.locator('#date-picker-test-root').getByRole('button', { name: 'Choose date' }).click();
  await p.waitForFunction(() => (document.querySelector('#d') as any).open);
  assert.equal(await p.locator('#date-picker-test-root').getByRole('group', { name: 'Presets' }).count(), 1);
  await p.locator('#date-picker-test-root').getByRole('button', { name: 'Last 7 days' }).click();
  await p.waitForFunction(() => !(document.querySelector('#d') as any).open);
  assert.equal(await value(p), '2026-10-10,2026-10-16');
  await p.locator('#d sp-date-picker-preset').first().evaluate(el => { el.textContent = 'Past week'; });
  await p.waitForTimeout(30);
  await p.locator('#date-picker-test-root').getByRole('button', { name: 'Choose date' }).click();
  await p.waitForFunction(() => (document.querySelector('#d') as any).open);
  assert.equal(await p.locator('#date-picker-test-root').getByRole('button', { name: 'Past week' }).getAttribute('aria-pressed'), 'true');
  await p.close();
});

test('the popup enters from the field and leaves faster, reduced motion fades only, and it fits 320 px in RTL', async () => {
  const p = await open('<div dir="rtl"><sp-date-picker id="d" label="Due date" value="2026-10-16" today="2026-10-16" locale="en-US" months="2" mode="range"></sp-date-picker></div>');
  const popup = p.locator('#d .popup');
  await p.locator('#date-picker-test-root').getByRole('button', { name: 'Choose date' }).click();
  await p.waitForFunction(() => (document.querySelector('#d') as any).open);
  const enter = await popup.evaluate(el => { const s = getComputedStyle(el); return { props: s.transitionProperty, duration: s.transitionDuration, origin: s.transformOrigin }; });
  assert.equal(enter.props, 'opacity, scale, translate');
  assert.equal(enter.duration, '0.2s, 0.2s, 0.2s');
  await settle(p);
  await p.keyboard.press('Escape');
  const exit = await popup.evaluate(el => ({ ending: el.hasAttribute('data-ending-style'), duration: getComputedStyle(el).transitionDuration }));
  if (exit.ending) assert.equal(exit.duration, '0.15s');
  await p.waitForFunction(() => !(document.querySelector('#d') as any).open);
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.setViewportSize({ width: 320, height: 700 });
  await p.locator('#date-picker-test-root').getByRole('button', { name: 'Choose date' }).click();
  await p.waitForFunction(() => (document.querySelector('#d') as any).open);
  assert.equal(await popup.evaluate(el => getComputedStyle(el).transitionProperty), 'opacity');
  await settle(p);
  const box = await popup.boundingBox();
  assert.ok(box && box.x >= 0 && box.x + box.width <= 320, JSON.stringify(box));
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await p.close();
});

test('all Styles, schemes and densities keep Field geometry and System colors for the picked day; forced colors stay legible', async () => {
  const p = await open('<sp-date-picker id="d" label="Due date" value="2026-10-16" today="2026-10-16" locale="en-US"></sp-date-picker>');
  for (const style of ['Atlas', 'Selene', 'Helios', 'Ares'])
    for (const theme of ['Light', 'Dark', 'Light High Contrast', 'Dark High Contrast'])
      for (const density of ['Relaxed', 'Compact']) {
        await setAttrs(p, { style, primary: 'Purple', density, ...themeAttrs(theme) });
        const field = await p.locator('#d .field').evaluate(el => ({ h: el.getBoundingClientRect().height, radius: getComputedStyle(el).borderRadius }));
        assert.equal(field.h, density === 'Relaxed' ? 40 : 32);
        assert.equal(field.radius, ({ Atlas: '8px', Selene: '12px', Helios: '9999px', Ares: '0px' })[style]);
        await p.locator('#date-picker-test-root').getByRole('button', { name: 'Choose date' }).click();
        await p.waitForFunction(() => (document.querySelector('#d') as any).open);
        await settle(p); await p.waitForTimeout(200);
        const bg = await p.locator('#d ui-calendar-day[value="2026-10-16"]').evaluate(el => getComputedStyle(el).backgroundColor);
        assert.ok(close(parseColor(bg), expectedColor(source, 'semantic-color.color.system.control.default', { style, 'semantic-color': theme, primary: 'Purple', density })), `${style} ${theme}`);
        await p.keyboard.press('Escape');
        await p.waitForFunction(() => !(document.querySelector('#d') as any).open);
      }
  await p.emulateMedia({ forcedColors: 'active' });
  await p.locator('#date-picker-test-root').getByRole('button', { name: 'Choose date' }).click();
  await p.waitForFunction(() => (document.querySelector('#d') as any).open);
  const v = await p.locator('#d ui-calendar-day[value="2026-10-16"]').evaluate(el => [getComputedStyle(el).backgroundColor, getComputedStyle(el).color]);
  assert.notEqual(v[0], v[1]);
  await p.close();
});
