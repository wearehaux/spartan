// Real-input checks for sp-progress and sp-meter against the built Storybook. ui-sdk owns the progressbar and meter
// roles and the value attributes in each shadow root; story tests cannot prove what a real browser computes for
// animation under reduced motion, forced colors, the Style radius or the focus order, so those are read here.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright-core';
import type { Server } from 'node:http';
import { launch, openCanvas, setAttrs, setMarkup, startServer } from './harness';
import { focusLeaf } from './keys';
import { fieldRadius, prep, STYLES } from './overlay';

let browser: Browser, server: Server, base: string;
before(async () => { ({ server, base } = await startServer()); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });

const open = async (markup: string): Promise<Page> => {
  const page = await openCanvas(browser, base);
  await prep(page);
  await page.addStyleTag({ content: 'body{margin:0}' });
  await setMarkup(page, `<button id="before">Before</button>${markup}<button id="after">After</button>`);
  await page.evaluate(() => Promise.all([...document.querySelectorAll('sp-progress, sp-meter')].map(el => (el as any).updateComplete)));
  await page.waitForFunction(() => [...document.querySelectorAll('sp-progress, sp-meter')].every(el => el.shadowRoot!.querySelector('[role]')));
  return page;
};
const PROGRESS = (attrs = '') => `<sp-progress id="p" label="Upload" show-value style="display:block;inline-size:300px" ${attrs}></sp-progress>`;
const METER = (attrs = '') => `<sp-meter id="m" label="Storage" show-value style="display:block;inline-size:300px" ${attrs}></sp-meter>`;
// The ARIA state ui-sdk writes on the progressbar or meter element inside the shadow root.
const aria = (page: Page, id: string) => page.evaluate(id => {
  const r = document.getElementById(id)!.shadowRoot!.querySelector('[role]')!;
  return { role: r.getAttribute('role'), now: r.getAttribute('aria-valuenow'), min: r.getAttribute('aria-valuemin'), max: r.getAttribute('aria-valuemax'), text: r.getAttribute('aria-valuetext'), labelled: !!r.getAttribute('aria-labelledby') || !!r.getAttribute('aria-label') };
}, id);
const set = async (page: Page, id: string, props: Record<string, unknown>) => { await page.evaluate(([id, props]) => { Object.assign(document.getElementById(id as string)!, props); }, [id, props] as const); await page.evaluate(id => (document.getElementById(id) as any).updateComplete, id); };
const until = (page: Page, id: string, key: 'now' | 'text', want: string | null) => page.waitForFunction(([id, key, want]) => { const r = document.getElementById(id as string)!.shadowRoot!.querySelector('[role]')!; return r.getAttribute(key === 'now' ? 'aria-valuenow' : 'aria-valuetext') === want; }, [id, key, want] as const);
// The determinate fill spans the track and slides with translate, so the shown fill is the part of the
// indicator that lies inside the track.
const ratio = (page: Page, id: string, tag: string) => page.evaluate(([id, tag]) => { const root = document.getElementById(id as string)!.shadowRoot!; const b = root.querySelector(`${tag}-indicator`)!.getBoundingClientRect(), t = root.querySelector(`${tag}-track`)!.getBoundingClientRect(); return Math.max(0, Math.min(b.right, t.right) - Math.max(b.left, t.left)) / t.width; }, [id, tag]);
// The fill slides, so wait for it to arrive instead of reading mid-transition.
const fillIs = (page: Page, id: string, tag: string, percent: number) => page.waitForFunction(([id, tag, percent]) => { const root = document.getElementById(id as string)!.shadowRoot!; const b = root.querySelector(`${tag}-indicator`)!.getBoundingClientRect(), t = root.querySelector(`${tag}-track`)!.getBoundingClientRect(); return Math.round(Math.max(0, Math.min(b.right, t.right) - Math.max(b.left, t.left)) / t.width * 100) === percent; }, [id, tag, percent] as const);
// Functions cannot cross the page boundary, so build one from its body.
const setLabel = (page: Page, id: string, body: string) => page.evaluate(([id, body]) => { (document.getElementById(id as string) as any).getValueLabel = new Function('v', body as string); }, [id, body]);
const motion = (page: Page, id: string, sel: string) => page.evaluate(([id, sel]) => { const s = getComputedStyle(document.getElementById(id as string)!.shadowRoot!.querySelector(sel as string)!); return `${s.animationName}|${s.animationDuration}`; }, [id, sel]);

test('neither is a tab stop: Tab goes straight past a progress bar and a meter', async () => {
  const page = await open(PROGRESS('value="40"') + METER('value="30"'));
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  assert.equal((await focusLeaf(page)).id, 'after');
  assert.match(await page.locator('#p').ariaSnapshot(), /progressbar "Upload"/); assert.match(await page.locator('#m').ariaSnapshot(), /meter "Storage"/);
  await page.close();
});

test('progress exposes value, min, max and text, and they follow the value as it changes', async () => {
  const page = await open(PROGRESS('value="40"'));
  assert.deepEqual(await aria(page, 'p'), { role: 'progressbar', now: '40', min: '0', max: '100', text: '40%', labelled: true });
  await fillIs(page, 'p', 'ui-progress', 40);
  await set(page, 'p', { value: 75 }); await until(page, 'p', 'now', '75');
  assert.equal((await aria(page, 'p')).text, '75%'); assert.equal(await page.locator('#p').getAttribute('status'), 'progressing');
  await fillIs(page, 'p', 'ui-progress', 75);
  await set(page, 'p', { min: 10, max: 50, value: 30 }); await until(page, 'p', 'now', '30');
  assert.deepEqual([(await aria(page, 'p')).min, (await aria(page, 'p')).max, (await aria(page, 'p')).text], ['10', '50', '50%'], 'a percent reads the position inside the range');
  await setLabel(page, 'p', 'return v + " of 12 files"'); await until(page, 'p', 'text', '30 of 12 files');
  assert.match(await page.locator('#p').evaluate(el => el.shadowRoot!.querySelector('.value')!.textContent!.trim()), /50%/, 'the visible text stays the formatted value');
  await page.close();
});

test('progress status goes progressing, then complete at max with the complete state on the fill; unknown has no value', async () => {
  const page = await open(PROGRESS('value="60"'));
  const state = () => page.evaluate(() => { const el = document.getElementById('p')!, r = el.shadowRoot!.querySelector('[role]')!; return [el.getAttribute('status'), r.hasAttribute('data-progressing'), r.hasAttribute('data-complete'), r.hasAttribute('data-indeterminate')]; });
  assert.deepEqual(await state(), ['progressing', true, false, false]);
  await set(page, 'p', { value: 100 }); await until(page, 'p', 'now', '100');
  assert.deepEqual(await state(), ['complete', false, true, false]);
  await set(page, 'p', { value: undefined }); await until(page, 'p', 'now', null);
  assert.deepEqual(await state(), ['indeterminate', false, false, true]);
  assert.equal((await aria(page, 'p')).text, null, 'no value text while the amount is unknown');
  assert.equal(await page.locator('#p').evaluate(el => el.shadowRoot!.querySelector('.value')!.textContent!.trim()), '', 'and no visible value');
  await set(page, 'p', { value: 20, indeterminate: true }); await until(page, 'p', 'now', null);
  assert.equal(await page.locator('#p').getAttribute('status'), 'indeterminate', 'indeterminate wins over a value');
  await set(page, 'p', { indeterminate: false }); await until(page, 'p', 'now', '20');
  await page.close();
});

test('reduced motion stops the indeterminate sweep, the ring spin and the animated stripes', async () => {
  const page = await open(`<sp-progress id="lin" label="Upload" style="display:block;inline-size:300px"></sp-progress><sp-progress id="ring" label="Sync" shape="circular" style="display:block"></sp-progress><sp-progress id="anim" label="Copy" value="40" animated style="display:block;inline-size:300px"></sp-progress>`);
  assert.equal(await motion(page, 'lin', 'ui-progress-indicator'), 'sweep|1.6s');
  assert.equal((await motion(page, 'ring', 'ui-progress-track')).split('|')[0], 'spin');
  assert.equal((await motion(page, 'anim', 'ui-progress-indicator')).split('|')[0], 'stripes');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  assert.equal(await motion(page, 'lin', 'ui-progress-indicator'), 'none|0s');
  assert.equal(await motion(page, 'ring', 'ui-progress-track'), 'none|0s');
  assert.equal(await motion(page, 'anim', 'ui-progress-indicator'), 'none|0s');
  const still = await page.evaluate(() => { const s = getComputedStyle(document.getElementById('lin')!.shadowRoot!.querySelector('ui-progress-indicator')!); return [s.backgroundImage.startsWith('linear-gradient'), s.transform]; });
  assert.deepEqual(still, [true, 'none'], 'unknown progress is a still stripe pattern across the track');
  assert.equal(await ratio(page, 'lin', 'ui-progress'), 1);
  await page.close();
});

test('forced colors draw the fill with the system Highlight color and the track edge with CanvasText', async () => {
  const page = await open(PROGRESS('value="40"'));
  await page.emulateMedia({ forcedColors: 'active' });
  const colors = await page.evaluate(() => {
    const root = document.getElementById('p')!.shadowRoot!, probe = (v: string) => { const e = document.createElement('i'); e.style.cssText = `color:${v}`; document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return c; };
    return { fill: getComputedStyle(root.querySelector('ui-progress-indicator')!).backgroundColor, highlight: probe('Highlight'), edge: getComputedStyle(root.querySelector('ui-progress-track')!).boxShadow, canvasText: probe('CanvasText') };
  });
  assert.equal(colors.fill, colors.highlight); assert.ok(colors.edge.includes(colors.canvasText), colors.edge);
  await page.close();
});

test('the track follows the Style field radius (capped to half the track) and the color scheme', async () => {
  const page = await open(PROGRESS('value="40" size="lg"') + METER('value="40" size="lg"'));
  const read = (id: string, tag: string) => page.evaluate(([id, tag]) => { const t = document.getElementById(id as string)!.shadowRoot!.querySelector(`${tag}-track`)!, s = getComputedStyle(t); return { radius: parseFloat(s.borderTopLeftRadius), h: t.getBoundingClientRect().height, bg: s.backgroundColor }; }, [id, tag]);
  for (const style of STYLES) {
    await setAttrs(page, { style });
    for (const [id, tag] of [['p', 'ui-progress'], ['m', 'ui-meter']]) {
      const { radius, h } = await read(id, tag);
      assert.equal(radius, Math.min(parseFloat(fieldRadius(style)), h / 2), `${style} ${id}`);
    }
  }
  await setAttrs(page, { style: 'Atlas' });
  const light = [(await read('p', 'ui-progress')).bg, (await read('m', 'ui-meter')).bg];
  await setAttrs(page, { 'color-scheme': 'Dark' });
  assert.notEqual((await read('p', 'ui-progress')).bg, light[0], 'the progress rail follows the scheme'); assert.notEqual((await read('m', 'ui-meter')).bg, light[1], 'the meter rail follows the scheme');
  await page.close();
});

test('meter exposes value, range and text, updates with the value, and the fill tracks it', async () => {
  const page = await open(METER('value="30"'));
  assert.deepEqual(await aria(page, 'm'), { role: 'meter', now: '30', min: '0', max: '100', text: '30%', labelled: true });
  await fillIs(page, 'm', 'ui-meter', 30);
  await set(page, 'm', { value: 55, min: 0, max: 200 }); await until(page, 'm', 'now', '55');
  assert.equal((await aria(page, 'm')).max, '200');
  await fillIs(page, 'm', 'ui-meter', 28);
  await set(page, 'm', { value: 500 }); await fillIs(page, 'm', 'ui-meter', 100);
  await page.close();
});

test('meter band follows the value across the three regions, reaches aria-valuetext and the visible label, and critical adds stripes', async () => {
  const page = await open(METER('value="30" low="60" high="85" optimum="0"'));
  await set(page, 'm', { bandLabels: { optimal: 'Plenty of room', suboptimal: 'Filling up', critical: 'Almost full' } });
  const read = () => page.evaluate(() => { const el = document.getElementById('m')!, r = el.shadowRoot!; const ind = getComputedStyle(r.querySelector('ui-meter-indicator')!); return { band: el.getAttribute('band'), text: r.querySelector('[role]')!.getAttribute('aria-valuetext'), shown: r.querySelector('.band')?.textContent?.trim(), dataBand: r.querySelector('.band')?.getAttribute('data-band'), fill: ind.backgroundColor, stripes: ind.backgroundImage !== 'none' }; });
  const seen: Record<string, Awaited<ReturnType<typeof read>>> = {};
  for (const [value, band, text] of [[30, 'optimal', '30%, Plenty of room'], [70, 'suboptimal', '70%, Filling up'], [90, 'critical', '90%, Almost full']] as const) {
    await set(page, 'm', { value }); await until(page, 'm', 'text', text);
    seen[band] = await read();
    assert.deepEqual([seen[band].band, seen[band].shown, seen[band].dataBand], [band, text.split(', ')[1], band]);
  }
  assert.equal(new Set(Object.values(seen).map(s => s.fill)).size, 3, 'each band draws its own fill color');
  assert.deepEqual([seen.optimal.stripes, seen.suboptimal.stripes, seen.critical.stripes], [false, false, true], 'only critical adds a non-color stripe cue');
  await set(page, 'm', { optimum: 100, low: 33, high: 66, value: 10 }); await page.waitForFunction(() => document.getElementById('m')!.getAttribute('band') === 'critical');
  await set(page, 'm', { value: 50 }); await page.waitForFunction(() => document.getElementById('m')!.getAttribute('band') === 'suboptimal');
  await page.close();
});

test('meter without band labels keeps a plain value text and no band element; getValueLabel replaces it', async () => {
  const page = await open(METER('value="40"'));
  assert.equal((await aria(page, 'm')).text, '40%'); assert.equal(await page.locator('#m').evaluate(el => !!el.shadowRoot!.querySelector('.band')), false);
  await setLabel(page, 'm', 'return v + " of 100 GB used"'); await until(page, 'm', 'text', '40 of 100 GB used');
  await page.close();
});
