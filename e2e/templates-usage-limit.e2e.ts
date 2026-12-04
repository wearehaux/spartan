// Real-input checks for sp-usage-limit against the built Storybook: real Tab and arrow keys on the cap slider, a
// real mouse drag, Save by keyboard, the expanding warning and reduced motion.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright-core';
import type { Server } from 'node:http';
import { launch, openCanvas, setMarkup, startServer } from './harness';
import { focusLeaf } from './keys';

// The focused control inside the template, by its visible text (sp-button keeps its label in a slot).
const focusedText = (page: Page) => page.evaluate(() => document.getElementById('u')!.shadowRoot!.activeElement?.textContent?.replace(/\s+/g, ' ').trim() ?? '');
import { prep } from './overlay';

let browser: Browser, server: Server, base: string;
before(async () => { ({ server, base } = await startServer()); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });

const open = async (attrs = 'spend="1240" forecast="2180" cap="2500"', reduced = false): Promise<Page> => {
  const page = await openCanvas(browser, base, 'templates-usage-limit--read-only');
  await prep(page);
  if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForFunction(() => customElements.get('sp-usage-limit'));
  await setMarkup(page, `<button id="before">Before</button><div style="inline-size:480px"><sp-usage-limit id="u" ${attrs}></sp-usage-limit></div>`);
  await page.waitForFunction(() => document.getElementById('u')!.shadowRoot!.querySelector('sp-slider')?.shadowRoot?.querySelector('ui-slider-thumb input'));
  await page.evaluate(() => {
    (window as any).events = [];
    document.addEventListener('sp-usage-limit-input', e => (window as any).events.push(['input', (e as CustomEvent).detail.cap]));
    document.addEventListener('sp-usage-limit-save', e => (window as any).events.push(['save', (e as CustomEvent).detail.cap, (e as CustomEvent).detail.previous]));
  });
  return page;
};
const read = (page: Page) => page.evaluate(() => {
  const el = document.getElementById('u') as any;
  return { draft: el.draft as number, cap: el.cap as number, status: el.getAttribute('status') as string, open: el.shadowRoot.querySelector('.notice').hasAttribute('data-open') as boolean };
});

test('arrow keys on the cap slider open the warning at once, and Save by keyboard emits the new cap', async () => {
  const page = await open();
  await page.locator('#before').focus();
  await page.keyboard.press('Tab');
  assert.equal((await focusLeaf(page)).tag, 'input');
  for (let i = 0; i < 8; i++) await page.keyboard.press('ArrowLeft');
  let s = await read(page);
  assert.equal(s.draft, 2100);
  assert.equal(s.status, 'forecast-over');
  assert.equal(s.open, true);
  // Keyboard changes are instant: the cap marker has no transition while the user drives it.
  assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('u')!.shadowRoot!.querySelector('.cap')!).transitionDuration), '0s');
  // Tab passes Reset and lands on Save.
  await page.keyboard.press('Tab');
  assert.equal(await focusedText(page), 'Reset');
  await page.keyboard.press('Tab');
  assert.equal(await focusedText(page), 'Save limit');
  await page.keyboard.press('Enter');
  s = await read(page);
  assert.equal(s.cap, 2100);
  const events = await page.evaluate(() => (window as any).events as unknown[][]);
  assert.deepEqual(events.at(-1), ['save', 2100, 2500]);
  assert.ok(events.filter(e => e[0] === 'input').length >= 8);
  await page.close();
});

test('a mouse drag moves the cap and the warning closes again above the forecast', async () => {
  const page = await open();
  const track = (await page.locator('#u').locator('sp-slider').locator('ui-slider-track').boundingBox())!;
  const y = track.y + track.height / 2;
  // The scale is 0 to 5,000: start at the thumb (2,500) and drag to about 2,000.
  await page.mouse.move(track.x + track.width * 0.5, y);
  await page.mouse.down();
  await page.mouse.move(track.x + track.width * 0.4, y, { steps: 4 });
  let s = await read(page);
  assert.ok(s.draft < 2180, `draft ${s.draft}`);
  assert.equal(s.open, true);
  await page.mouse.move(track.x + track.width * 0.7, y, { steps: 4 });
  await page.mouse.up();
  s = await read(page);
  assert.ok(s.draft > 2180, `draft ${s.draft}`);
  assert.equal(s.status, 'within');
  assert.equal(s.open, false);
  // The closed notice keeps its content while it collapses, inert.
  assert.equal(await page.evaluate(() => document.getElementById('u')!.shadowRoot!.querySelector('sp-alert')!.hasAttribute('inert')), true);
  await page.close();
});

test('over limit says so in the badge and a danger alert, and read only blocks changes', async () => {
  const page = await open('spend="2640" forecast="4100" cap="2500" readonly');
  const s = await read(page);
  assert.equal(s.status, 'over');
  assert.equal(await page.evaluate(() => document.getElementById('u')!.shadowRoot!.querySelector('sp-badge')!.textContent!.trim()), 'Over limit');
  assert.equal(await page.evaluate(() => document.getElementById('u')!.shadowRoot!.querySelector('sp-alert')!.getAttribute('tone')), 'danger');
  await page.locator('#before').focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowRight');
  assert.equal((await read(page)).draft, 2500);
  assert.equal(await page.evaluate(() => document.getElementById('u')!.shadowRoot!.querySelectorAll('sp-button').length), 0);
  await page.close();
});

test('reduced motion removes the marker glide and the notice keeps only a fade', async () => {
  const page = await open(undefined, true);
  const t = await page.evaluate(() => {
    const root = document.getElementById('u')!.shadowRoot!;
    return { marker: getComputedStyle(root.querySelector('.cap')!).transitionProperty, notice: getComputedStyle(root.querySelector('.notice')!).transitionProperty };
  });
  assert.equal(t.notice, 'opacity');
  assert.notEqual(t.marker, 'translate');
  await page.close();
});
