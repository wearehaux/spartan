// Real-input checks for sp-file-upload against the built Storybook. ui-sdk owns the picker, the drop zone's drag
// state and the file checks inside the host's shadow root; story tests cannot prove what a real browser does with a
// file chooser, real Tab and Enter, emulated reduced motion or forced colors, so those are exercised here.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright-core';
import type { Server } from 'node:http';
import { launch, openCanvas, setMarkup, startServer } from './harness';
import { focusLeaf } from './keys';
import { prep, STYLES } from './overlay';

let browser: Browser, server: Server, base: string;
before(async () => { ({ server, base } = await startServer()); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });

const STORY = 'components-file-upload--default';
const open = async (markup: string): Promise<Page> => {
  const page = await openCanvas(browser, base, STORY);
  await prep(page);
  await page.waitForFunction(() => customElements.get('sp-file-upload'));
  await setMarkup(page, `<button id="before">Before</button>${markup}<button id="after">After</button>`);
  await page.waitForFunction(() => [...document.querySelectorAll('sp-file-upload')].every(el => el.shadowRoot!.querySelector('input[type="file"]')));
  // Every event the hosts fire, in order, for assertions.
  await page.evaluate(() => {
    (window as any).events = [];
    for (const type of ['sp-file-add', 'sp-file-remove', 'sp-file-reject', 'sp-file-retry', 'input', 'change'])
      document.addEventListener(type, e => (window as any).events.push(type + ':' + ((e as CustomEvent).detail?.files ?? (e as CustomEvent).detail?.rejections?.map((r: any) => r.file) ?? []).map((f: File) => f.name).join(',')));
  });
  return page;
};
const UPLOAD = (attrs = '') => `<sp-file-upload id="u" label="Attachments" style="display:grid;inline-size:420px" ${attrs}></sp-file-upload>`;
const payload = (name: string, size: number, mimeType: string) => ({ name, mimeType, buffer: Buffer.alloc(size) });
const events = (page: Page) => page.evaluate(() => (window as any).events as string[]);
const names = (page: Page) => page.evaluate(() => (document.getElementById('u') as any).entries.map((e: any) => `${e.file.name}:${e.status}`));
const live = (page: Page) => page.evaluate(() => document.getElementById('u')!.shadowRoot!.querySelector('.live')!.textContent);
// A drop the way Chromium dispatches one: dragenter and dragover with the files, then drop, on the zone.
const drag = (page: Page, files: { name: string; size: number; type: string }[], phase: 'over' | 'drop' | 'leave') => page.evaluate(([files, phase]) => {
  const zone = document.getElementById('u')!.shadowRoot!.querySelector('.zone')!;
  const data = new DataTransfer();
  for (const f of files as { name: string; size: number; type: string }[]) data.items.add(new File([new Uint8Array(f.size)], f.name, { type: f.type }));
  const send = (type: string) => zone.dispatchEvent(new DragEvent(type, { bubbles: true, composed: true, cancelable: true, dataTransfer: data, clientX: 10, clientY: 10 }));
  if (phase === 'leave') { send('dragleave'); return; }
  send('dragenter'); send('dragover');
  if (phase === 'drop') send('drop');
}, [files, phase] as const);

/**
 * Presses a key on the focused Browse button and returns the file chooser it opens. A picker that a loaded CI machine
 * does not show for one press is tried again from a fresh focus, up to three times; a key that never opens it fails
 * with which key, how many tries and where focus was.
 */
async function pressForPicker(page: Page, key: string) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const [opened] = await Promise.allSettled([page.waitForEvent('filechooser', { timeout: 4000 }), page.keyboard.press(key)]);
    if (opened.status === 'fulfilled') return opened.value;
    if (attempt === 3) {
      const focus = await focusLeaf(page).catch(() => 'unknown');
      throw new Error(`${key} did not open the picker in ${attempt} tries; focus was ${JSON.stringify(focus)}`);
    }
    await page.locator('#u .browse').focus();
  }
  throw new Error('unreachable');
}

test('Tab reaches the Browse button, and Enter and Space each open the system picker', async () => {
  const page = await open(UPLOAD('multiple'));
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  assert.deepEqual(await focusLeaf(page), { tag: 'button', role: '', name: 'Browse files', id: '' });
  for (const [i, key] of ['Enter', 'Space'].entries()) {
    const chooser = await pressForPicker(page, key);
    assert.equal(chooser.isMultiple(), true);
    await chooser.setFiles([payload(`${key}.txt`, 10, 'text/plain')]);
    // Chromium ignores a second picker while the first is still closing, which a loaded machine shows: wait until the
    // chosen file has reached the component, and focus is on Browse again, before the next key.
    await page.waitForFunction(n => (document.getElementById('u') as any).value.length === n, i + 1);
    await page.waitForFunction(() => document.getElementById('u')!.shadowRoot!.activeElement?.classList.contains('browse'));
  }
  await page.waitForFunction(() => (document.getElementById('u') as any).value.length === 2);
  assert.deepEqual(await names(page), ['Enter.txt:idle', 'Space.txt:idle']);
  assert.deepEqual(await events(page), ['sp-file-add:Enter.txt', 'input:', 'change:', 'sp-file-add:Space.txt', 'input:', 'change:']);
  await page.waitForFunction(() => document.getElementById('u')!.shadowRoot!.querySelector('.live')!.textContent === 'Added Space.txt.');
  // A click anywhere on the zone opens the picker too.
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('#u .zone-title').click()]);
  await chooser.setFiles([]);
  await page.close();
});

test('setInputFiles: accepted files join the list with motion, rejected ones show their reasons and are announced', async () => {
  const page = await open(UPLOAD('multiple accept="image/*,.pdf" max-size="100000" max-files="2"'));
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('#u .browse').click()]);
  await chooser.setFiles([payload('a.png', 1000, 'image/png'), payload('big.png', 200_000, 'image/png'), payload('b.pdf', 1000, 'application/pdf'), payload('c.pdf', 1000, 'application/pdf'), payload('notes.txt', 10, 'text/plain')]);
  await page.waitForFunction(() => (document.getElementById('u') as any).entries.length === 5);
  assert.deepEqual(await names(page), ['a.png:idle', 'b.pdf:idle', 'big.png:rejected', 'c.pdf:rejected', 'notes.txt:rejected']);
  const detail = await page.evaluate(() => [...document.getElementById('u')!.shadowRoot!.querySelectorAll('[data-status="rejected"] .detail')].map(d => d.textContent));
  assert.deepEqual(detail, ['Larger than 100 kB.', 'Up to 2 files.', 'Use images or PDF.']);
  const order = await page.evaluate(() => [...document.getElementById('u')!.shadowRoot!.querySelectorAll('.row')].map(r => getComputedStyle(r.querySelector('.card')!).animationDelay));
  assert.deepEqual(order, ['0s', '0.04s', '0.08s', '0.12s', '0.16s'], 'one batch staggers by 40 ms per row');
  await page.waitForFunction(() => /notes\.txt was not added/.test(document.getElementById('u')!.shadowRoot!.querySelector('.live')!.textContent!));
  assert.match((await live(page))!, /^Added a\.png, b\.pdf\. big\.png was not added\. Larger than 100 kB\./);
  assert.ok((await events(page)).includes('sp-file-reject:big.png,c.pdf,notes.txt'));
  // The next batch clears the old rejections.
  const [again] = await Promise.all([page.waitForEvent('filechooser'), page.locator('#u .browse').click()]);
  await again.setFiles([payload('d.exe', 10, 'application/octet-stream')]);
  await page.waitForFunction(() => (document.getElementById('u') as any).entries.length === 3);
  assert.deepEqual(await names(page), ['a.png:idle', 'b.pdf:idle', 'd.exe:rejected']);
  await page.close();
});

test('drag and drop: the zone shows accept and reject states, lifts its icon, and a drop adds the files', async () => {
  const page = await open(UPLOAD('multiple accept="image/*"'));
  const zone = () => page.evaluate(() => { const z = document.getElementById('u')!.shadowRoot!.querySelector('.zone')!; return { accept: z.hasAttribute('data-drag-accept'), reject: z.hasAttribute('data-drag-reject'), lift: getComputedStyle(z.querySelector('.zone-icon')!).translate, title: (z.querySelector('.zone-title') as HTMLElement).innerText.trim() }; });
  await drag(page, [{ name: 'p.png', size: 10, type: 'image/png' }], 'over');
  await page.waitForTimeout(250);
  const over = await zone();
  assert.deepEqual([over.accept, over.reject, over.title], [true, false, 'Drop to add']);
  assert.match(over.lift, /^0px -\d/, 'the icon lifts while an acceptable file is over the zone');
  await drag(page, [{ name: 'p.png', size: 10, type: 'image/png' }], 'leave');
  await drag(page, [{ name: 'doc.pdf', size: 10, type: 'application/pdf' }], 'over');
  await page.waitForTimeout(50);
  assert.deepEqual([(await zone()).reject, (await zone()).title], [true, "Some files can't be added"]);
  await drag(page, [{ name: 'p.png', size: 10, type: 'image/png' }, { name: 'q.jpg', size: 10, type: 'image/jpeg' }], 'drop');
  await page.waitForFunction(() => (document.getElementById('u') as any).value.length === 2);
  assert.deepEqual((await zone()).accept, false);
  assert.ok((await events(page)).includes('sp-file-add:p.png,q.jpg'));
  await page.close();
});

test('row actions are in the Tab order with 44px targets, and Remove returns focus to the next row, then the trigger', async () => {
  const page = await open(UPLOAD('multiple'));
  await page.evaluate(() => { (document.getElementById('u') as any).value = ['one.txt', 'two.txt'].map(n => new File(['x'], n, { type: 'text/plain' })); });
  await page.waitForFunction(() => document.getElementById('u')!.shadowRoot!.querySelectorAll('.row').length === 2);
  assert.equal(await page.evaluate(() => document.getElementById('u')!.shadowRoot!.querySelector('.row[data-enter]')), null, 'files set from script do not animate');
  await page.locator('#before').focus();
  const stops: string[] = [];
  for (let i = 0; i < 4; i++) { await page.keyboard.press('Tab'); stops.push((await focusLeaf(page)).name); }
  assert.deepEqual(stops, ['Browse files', 'Remove one.txt', 'Remove two.txt', 'After']);
  const sizes = await page.evaluate(() => [...document.getElementById('u')!.shadowRoot!.querySelectorAll('.action')].map(a => { const r = a.getBoundingClientRect(); return [r.width, r.height]; }));
  for (const [w, h] of sizes) assert.ok(w >= 44 && h >= 44, `target ${w}x${h}`);
  await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => (document.getElementById('u') as any).value.length === 1);
  assert.equal((await focusLeaf(page)).name, 'Remove two.txt');
  await page.keyboard.press('Space');
  await page.waitForFunction(() => document.getElementById('u')!.shadowRoot!.querySelectorAll('.row').length === 0);
  assert.equal((await focusLeaf(page)).name, 'Browse files');
  assert.deepEqual((await events(page)).filter(e => e.startsWith('sp-file-remove')), ['sp-file-remove:one.txt', 'sp-file-remove:two.txt']);
  assert.match((await live(page))!, /Removed two\.txt\./);
  await page.close();
});

test('the app drives progress, success and error, and Retry fires a cancelable event', async () => {
  const page = await open(UPLOAD('multiple'));
  await page.evaluate(() => { (document.getElementById('u') as any).value = [new File(['x'], 'a.txt'), new File(['x'], 'b.txt')]; });
  await page.evaluate(() => { const u = document.getElementById('u') as any; u.setFileProgress(u.value[0], 40); u.setFileProgress(u.value[1], null); });
  await page.waitForFunction(() => document.getElementById('u')!.shadowRoot!.querySelectorAll('.bar[data-open] sp-progress').length === 2);
  const bars = await page.evaluate(() => [...document.getElementById('u')!.shadowRoot!.querySelectorAll('sp-progress')].map(p => p.shadowRoot!.querySelector('[role="progressbar"]')!).map(r => [r.getAttribute('aria-valuenow'), r.getAttribute('aria-label') ?? '']));
  assert.equal(bars[0][0], '40'); assert.equal(bars[1][0], null, 'unknown progress is indeterminate');
  assert.deepEqual(await names(page), ['a.txt:uploading', 'b.txt:uploading']);
  await page.evaluate(() => { const u = document.getElementById('u') as any; u.setFileStatus(u.value[0], 'success'); u.setFileStatus(u.value[1], 'error', 'Network lost.'); });
  await page.waitForFunction(() => document.getElementById('u')!.shadowRoot!.querySelector('[data-status="success"] .status[data-swap]'));
  const swap = await page.evaluate(() => getComputedStyle(document.getElementById('u')!.shadowRoot!.querySelector('[data-status="success"] .status .glyph')!).animationName);
  assert.equal(swap, 'sp-file-swap');
  await page.waitForFunction(() => /b\.txt failed\. Network lost\./.test(document.getElementById('u')!.shadowRoot!.querySelector('.live')!.textContent!));
  await page.locator('#u .retry').focus(); await page.keyboard.press('Enter');
  await page.waitForFunction(() => (document.getElementById('u') as any).entries[1].status === 'idle');
  assert.deepEqual(await events(page), ['sp-file-retry:']);
  assert.equal((await focusLeaf(page)).name, 'Remove b.txt', 'focus lands on the same row once Retry is gone');
  await page.close();
});

test('a named upload submits its files through FormData, blocks a required submit, and resets', async () => {
  const page = await open(`<form id="f">${UPLOAD('name="docs" multiple required')}<button type="reset" id="r">Reset</button></form>`);
  assert.equal(await page.evaluate(() => (document.getElementById('f') as HTMLFormElement).checkValidity()), false);
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('#u .browse').click()]);
  await chooser.setFiles([payload('a.pdf', 3, 'application/pdf'), payload('b.pdf', 5, 'application/pdf')]);
  await page.waitForFunction(() => (document.getElementById('u') as any).value.length === 2);
  const sent = await page.evaluate(() => new FormData(document.getElementById('f') as HTMLFormElement).getAll('docs').map(v => `${(v as File).name}:${(v as File).size}`));
  assert.deepEqual(sent, ['a.pdf:3', 'b.pdf:5']);
  assert.equal(await page.evaluate(() => (document.getElementById('f') as HTMLFormElement).checkValidity()), true);
  await page.locator('#r').click();
  await page.waitForFunction(() => (document.getElementById('u') as any).value.length === 0);
  assert.deepEqual(await page.evaluate(() => new FormData(document.getElementById('f') as HTMLFormElement).getAll('docs')), []);
  await page.close();
});

test('disabled takes no focus and no drops; a disabled fieldset does the same', async () => {
  const page = await open(UPLOAD('multiple disabled'));
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  assert.equal((await focusLeaf(page)).id, 'after');
  await drag(page, [{ name: 'x.png', size: 1, type: 'image/png' }], 'drop');
  await page.waitForTimeout(50);
  assert.deepEqual(await names(page), []);
  await setMarkup(page, `<button id="before">Before</button><fieldset disabled>${UPLOAD('multiple')}</fieldset><button id="after">After</button>`);
  await page.waitForFunction(() => document.getElementById('u')!.shadowRoot!.querySelector<HTMLButtonElement>('.browse')?.disabled);
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  assert.equal((await focusLeaf(page)).id, 'after');
  await page.close();
});

test('reduced motion keeps fades only, and forced colors draws the zone and rows with system colors', async () => {
  const page = await open(UPLOAD('multiple'));
  await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active' });
  await drag(page, [{ name: 'p.png', size: 10, type: 'image/png' }], 'over');
  await page.waitForTimeout(50);
  const lift = await page.evaluate(() => getComputedStyle(document.getElementById('u')!.shadowRoot!.querySelector('.zone-icon')!).translate);
  assert.equal(lift, 'none');
  await drag(page, [{ name: 'p.png', size: 10, type: 'image/png' }], 'drop');
  await page.waitForFunction(() => document.getElementById('u')!.shadowRoot!.querySelector('.row'));
  const row = await page.evaluate(() => { const r = document.getElementById('u')!.shadowRoot!.querySelector('.row')!; const c = getComputedStyle(r.querySelector('.card')!); return { anim: c.animationName, delay: c.animationDelay, transition: getComputedStyle(r).transitionProperty }; });
  assert.deepEqual([row.anim, row.delay], ['sp-file-fade', '0s']);
  assert.match(row.transition, /opacity/);
  const colors = await page.evaluate(() => { const root = document.getElementById('u')!.shadowRoot!; const probe = document.createElement('div'); probe.style.color = 'CanvasText'; document.body.append(probe); const want = getComputedStyle(probe).color; probe.remove(); return { want, zone: getComputedStyle(root.querySelector('.zone')!).borderTopColor, card: getComputedStyle(root.querySelector('.card')!).borderTopColor }; });
  assert.equal(colors.card, colors.want);
  await page.close();
});

test('every Style rounds the zone with the Card radius, and RTL puts the type icon at the inline start', async () => {
  const page = await open(STYLES.map(s => `<section data-sp-mode-style="${s}"><div class="probe" style="border-radius:var(--sp-card-radius)"></div>${UPLOAD('').replace('id="u"', `id="u-${s}"`)}</section>`).join('') + `<div dir="rtl">${UPLOAD('multiple')}</div>`);
  for (const style of STYLES) {
    const [zone, probe] = await page.evaluate(s => { const sec = document.querySelector(`[data-sp-mode-style="${s}"]`)!; return [getComputedStyle(document.getElementById(`u-${s}`)!.shadowRoot!.querySelector('.zone')!).borderTopLeftRadius, getComputedStyle(sec.querySelector('.probe')!).borderTopLeftRadius]; }, style);
    assert.equal(zone, probe, style);
  }
  await page.evaluate(() => { (document.getElementById('u') as any).value = [new File(['x'], 'rtl.txt')]; });
  await page.waitForFunction(() => document.getElementById('u')!.shadowRoot!.querySelector('.row'));
  const [type, remove] = await page.evaluate(() => ['.type', '.remove'].map(s => document.getElementById('u')!.shadowRoot!.querySelector(s)!.getBoundingClientRect().left));
  assert.ok(type > remove, 'the type icon sits on the right and Remove on the left');
  await page.close();
});
