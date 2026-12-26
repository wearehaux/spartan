// Real-keyboard and real-mouse checks for sp-dialog against the built Storybook. Slotted content sits outside
// ui-sdk's focus logic, so the wrapper wraps Tab, closes on Escape and returns focus itself; story tests use
// synthetic events and cannot prove that, so Playwright presses the keys and clicks the page here.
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

const BODY = `<span slot="title">Rename chat</span><span slot="description">Pick a name.</span>
  <input id="name" aria-label="Chat name" value="Planning" />
  <button id="cancel" slot="footer" data-dialog-close>Cancel</button><button id="save" slot="footer" data-dialog-close="save">Save</button>`;
const dialog = async (attrs = '', body = BODY, trigger = '<button slot="trigger" id="trig">Rename</button>'): Promise<Page> => {
  const page = await openCanvas(browser, base);
  await prep(page);
  await setMarkup(page, `<button id="before">Before</button><sp-dialog id="d" ${attrs}>${trigger}${body}</sp-dialog><button id="after">After</button>`);
  await page.locator('#d').evaluate(el => (el as any).updateComplete);
  await page.waitForFunction(() => !!(document.querySelector('#d')!.shadowRoot!.querySelector('.root') as any)?.api);
  await page.evaluate(() => { const d = document.querySelector('#d')!; (d as any).log = []; d.addEventListener('sp-open-change', e => (d as any).log.push((e as CustomEvent).detail.reason + ':' + (e as CustomEvent).detail.open)); d.addEventListener('sp-dismiss-attempt', e => (d as any).log.push('refused:' + (e as CustomEvent).detail.reason)); });
  return page;
};
const log = (page: Page) => page.locator('#d').evaluate(el => (el as any).log as string[]);
const isOpen = (page: Page) => page.locator('#d').evaluate(el => el.hasAttribute('open'));
// Open means shown, past its starting style and finished moving, so geometry reads are stable.
const settleOpen = async (page: Page) => { await page.waitForFunction(() => { const c = document.querySelector('#d')!.shadowRoot!.querySelector('.content') as HTMLElement; return c.matches(':popover-open') && c.getBoundingClientRect().height > 0 && !c.hasAttribute('data-starting-style') && c.getAnimations().length === 0; }); };
const settleClosed = (page: Page) => page.waitForFunction(() => { const d = document.querySelector('#d') as any; return !d.open && !(document.getElementById('before') as any).inert; });
// The title and description are slots, so read the text they show, not the (empty) element the ARIA ids point at.
const content = (page: Page) => page.locator('#d').evaluate(el => {
  const c = el.shadowRoot!.querySelector('.content')!, r = c.getBoundingClientRect(), root = el.shadowRoot!;
  const slotText = (id: string | null) => (id ? [...(root.getElementById(id)!.querySelector('slot') as HTMLSlotElement).assignedNodes()].map(x => x.textContent).join('').trim() : null);
  return { role: c.getAttribute('role'), modal: c.getAttribute('aria-modal'), name: slotText(c.getAttribute('aria-labelledby')) ?? c.getAttribute('aria-label'), desc: slotText(c.getAttribute('aria-describedby')), box: { x: r.x, y: r.y, w: r.width, h: r.height } };
});
const tabbed = async (page: Page, n: number, key = 'Tab') => { const seen: string[] = []; for (let i = 0; i < n; i++) { await page.keyboard.press(key); seen.push(await focusPath(page)); } return seen; };

test('Enter, Space and a mouse click on the trigger each open it; the trigger advertises the dialog and its state', async () => {
  const page = await dialog();
  const trig = page.locator('#trig');
  assert.equal(await trig.getAttribute('aria-haspopup'), 'dialog');
  assert.equal(await trig.getAttribute('aria-expanded'), 'false');
  for (const how of ['Enter', 'Space', 'click']) {
    if (how === 'click') await trig.click(); else { await trig.focus(); await page.keyboard.press(how); }
    await settleOpen(page);
    assert.equal(await trig.getAttribute('aria-expanded'), 'true', how);
    await page.keyboard.press('Escape'); await settleClosed(page);
    assert.equal(await trig.getAttribute('aria-expanded'), 'false', `closed after ${how}`);
  }
  assert.deepEqual(await log(page), ['trigger:true', 'escape:false', 'trigger:true', 'escape:false', 'trigger:true', 'escape:false']);
  await page.close();
});

test('an open dialog is role=dialog and aria-modal, named by its title and described by its description; focus moves in', async () => {
  const page = await dialog();
  await page.locator('#trig').focus(); await page.keyboard.press('Enter'); await settleOpen(page);
  const c = await content(page);
  assert.deepEqual([c.role, c.modal, c.name], ['dialog', 'true', 'Rename chat']);
  assert.equal(c.desc, 'Pick a name.', 'described by the description slot');
  assert.deepEqual(await axNames(page, 'dialog'), ['Rename chat'], 'the name Chrome computes');
  assert.equal(await focusPath(page), 'input#name', 'focus lands on the first focusable control in the body');
  assert.ok(c.box.w > 200 && c.box.h > 100 && c.box.x > 0 && c.box.y > 0, 'centered on screen');
  await page.close();
});

test('an sp-button trigger advertises the dialog and its state on the button inside it', async () => {
  const page = await dialog('', BODY, '<sp-button slot="trigger" id="trig">Rename</sp-button>');
  const inner = () => page.locator('#trig').evaluate(el => { const b = el.shadowRoot!.querySelector('button')!; return [b.getAttribute('aria-haspopup'), b.getAttribute('aria-expanded')]; });
  await page.waitForFunction(() => document.querySelector('#trig')!.shadowRoot!.querySelector('button')!.getAttribute('aria-haspopup') === 'dialog');
  assert.deepEqual(await inner(), ['dialog', 'false']);
  await page.locator('#trig').click(); await settleOpen(page);
  assert.deepEqual(await inner(), ['dialog', 'true']);
  await page.keyboard.press('Escape'); await settleClosed(page);
  assert.deepEqual(await inner(), ['dialog', 'false']);
  await page.close();
});

test('without a title slot the label names the dialog', async () => {
  const page = await dialog('label="Settings"', '<input id="name" aria-label="Chat name" />');
  await page.locator('#trig').click(); await settleOpen(page);
  assert.equal((await content(page)).name, 'Settings');
  assert.deepEqual(await axNames(page, 'dialog'), ['Settings']);
  await page.close();
});

test('Tab and Shift+Tab wrap inside the dialog and never reach the page behind, which is inert and scroll-locked', async () => {
  const page = await dialog();
  await page.locator('#trig').click(); await settleOpen(page);
  assert.equal(await page.evaluate(() => (document.getElementById('before') as any).inert && (document.getElementById('after') as any).inert), true, 'the page is inert');
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).overflow), 'hidden', 'page scroll is locked');
  const forward = await tabbed(page, 8);
  assert.deepEqual(forward.slice(0, 4), ['button#cancel"Cancel"', 'button#save"Save"', 'sp-dialog#d > sp-icon-button > button""', 'input#name'], 'footer, then the close button, then wraps to the first control');
  assert.deepEqual(forward.slice(4), forward.slice(0, 4), 'the cycle repeats');
  assert.ok(forward.every(p => !/#(before|after|trig)\b/.test(p)), 'focus never leaves the dialog');
  const back = await tabbed(page, 4, 'Shift+Tab');
  assert.deepEqual(back, ['sp-dialog#d > sp-icon-button > button""', 'button#save"Save"', 'button#cancel"Cancel"', 'input#name'], 'Shift+Tab walks the cycle backwards');
  assert.equal((await tabbed(page, 1, 'Shift+Tab'))[0], 'sp-dialog#d > sp-icon-button > button""', 'Shift+Tab from the first stop wraps to the last');
  await page.close();
});

test('Escape closes from slotted content, returns focus to the trigger and restores the page', async () => {
  const page = await dialog();
  await page.locator('#trig').focus(); await page.keyboard.press('Enter'); await settleOpen(page);
  await page.keyboard.press('Escape'); await settleClosed(page);
  assert.equal(await isOpen(page), false);
  await page.waitForFunction(() => document.activeElement?.id === 'trig');
  assert.equal(await focusPath(page), 'button#trig"Rename"');
  await page.waitForFunction(() => getComputedStyle(document.documentElement).overflow !== 'hidden');
  await page.keyboard.press('Tab');
  assert.equal(await focusPath(page), 'button#after"After"', 'the page is reachable by Tab again');
  await page.close();
});

test('a backdrop click closes it, a click inside does not, and the reason is backdrop', async () => {
  const page = await dialog();
  await page.locator('#trig').click(); await settleOpen(page);
  const { box } = await content(page);
  await page.mouse.click(box.x + box.w / 2, box.y + 20);
  assert.equal(await isOpen(page), true, 'a press on the surface keeps it open');
  await page.mouse.click(5, 5);
  await settleClosed(page);
  assert.deepEqual(await log(page), ['trigger:true', 'backdrop:false']);
  await page.waitForFunction(() => document.activeElement?.id === 'trig');
  await page.close();
});

test('the built-in close button and a data-dialog-close control close it with their own reason and return value', async () => {
  const page = await dialog();
  await page.locator('#trig').click(); await settleOpen(page);
  await page.locator('sp-dialog sp-icon-button').click(); await settleClosed(page);
  await page.locator('#trig').click(); await settleOpen(page);
  await page.locator('#save').click(); await settleClosed(page);
  assert.equal(await page.locator('#d').evaluate(el => (el as any).returnValue), 'save');
  await page.locator('#trig').click(); await settleOpen(page);
  await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); // Cancel, then Save
  assert.equal((await focusPath(page)), 'button#save"Save"');
  await page.keyboard.press('Enter'); await settleClosed(page);
  assert.deepEqual((await log(page)).filter(e => e.endsWith(':false')), ['close-button:false', 'action:false', 'action:false']);
  assert.equal(await page.locator('#d').evaluate(el => (el as any).returnValue), 'save');
  await page.close();
});

test('no-backdrop-close ignores a backdrop click but Escape still closes; non-dismissible refuses both and reports the attempts', async () => {
  let page = await dialog('no-backdrop-close');
  await page.locator('#trig').click(); await settleOpen(page);
  await page.mouse.click(5, 5);
  await page.waitForTimeout(300);
  assert.equal(await isOpen(page), true, 'the backdrop click did nothing');
  await page.keyboard.press('Escape'); await settleClosed(page);
  await page.close();

  page = await dialog('non-dismissible');
  await page.locator('#trig').click(); await settleOpen(page);
  await page.keyboard.press('Escape'); await page.mouse.click(5, 5);
  await page.waitForFunction(() => (document.querySelector('#d') as any).log.filter((e: string) => e.startsWith('refused')).length >= 2);
  assert.equal(await isOpen(page), true);
  assert.deepEqual((await log(page)).filter(e => e.startsWith('refused')).sort(), ['refused:backdrop', 'refused:escape']);
  await page.locator('sp-dialog sp-icon-button').click(); await settleClosed(page);
  assert.equal(await isOpen(page), false, 'the close button still works');
  await page.close();
});

test('an alert dialog is role=alertdialog, has no close button, ignores the backdrop and focuses the safe answer first', async () => {
  const page = await dialog('alert', '<span slot="title">Delete chat?</span><span slot="description">This cannot be undone.</span><button id="cancel" slot="footer" data-dialog-close>Cancel</button><button id="del" slot="footer" data-dialog-close="delete">Delete</button>');
  await page.locator('#trig').click(); await settleOpen(page);
  assert.equal((await content(page)).role, 'alertdialog');
  assert.equal(await page.locator('#d').evaluate(el => !!el.shadowRoot!.querySelector('.close')), false);
  await page.waitForFunction(() => document.activeElement?.id === 'cancel');
  await page.mouse.click(5, 5); await page.waitForTimeout(300);
  assert.equal(await isOpen(page), true);
  await page.keyboard.press('Escape'); await settleClosed(page);
  await page.close();
});

test('non-modal leaves the page live: no backdrop, no inert page, Tab can leave, Escape still closes', async () => {
  const page = await dialog('non-modal');
  await page.locator('#trig').click(); await settleOpen(page);
  assert.equal(await page.locator('#d').evaluate(el => !el.shadowRoot!.querySelector('.backdrop')), true);
  assert.equal(await page.evaluate(() => (document.getElementById('before') as any).inert), false);
  const seen = await tabbed(page, 6);
  assert.ok(seen.some(p => p === 'button#after"After"'), `Tab leaves the dialog: ${seen.join(' | ')}`);
  await page.locator('#name').focus(); await page.keyboard.press('Escape'); await settleClosed(page);
  await page.close();
});

test('a nested dialog traps focus in itself, Escape closes only the inner one and focus returns to the inner trigger', async () => {
  const page = await dialog('', `<span slot="title">Outer</span>
    <sp-dialog id="inner"><button slot="trigger" id="itrig">Open inner</button><span slot="title">Inner</span><input id="iname" aria-label="Inner name" /></sp-dialog>
    <button id="ocancel" slot="footer" data-dialog-close>Cancel</button>`);
  await page.locator('#trig').click(); await settleOpen(page);
  await page.locator('#itrig').focus(); await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.activeElement?.id === 'iname');
  const seen = await tabbed(page, 6);
  assert.ok(seen.every(p => /^input#iname$|sp-icon-button/.test(p) && !/#itrig|#ocancel/.test(p)), `inner stays trapped: ${seen.join(' | ')}`);
  await page.locator('#iname').focus(); await page.keyboard.press('Escape');
  await page.waitForFunction(() => !(document.querySelector('#inner') as any).open);
  assert.equal(await isOpen(page), true, 'the outer dialog stays open');
  await page.waitForFunction(() => document.activeElement?.id === 'itrig');
  await page.keyboard.press('Escape'); await settleClosed(page);
  await page.close();
});

test('at narrow widths it becomes a bottom sheet pinned to the viewport edge; narrow=fullscreen fills the screen', async () => {
  let page = await dialog();
  await page.setViewportSize({ width: 390, height: 700 });
  await page.waitForFunction(() => document.querySelector('#d')!.hasAttribute('data-narrow'));
  await page.locator('#trig').click(); await settleOpen(page);
  let { box } = await content(page);
  assert.deepEqual([Math.round(box.x), Math.round(box.w), Math.round(box.y + box.h)], [0, 390, 700], 'full width, resting on the bottom edge');
  await page.close();
  page = await dialog('narrow="fullscreen"');
  await page.setViewportSize({ width: 390, height: 700 });
  await page.waitForFunction(() => document.querySelector('#d')!.hasAttribute('data-narrow'));
  await page.locator('#trig').click(); await settleOpen(page);
  ({ box } = await content(page));
  assert.deepEqual([Math.round(box.x), Math.round(box.y), Math.round(box.w), Math.round(box.h)], [0, 0, 390, 700]);
  await page.close();
});

test('the panel and backdrop share their timing, and reduced motion keeps only the fade', async () => {
  const page = await dialog();
  const motion = () => page.locator('#d').evaluate(el => {
    const pick = (sel: string) => { const s = getComputedStyle(el.shadowRoot!.querySelector(sel)!); return { property: s.transitionProperty, duration: s.transitionDuration.split(', ')[0], easing: s.transitionTimingFunction.split(', ')[0] }; };
    return { content: pick('.content'), backdrop: pick('.backdrop') };
  });
  const on = await motion();
  assert.notEqual(on.content.duration, '0s', 'motion is on by default');
  assert.match(on.content.property, /scale/);
  assert.deepEqual([on.backdrop.duration, on.backdrop.easing], [on.content.duration, on.content.easing], 'the backdrop moves with the panel');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const reduced = await motion();
  assert.equal(reduced.content.property, 'opacity', 'reduced motion drops the scale and the slide');
  assert.notEqual(reduced.content.duration, '0s', 'and keeps the fade');
  await page.close();
});

test('the surface follows the Style (radius, border or shadow) and the color scheme', async () => {
  const page = await dialog();
  await page.locator('#trig').click(); await settleOpen(page);
  const seen: Record<string, Awaited<ReturnType<typeof look>>> = {};
  for (const style of STYLES) {
    await setAttrs(page, { style });
    seen[style] = await look(page.locator('#d'), '.content');
    assert.equal(seen[style].radius, surfaceRadius(style), style);
  }
  assert.equal(seen.Ares.radius, '0px');
  assert.equal(seen.Ares.border, '2px', 'Ares draws a heavier outline');
  assert.equal(seen.Atlas.border, '1px');
  assert.deepEqual([seen.Atlas.shadowed, seen.Selene.shadowed, seen.Helios.shadowed, seen.Ares.shadowed], [false, false, true, false], 'only Helios lifts the surface with a shadow');
  await setAttrs(page, { style: 'Atlas' });
  const light = (await look(page.locator('#d'), '.content')).background;
  await setAttrs(page, { 'color-scheme': 'Dark' });
  assert.notEqual((await look(page.locator('#d'), '.content')).background, light, 'dark scheme changes the surface');
  await page.close();
});
