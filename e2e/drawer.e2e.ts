// Real-keyboard and real-mouse checks for sp-drawer against the built Storybook. Slotted content is outside
// ui-sdk's focus logic, so the wrapper forwards Tab and Escape itself; Playwright presses the keys and clicks
// the page here because story tests use synthetic events.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright-core';
import type { Server } from 'node:http';
import { launch, openCanvas, setAttrs, setMarkup, startServer } from './harness';
import { focusPath } from './keys';
import { axNames, prep, look, STYLES, surfaceRadius } from './overlay';

let browser: Browser, server: Server, base: string;
before(async () => { ({ server, base } = await startServer()); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });

const BODY = `<span slot="title">Project settings</span><span slot="description">Rename or archive it.</span>
  <div slot="body"><input id="name" aria-label="Project name" value="Spartan" /></div>
  <button id="cancel" slot="footer" type="button" data-sp-drawer-close>Cancel</button><button id="save" slot="footer" type="button">Save</button>`;
const drawer = async (attrs = '', body = BODY, trigger = '<button slot="trigger" id="trig">Settings</button>', wrapper = ''): Promise<Page> => {
  const page = await openCanvas(browser, base);
  await prep(page);
  await setMarkup(page, `<div ${wrapper}><button id="before">Before</button><sp-drawer id="d" ${attrs}>${trigger}${body}</sp-drawer><button id="after">After</button></div>`);
  await page.locator('#d').evaluate(el => (el as any).updateComplete);
  await page.waitForFunction(() => !!customElements.get('ui-drawer') && !!(document.querySelector('#d')!.shadowRoot!.querySelector('ui-drawer') as any)?.api);
  await page.evaluate(() => { const d = document.querySelector('#d')!; (d as any).log = []; d.addEventListener('sp-open-change', e => (d as any).log.push((e as CustomEvent).detail.reason + ':' + (e as CustomEvent).detail.open)); d.addEventListener('sp-dismiss-attempt', e => (d as any).log.push('refused:' + (e as CustomEvent).detail.reason)); });
  return page;
};
const log = (page: Page) => page.locator('#d').evaluate(el => (el as any).log as string[]);
const isOpen = (page: Page) => page.locator('#d').evaluate(el => (el as any).open as boolean);
// Open means the sheet is shown and has finished sliding in, so geometry reads are stable.
const settleOpen = (page: Page) => page.waitForFunction(() => { const s = document.querySelector('#d')!.shadowRoot!.querySelector('ui-drawer-content') as HTMLElement; return s.hasAttribute('data-open') && s.getBoundingClientRect().width > 0 && !s.hasAttribute('data-starting-style') && s.getAnimations().length === 0; });
const settleClosed = (page: Page) => page.waitForFunction(() => { const d = document.querySelector('#d') as any; return !d.open && !(document.getElementById('before') as any).inert && getComputedStyle(document.documentElement).overflow !== 'hidden'; });
const sheet = (page: Page) => page.locator('#d').evaluate(el => {
  const root = el.shadowRoot!, p = root.querySelector('ui-drawer-content')!, r = p.getBoundingClientRect();
  const slotText = (n: Element | null) => (n ? [...(n.querySelector('slot') as HTMLSlotElement).assignedNodes()].map(x => x.textContent).join('').trim() : null);
  return { role: p.getAttribute('role'), modal: p.getAttribute('aria-modal'), name: slotText(root.getElementById(p.getAttribute('aria-labelledby') ?? '')) ?? p.getAttribute('aria-label'), desc: slotText(root.getElementById(p.getAttribute('aria-describedby') ?? '')), side: p.getAttribute('data-side'), box: { left: r.left, right: r.right, top: r.top, bottom: r.bottom, w: r.width, h: r.height } };
});
const tabbed = async (page: Page, n: number, key = 'Tab') => { const seen: string[] = []; for (let i = 0; i < n; i++) { await page.keyboard.press(key); seen.push(await focusPath(page)); } return seen; };
const CLOSE = 'sp-drawer#d > button';

test('Enter, Space and a mouse click on the trigger each open it; the trigger advertises the drawer and its state', async () => {
  const page = await drawer();
  const trig = page.locator('#trig');
  assert.deepEqual([await trig.getAttribute('aria-haspopup'), await trig.getAttribute('aria-expanded')], ['dialog', 'false']);
  for (const how of ['Enter', 'Space', 'click']) {
    if (how === 'click') await trig.click(); else { await trig.focus(); await page.keyboard.press(how); }
    await settleOpen(page);
    assert.equal(await trig.getAttribute('aria-expanded'), 'true', how);
    await page.keyboard.press('Escape'); await settleClosed(page);
    assert.equal(await trig.getAttribute('aria-expanded'), 'false', `closed after ${how}`);
  }
  assert.deepEqual(await log(page), Array(3).fill(['trigger-press:true', 'escape-key:false']).flat());
  await page.close();
});

test('an sp-button trigger gets the drawer state on the button inside it', async () => {
  const page = await drawer('', BODY, '<sp-button slot="trigger" id="trig">Settings</sp-button>');
  const inner = () => page.locator('#trig').evaluate(el => { const b = el.shadowRoot!.querySelector('button')!; return [b.getAttribute('aria-haspopup'), b.getAttribute('aria-expanded')]; });
  await page.waitForFunction(() => document.querySelector('#trig')!.shadowRoot!.querySelector('button')?.getAttribute('aria-expanded') === 'false');
  assert.deepEqual(await inner(), ['dialog', 'false']);
  await page.locator('#trig').click(); await settleOpen(page);
  assert.deepEqual(await inner(), ['dialog', 'true']);
  await page.close();
});

test('an open drawer is role=dialog and aria-modal, named by its title and described; focus moves in; the label names it without a title', async () => {
  let page = await drawer();
  await page.locator('#trig').focus(); await page.keyboard.press('Enter'); await settleOpen(page);
  const s = await sheet(page);
  assert.deepEqual([s.role, s.modal, s.name, s.desc], ['dialog', 'true', 'Project settings', 'Rename or archive it.']);
  assert.deepEqual(await axNames(page, 'dialog'), ['Project settings'], 'and the title is the name Chrome computes');
  assert.match(await focusPath(page), /^input#name$|^sp-drawer#d > button""$/, 'focus is inside the drawer');
  await page.close();
  page = await drawer('label="Filters"', '<div slot="body"><input id="name" aria-label="Filter" /></div>');
  await page.locator('#trig').click(); await settleOpen(page);
  assert.deepEqual(await axNames(page, 'dialog'), ['Filters'], 'the label is the name Chrome computes');
  await page.close();
});

test('Tab and Shift+Tab wrap inside a modal drawer; the page behind is inert and scroll-locked', async () => {
  const page = await drawer();
  await page.locator('#trig').click(); await settleOpen(page);
  assert.equal(await page.evaluate(() => (document.getElementById('before') as any).inert && (document.getElementById('after') as any).inert), true);
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).overflow), 'hidden');
  const forward = await tabbed(page, 10);
  assert.ok(forward.every(p => !/#(before|after|trig)\b/.test(p)), `focus never leaves: ${forward.join(' | ')}`);
  const cycle = [...new Set(forward)];
  for (const stop of ['input#name', 'button#cancel"Cancel"', 'button#save"Save"', CLOSE + '""']) assert.ok(cycle.includes(stop), `${stop} is a Tab stop; saw ${cycle.join(' | ')}`);
  assert.equal(forward[cycle.length], forward[0], 'the cycle repeats');
  const back = await tabbed(page, cycle.length + 1, 'Shift+Tab');
  assert.ok(back.every(p => !/#(before|after|trig)\b/.test(p)), 'Shift+Tab stays inside too');
  assert.deepEqual([...new Set(back)].sort(), [...cycle].sort(), 'and visits the same stops');
  await page.close();
});

test('Escape from slotted content closes it and focus returns to the trigger; the page is reachable again', async () => {
  const page = await drawer();
  await page.locator('#trig').focus(); await page.keyboard.press('Enter'); await settleOpen(page);
  await page.locator('#name').focus(); await page.keyboard.press('Escape'); await settleClosed(page);
  await page.waitForFunction(() => document.activeElement?.id === 'trig');
  await page.keyboard.press('Tab');
  assert.equal(await focusPath(page), 'button#after"After"');
  await page.close();
});

test('a backdrop click closes it, a click on the sheet does not', async () => {
  const page = await drawer();
  await page.locator('#trig').click(); await settleOpen(page);
  const { box } = await sheet(page);
  await page.mouse.click(box.left + box.w / 2, box.top + 60);
  await page.waitForTimeout(250);
  assert.equal(await isOpen(page), true, 'a press on the sheet keeps it open');
  await page.mouse.click(5, 5); await settleClosed(page);
  assert.deepEqual(await log(page), ['trigger-press:true', 'outside-press:false']);
  await page.waitForFunction(() => document.activeElement?.id === 'trig');
  await page.close();
});

test('the close button and a data-sp-drawer-close control close it with reason close-press and focus returns to the trigger', async () => {
  const page = await drawer();
  await page.locator('#trig').click(); await settleOpen(page);
  await page.locator('sp-drawer#d .close').click(); await settleClosed(page);
  await page.waitForFunction(() => document.activeElement?.id === 'trig');
  await page.locator('#trig').click(); await settleOpen(page);
  await page.locator('#cancel').focus(); await page.keyboard.press('Enter'); await settleClosed(page);
  assert.deepEqual((await log(page)).filter(e => e.endsWith(':false')), ['close-press:false', 'close-press:false']);
  await page.waitForFunction(() => document.activeElement?.id === 'trig');
  await page.close();
});

test('persistent refuses Escape and the backdrop and reports the attempts; a close control still closes it', async () => {
  const page = await drawer('persistent');
  await page.locator('#trig').click(); await settleOpen(page);
  await page.keyboard.press('Escape'); await page.mouse.click(5, 5);
  await page.waitForFunction(() => (document.querySelector('#d') as any).log.filter((e: string) => e.startsWith('refused')).length >= 2);
  assert.equal(await isOpen(page), true);
  assert.deepEqual((await log(page)).filter(e => e.startsWith('refused')).sort(), ['refused:escape-key', 'refused:outside-press']);
  await page.locator('#cancel').focus(); await page.keyboard.press('Enter'); await settleClosed(page);
  await page.close();
});

test('a canceled sp-open-change keeps the drawer in its state', async () => {
  const page = await drawer();
  await page.locator('#d').evaluate(el => el.addEventListener('sp-open-change', e => { if (!(e as CustomEvent).detail.open) e.preventDefault(); }));
  await page.locator('#trig').click(); await settleOpen(page);
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  assert.equal(await isOpen(page), true, 'the close request was vetoed');
  await page.close();
});

test('non-modal leaves the page live: no inert page, no scroll lock, Tab can leave, Escape from the sheet closes it', async () => {
  const page = await drawer('non-modal');
  await page.locator('#trig').click(); await settleOpen(page);
  assert.equal(await page.evaluate(() => (document.getElementById('before') as any).inert), false);
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).overflow !== 'hidden'), true);
  assert.notEqual((await sheet(page)).modal, 'true');
  const seen = await tabbed(page, 6);
  assert.ok(seen.includes('button#after"After"'), `Tab leaves the drawer: ${seen.join(' | ')}`);
  await page.locator('#name').focus(); await page.keyboard.press('Escape'); await settleClosed(page);
  await page.close();
});

test('each side opens against its own edge, and start and end follow the writing direction', async () => {
  type Box = Awaited<ReturnType<typeof sheet>>['box'];
  const edges: Record<string, (b: Box, vw: number, vh: number) => boolean> = {
    end: (b, vw) => Math.round(b.right) === vw && b.h > 400, start: b => Math.round(b.left) === 0 && b.h > 400,
    top: (b, vw) => Math.round(b.top) === 0 && Math.round(b.w) === vw, bottom: (b, vw, vh) => Math.round(b.bottom) === vh && Math.round(b.w) === vw,
  };
  for (const [side, ok] of Object.entries(edges)) {
    const page = await drawer(`side="${side}"`);
    await page.locator('#trig').click(); await settleOpen(page);
    const [vw, vh] = await page.evaluate(() => [innerWidth, innerHeight]);
    const s = await sheet(page);
    assert.ok(ok(s.box, vw, vh), `${side}: ${JSON.stringify(s.box)}`);
    await page.close();
  }
  const rtl = await drawer('side="end"', BODY, '<button slot="trigger" id="trig">Settings</button>', 'dir="rtl"');
  await rtl.locator('#trig').click(); await settleOpen(rtl);
  assert.equal(Math.round((await sheet(rtl)).box.left), 0, 'end opens from the left in rtl');
  assert.equal((await sheet(rtl)).side, 'left');
  await rtl.close();
});

test('a nested drawer traps focus in itself, Escape closes only the inner one and focus returns to its trigger', async () => {
  const page = await drawer('', `<span slot="title">Account</span><div slot="body"><sp-drawer id="inner" side="start"><button slot="trigger" id="itrig">Change password</button><span slot="title">Password</span><div slot="body"><input id="iname" aria-label="New password" /></div></sp-drawer></div>`);
  await page.locator('#trig').click(); await settleOpen(page);
  await page.locator('#itrig').focus(); await page.keyboard.press('Enter');
  await page.waitForFunction(() => (document.querySelector('#inner') as any).open && !!document.querySelector('#inner')!.shadowRoot!.querySelector('ui-drawer-content[data-open]'));
  await page.waitForTimeout(300);
  const seen = await tabbed(page, 5);
  assert.ok(seen.every(p => /iname|#inner/.test(p)), `inner stays trapped: ${seen.join(' | ')}`);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !(document.querySelector('#inner') as any).open);
  assert.equal(await isOpen(page), true, 'the outer drawer stays open');
  await page.waitForFunction(() => document.activeElement?.id === 'itrig');
  await page.keyboard.press('Escape'); await settleClosed(page);
  await page.close();
});

test('reduced motion shortens the slide: ui-sdk drives it with animations, so compare their duration', async () => {
  const longest = async (reduced: boolean) => {
    const page = await drawer();
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
    await page.evaluate(() => {
      const root = document.querySelector('#d')!.shadowRoot!, parts = [root.querySelector('ui-drawer-content')!, root.querySelector('ui-drawer-backdrop')!];
      (window as any).longest = 0;
      const tick = () => { for (const part of parts) for (const a of part.getAnimations()) (window as any).longest = Math.max((window as any).longest, Number(a.effect!.getTiming().duration)); (window as any).watch = requestAnimationFrame(tick); };
      tick();
    });
    await page.locator('#trig').click(); await settleOpen(page);
    const ms = await page.evaluate(() => { cancelAnimationFrame((window as any).watch); return (window as any).longest as number; });
    await page.close();
    return ms;
  };
  const [normal, reduced] = [await longest(false), await longest(true)];
  assert.ok(normal >= 300, `the slide animates normally: ${normal}ms`);
  assert.ok(reduced > 0 && reduced <= 200, `and is a short fade under reduced motion: ${reduced}ms`);
});

test('the sheet follows the Style (radius, border or shadow) and the color scheme', async () => {
  const page = await drawer();
  await page.locator('#trig').click(); await settleOpen(page);
  const seen: Record<string, Awaited<ReturnType<typeof look>>> = {};
  for (const style of STYLES) {
    await setAttrs(page, { style });
    seen[style] = await look(page.locator('#d'), '.sheet');
    assert.equal(seen[style].radius, surfaceRadius(style), `${style}: the corner facing the page`);
  }
  assert.deepEqual([seen.Atlas.shadowed, seen.Selene.shadowed, seen.Helios.shadowed, seen.Ares.shadowed], [false, false, true, false], 'only Helios lifts the sheet with a shadow');
  await setAttrs(page, { style: 'Atlas' });
  const light = (await look(page.locator('#d'), '.sheet')).background;
  await setAttrs(page, { 'color-scheme': 'Dark' });
  assert.notEqual((await look(page.locator('#d'), '.sheet')).background, light, 'dark scheme changes the surface');
  await page.close();
});
