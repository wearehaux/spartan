// Real-pointer and real-keyboard checks for sp-toaster and the imperative toast API against the built Storybook.
// Timers that pause on a real hover or a real focus, the F6 hotkey, Escape on a focused toast and the stack limit
// are behaviors synthetic story events cannot prove, so Playwright moves the mouse and presses the keys here.
// The page reaches the toast queue through the toaster a story already created, since the bundle exposes no global.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright-core';
import type { Server } from 'node:http';
import { launch, setAttrs, startServer } from './harness';
import { focusPath } from './keys';
import { look, prep, STYLES, surfaceRadius } from './overlay';

let browser: Browser, server: Server, base: string;
before(async () => { ({ server, base } = await startServer()); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });

// Opens a story only to borrow its `createToaster()` queue, then replaces the canvas with a toaster of our own on it.
const toaster = async (attrs = '', wrapper = ''): Promise<Page> => {
  const page = await browser.newPage();
  await page.goto(`${base}/iframe.html?id=components-toast--reduced-motion&viewMode=story`);
  await prep(page);
  await page.waitForFunction(() => document.body.classList.contains('sb-show-main') && !!(document.querySelector('sp-toaster') as any)?.toaster);
  await page.evaluate(`((attrs, wrapper) => {
    const q = document.querySelector('sp-toaster').toaster;
    window.q = q; window.dismissals = [];
    document.getElementById('storybook-root').innerHTML = '<div ' + wrapper + '><button id="before">Before</button><sp-toaster id="tz" ' + attrs + '></sp-toaster><button id="after">After</button></div>';
    const tz = document.querySelector('#tz');
    tz.toaster = q;
    tz.addEventListener('sp-toast-dismiss', e => window.dismissals.push(e.detail.reason + ':' + e.detail.title));
  })(${JSON.stringify(attrs)}, ${JSON.stringify(wrapper)})`);
  await page.waitForFunction(() => document.querySelector('#tz')!.shadowRoot!.querySelector('ui-toast-region')?.getAttribute('data-slot') === 'toast-region');
  return page;
};
type Q = { success(o: unknown): string; error(o: unknown): string; info(o: unknown): string; loading(o: unknown): string; warning(o: unknown): string; (o: unknown): string; update(id: string, o: unknown): boolean; dismiss(id?: string): void; toasts(): { id: string; type: string; duration: number; priority: string }[]; promise(p: Promise<unknown>, m: unknown, o?: unknown): string };
// Runs `fn` in the page against the toast queue. The function is serialized, so it cannot close over test variables: pass them as `arg`.
const call = <R, A = undefined>(page: Page, fn: (q: Q, arg: A) => R | Promise<R>, arg?: A): Promise<R> => page.evaluate(`(${fn.toString()})(window.q, ${JSON.stringify(arg ?? null)})`) as Promise<R>;
const titles = (page: Page) => page.locator('#tz').evaluate(el => [...el.shadowRoot!.querySelectorAll('ui-toast:not([data-ending-style])')].map(t => t.querySelector('ui-toast-title')!.textContent));
const count = (page: Page) => page.locator('#tz').evaluate(el => el.shadowRoot!.querySelectorAll('ui-toast').length);
// Settled means the stack holds `n` toasts that have finished sliding (a looping spinner does not count), so positions read afterwards are stable.
const settled = async (page: Page, n: number) => {
  await page.waitForFunction(n => { const t = [...document.querySelector('#tz')!.shadowRoot!.querySelectorAll('ui-toast')]; return t.length === n && t.every(x => !x.hasAttribute('data-starting-style') && !x.hasAttribute('data-ending-style') && x.getAnimations({ subtree: true }).every(a => a.effect!.getComputedTiming().iterations === Infinity)); }, n);
};
const gone = (page: Page) => page.waitForFunction(() => document.querySelector('#tz')!.shadowRoot!.querySelectorAll('ui-toast').length === 0);
const dismissals = (page: Page) => page.evaluate(() => (window as any).dismissals as string[]);
const toastBox = (page: Page, i = 0) => page.locator('#tz').evaluate((el, i) => { const r = el.shadowRoot!.querySelectorAll('ui-toast')[i].getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, left: r.left, right: r.right, top: r.top, bottom: r.bottom }; }, i);

test('a toast appears in a labelled notifications region with its tone, title and description, announced politely or assertively', async () => {
  const page = await toaster();
  // The announcement text is cleared again after a moment, so record what the live regions are given as it happens.
  await page.evaluate(() => {
    (window as any).said = [];
    new MutationObserver(() => { for (const e of document.querySelectorAll('[aria-live]')) if (e.textContent) (window as any).said.push(e.getAttribute('aria-live') + ':' + e.textContent); }).observe(document.body, { subtree: true, childList: true, characterData: true });
  });
  await call(page, q => { q.success({ title: 'Saved', description: 'All good', duration: Infinity }); q.error({ title: 'Failed', duration: Infinity }); });
  await settled(page, 2);
  const read = await page.locator('#tz').evaluate(el => { const r = el.shadowRoot!; return { region: [r.querySelector('ui-toast-region')!.getAttribute('role'), r.querySelector('ui-toast-region')!.getAttribute('aria-label')], toasts: [...r.querySelectorAll('ui-toast')].map(t => [t.getAttribute('role'), t.getAttribute('data-tone'), t.querySelector('ui-toast-title')!.textContent, t.querySelector('ui-toast-description')!.textContent]) }; });
  assert.deepEqual(read.region, ['region', 'Notifications']);
  assert.deepEqual(read.toasts, [['listitem', 'danger', 'Failed', ''], ['listitem', 'success', 'Saved', 'All good']], 'newest first');
  await page.waitForFunction(() => new Set((window as any).said).size >= 2);
  const said = [...new Set(await page.evaluate(() => (window as any).said as string[]))].sort();
  assert.deepEqual(said, ['assertive:Failed', 'polite:Saved. All good'], 'danger is assertive, everything else polite');
  await call(page, q => q.dismiss());
  await gone(page);
  await page.close();
});

test('a toast closes itself after its duration, and not before', async () => {
  const page = await toaster();
  const start = Date.now();
  await call(page, q => q({ title: 'Brief', duration: 900 }));
  await settled(page, 1);
  await page.waitForTimeout(400);
  assert.equal(await count(page), 1, 'still there before the duration');
  await gone(page);
  const elapsed = Date.now() - start;
  assert.ok(elapsed >= 850 && elapsed < 3000, `closed after about its duration (${elapsed}ms)`);
  assert.deepEqual(await dismissals(page), ['timeout:Brief']);
  await page.close();
});

test('a real hover on the stack pauses the timer and leaving resumes it', async () => {
  const page = await toaster();
  await call(page, q => q({ title: 'Hover me', duration: 2500 }));
  await settled(page, 1);
  const b = await toastBox(page);
  await page.mouse.move(b.x, b.y, { steps: 4 });
  await page.waitForTimeout(3200);
  assert.equal(await count(page), 1, 'paused while the pointer is over it');
  await page.mouse.move(5, 5, { steps: 4 });
  await gone(page);
  await page.close();
});

test('keyboard focus in the stack pauses the timer and leaving the stack resumes it', async () => {
  const page = await toaster();
  await call(page, q => q({ title: 'Focus me', duration: 2500, closeButton: true }));
  await settled(page, 1);
  await page.keyboard.press('F6');
  await page.waitForFunction(() => document.activeElement?.localName === 'sp-toaster');
  await page.waitForTimeout(3200);
  assert.equal(await count(page), 1, 'paused while focus is in the stack');
  await page.locator('#after').focus();
  await gone(page);
  await page.close();
});

test('F6 moves focus to the newest toast and back; Tab walks the toasts and their buttons; hotkey none turns it off', async () => {
  let page = await toaster();
  await call(page, q => { q({ title: 'Older', duration: Infinity }); q({ title: 'Newest', duration: Infinity }); });
  await settled(page, 2);
  await page.locator('#before').focus();
  await page.keyboard.press('F6');
  assert.equal(await focusPath(page), 'sp-toaster#tz > ui-toast[listitem]');
  assert.equal(await page.evaluate(() => (document.querySelector('#tz')!.shadowRoot!.activeElement!.querySelector('ui-toast-title') as HTMLElement).textContent), 'Newest');
  await page.keyboard.press('Tab');
  assert.equal(await focusPath(page), 'sp-toaster#tz > button""', 'the newest toast close button');
  await page.keyboard.press('Tab');
  assert.equal(await focusPath(page), 'sp-toaster#tz > ui-toast[listitem]', 'then the older toast');
  await page.keyboard.press('F6');
  await page.waitForFunction(() => document.activeElement?.id === 'before');
  await page.close();

  page = await toaster('hotkey="none"');
  await call(page, q => q({ title: 'No hotkey', duration: Infinity }));
  await settled(page, 1);
  await page.locator('#before').focus(); await page.keyboard.press('F6');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'before', 'F6 does nothing');
  await page.close();
});

test('Escape dismisses the focused toast and the close button dismisses by keyboard, each with its own reason', async () => {
  const page = await toaster();
  await call(page, q => { q({ title: 'First', duration: Infinity }); q({ title: 'Second', duration: Infinity }); });
  await settled(page, 2);
  await page.keyboard.press('F6');
  await page.keyboard.press('Escape');
  await settled(page, 1);
  assert.deepEqual(await titles(page), ['First']);
  assert.deepEqual(await dismissals(page), ['escape-key:Second']);
  await page.keyboard.press('Tab');
  assert.equal(await focusPath(page), 'sp-toaster#tz > button""', 'persistent toasts carry a close button');
  await page.keyboard.press('Enter');
  await gone(page);
  assert.deepEqual(await dismissals(page), ['escape-key:Second', 'close-press:First']);
  await page.close();
});

test('only the limit shows at once, newest in front, and the rest wait until there is room', async () => {
  const page = await toaster('limit="2"');
  await call(page, q => { for (const n of ['One', 'Two', 'Three', 'Four']) q({ title: n, duration: Infinity }); });
  await settled(page, 2);
  assert.deepEqual(await titles(page), ['Four', 'Three'], 'the newest two');
  assert.equal(await call(page, q => q.toasts().length), 4, 'the others are queued, not lost');
  await call(page, q => q.dismiss(q.toasts()[0].id));
  await page.waitForFunction(() => { const t = [...document.querySelector('#tz')!.shadowRoot!.querySelectorAll('ui-toast:not([data-ending-style])')].map(x => x.querySelector('ui-toast-title')!.textContent); return t.join() === 'Three,Two'; });
  await call(page, q => q.dismiss());
  await gone(page);
  await page.close();
});

test('queued toasts keep their timers stopped until they show', async () => {
  const page = await toaster('limit="1"');
  await call(page, q => { q({ title: 'Waiting', duration: 700 }); q({ title: 'Front', duration: Infinity }); });
  await settled(page, 1);
  await page.waitForTimeout(1500);
  assert.equal(await call(page, q => q.toasts().length), 2, 'the waiting toast has not expired behind the front one');
  await call(page, q => q.dismiss(q.toasts()[0].id));
  await page.waitForFunction(() => document.querySelector('#tz')!.shadowRoot!.querySelector('ui-toast:not([data-ending-style]) ui-toast-title')?.textContent === 'Waiting');
  await gone(page);
  await page.close();
});

test('promise: a loading toast becomes success or danger when it settles; a rejected one keeps its error', async () => {
  const page = await toaster();
  await call(page, q => { q.promise(new Promise(r => setTimeout(r, 500)), { loading: 'Saving', success: 'Saved', error: 'Failed' }, { duration: Infinity }); });
  await page.waitForFunction(() => document.querySelector('#tz')!.shadowRoot!.querySelector('ui-toast')?.getAttribute('data-tone') === 'loading');
  assert.deepEqual(await titles(page), ['Saving']);
  await page.waitForFunction(() => document.querySelector('#tz')!.shadowRoot!.querySelector('ui-toast ui-toast-title')?.textContent === 'Saved');
  assert.equal(await page.locator('#tz').evaluate(el => el.shadowRoot!.querySelector('ui-toast')!.getAttribute('data-tone')), 'success');
  await call(page, q => q.dismiss());
  await gone(page);
  await call(page, q => { q.promise(new Promise((_, no) => setTimeout(() => no(new Error('x')), 300)), { loading: 'Saving', success: 'Saved', error: 'Failed' }, { duration: Infinity }); });
  await page.waitForFunction(() => document.querySelector('#tz')!.shadowRoot!.querySelector('ui-toast')?.getAttribute('data-tone') === 'danger');
  assert.deepEqual(await titles(page), ['Failed']);
  await page.close();
});

test('update changes a showing toast in place and restarts its timer; dismiss(id) closes just that one', async () => {
  const page = await toaster();
  const id = await call(page, q => q.loading({ title: 'Uploading', description: '0%' }));
  await settled(page, 1);
  assert.equal(await call(page, (q, id) => q.update(id, { title: 'Uploaded', tone: 'success', description: '100%', duration: 700 }), id), true);
  await page.waitForFunction(() => { const t = document.querySelector('#tz')!.shadowRoot!.querySelector('ui-toast')!; return t.querySelector('ui-toast-title')!.textContent === 'Uploaded' && t.getAttribute('data-tone') === 'success'; });
  assert.equal(await count(page), 1, 'the same toast, not a second one');
  assert.equal(await call(page, q => q.update('nope', 'x')), false, 'updating a toast that is gone reports it');
  await gone(page);
  await call(page, q => { q({ title: 'Keep', duration: Infinity }); q({ title: 'Drop', duration: Infinity }); });
  await settled(page, 2);
  await call(page, q => q.dismiss(q.toasts()[0].id));
  await settled(page, 1);
  assert.deepEqual(await titles(page), ['Keep']);
  await page.close();
});

test('an action button runs its handler and closes the toast; an action raises the duration to at least ten seconds', async () => {
  const page = await toaster();
  await call(page, q => { (window as any).undone = 0; q({ title: 'Deleted', duration: 500, action: { label: 'Undo', onAction: () => { (window as any).undone++; } } }); });
  await settled(page, 1);
  assert.equal(await call(page, q => q.toasts()[0].duration), 10000, 'a short duration is lifted so the button can be reached');
  await page.waitForTimeout(900);
  assert.equal(await count(page), 1, 'still there past the requested duration');
  await page.locator('#tz').evaluate(el => (el.shadowRoot!.querySelector('ui-toast-action button') as HTMLElement).focus());
  await page.keyboard.press('Enter');
  await gone(page);
  assert.equal(await page.evaluate(() => (window as any).undone), 1);
  assert.deepEqual(await dismissals(page), ['action:Deleted']);
  await page.close();
});

test('a canceled sp-toast-dismiss keeps the toast', async () => {
  const page = await toaster();
  await page.evaluate(() => document.querySelector('#tz')!.addEventListener('sp-toast-dismiss', e => { if ((e as CustomEvent).detail.reason === 'escape-key') e.preventDefault(); }));
  await call(page, q => q({ title: 'Stays', duration: Infinity }));
  await settled(page, 1);
  await page.keyboard.press('F6'); await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  assert.equal(await count(page), 1);
  await page.close();
});

test('placement puts the stack in its corner and start and end follow the writing direction', async () => {
  const corner = async (attrs: string, wrapper = '') => {
    const page = await toaster(attrs, wrapper);
    await call(page, q => q({ title: 'Here', duration: Infinity }));
    await settled(page, 1);
    const [b, vw, vh] = [await toastBox(page), ...(await page.evaluate(() => [innerWidth, innerHeight]))] as [Awaited<ReturnType<typeof toastBox>>, number, number];
    await page.close();
    return { right: b.right > vw / 2, bottom: b.bottom > vh / 2, centered: Math.abs(b.x - vw / 2) < 4 };
  };
  assert.deepEqual(await corner(''), { right: true, bottom: true, centered: false }, 'bottom-end by default');
  assert.deepEqual(await corner('placement="top-start"'), { right: false, bottom: false, centered: false });
  assert.equal((await corner('placement="top-center"')).centered, true);
  const rtl = await toaster('placement="bottom-end"');
  await rtl.evaluate(() => { document.documentElement.dir = 'rtl'; });
  await call(rtl, q => q({ title: 'Here', duration: Infinity }));
  await settled(rtl, 1);
  assert.equal((await toastBox(rtl)).left < 100, true, 'end is the left edge in rtl');
  await rtl.close();
});

test('the toast surface follows the Style (radius, border or shadow) and the color scheme', async () => {
  const page = await toaster();
  await call(page, q => q({ title: 'Styled', description: 'Look', duration: Infinity }));
  await settled(page, 1);
  const seen: Record<string, Awaited<ReturnType<typeof look>>> = {};
  for (const style of STYLES) {
    await setAttrs(page, { style });
    seen[style] = await look(page.locator('#tz'), 'ui-toast');
    assert.equal(seen[style].radius, surfaceRadius(style), style);
  }
  assert.equal(seen.Ares.border, '2px');
  assert.equal(seen.Atlas.border, '1px');
  assert.ok(seen.Helios.shadowed, 'Helios lifts the toast with a shadow');
  await setAttrs(page, { style: 'Atlas' });
  const light = (await look(page.locator('#tz'), 'ui-toast')).background;
  await setAttrs(page, { 'color-scheme': 'Dark' });
  assert.notEqual((await look(page.locator('#tz'), 'ui-toast')).background, light, 'dark scheme changes the toast');
  await page.close();
});
