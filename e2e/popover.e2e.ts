// Real-keyboard and real-mouse checks for sp-popover against the built Storybook. The panel content is slotted
// light DOM, outside ui-sdk's focus logic, so the wrapper handles aria state, Tab out, focus return and the
// modal Tab wrap itself; story tests use synthetic events and cannot prove that, so Playwright presses and clicks.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright-core';
import type { Server } from 'node:http';
import { launch, openCanvas, setAttrs, setMarkup, startServer } from './harness';
import { focusPath } from './keys';
import { axNames, look, prep, STYLES, surfaceRadius } from './overlay';

let browser: Browser, server: Server, base: string;
before(async () => { ({ server, base } = await startServer()); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });

const CONTENT = `<div slot="content"><input id="email" aria-label="Email" /><button id="send" type="button" data-popover-close>Send</button></div>`;
const popover = async (attrs = '', content = CONTENT, trigger = '<button id="trig">Share</button>', place = ''): Promise<Page> => {
  const page = await openCanvas(browser, base);
  await prep(page);
  await page.addStyleTag({ content: 'body{margin:0}' });
  await setMarkup(page, `<button id="before">Before</button><div style="${place}"><sp-popover id="p" label="Share" ${attrs}>${trigger}${content}</sp-popover></div><button id="after" style="position:fixed;right:20px;bottom:20px">After</button>`);
  await page.locator('#p').evaluate(el => (el as any).updateComplete);
  await page.waitForFunction(() => !!customElements.get('ui-popover') && !!(document.querySelector('#p')!.shadowRoot!.querySelector('ui-popover') as any)?.api);
  await page.evaluate(() => { const p = document.querySelector('#p')!; (p as any).log = []; p.addEventListener('sp-open-change', e => (p as any).log.push((e as CustomEvent).detail.reason + ':' + (e as CustomEvent).detail.open)); });
  return page;
};
const log = (page: Page) => page.locator('#p').evaluate(el => (el as any).log as string[]);
const isOpen = (page: Page) => page.locator('#p').evaluate(el => (el as any).open as boolean);
// Open means shown and finished moving, so geometry reads are stable.
const settleOpen = (page: Page) => page.waitForFunction(() => { const c = document.querySelector('#p')!.shadowRoot!.querySelector('ui-popover-content') as HTMLElement; return c.hasAttribute('data-open') && c.getBoundingClientRect().height > 0 && !c.hasAttribute('data-starting-style') && c.getAnimations().length === 0; });
const settleClosed = (page: Page) => page.waitForFunction(() => { const p = document.querySelector('#p') as any; return !p.open && !p.shadowRoot.querySelector('ui-popover-content').hasAttribute('data-open'); });
const boxes = (page: Page) => page.evaluate(() => {
  const p = document.querySelector('#p')!, panel = p.shadowRoot!.querySelector('ui-popover-content')!, t = p.querySelector('#trig')!.getBoundingClientRect(), c = panel.getBoundingClientRect();
  return { trig: { left: t.left, right: t.right, top: t.top, bottom: t.bottom }, panel: { left: c.left, right: c.right, top: c.top, bottom: c.bottom, w: c.width, h: c.height }, side: panel.getAttribute('data-side'), vw: innerWidth, vh: innerHeight };
});
const tabbed = async (page: Page, n: number, key = 'Tab') => { const seen: string[] = []; for (let i = 0; i < n; i++) { await page.keyboard.press(key); seen.push(await focusPath(page)); } return seen; };

test('Enter, Space and a click open it and a trigger click closes it; the trigger carries aria-haspopup, aria-expanded and aria-controls', async () => {
  const page = await popover();
  const trig = page.locator('#trig');
  const aria = () => page.evaluate(() => { const t = document.querySelector('#trig') as any; return [t.getAttribute('aria-haspopup'), t.getAttribute('aria-expanded'), (t.ariaControlsElements ?? []).map((e: Element) => e.getAttribute('slot')).join()]; });
  assert.deepEqual(await aria(), ['dialog', 'false', '']);
  for (const how of ['Enter', 'Space', 'click']) {
    if (how === 'click') await trig.click(); else { await trig.focus(); await page.keyboard.press(how); }
    await settleOpen(page);
    assert.deepEqual(await aria(), ['dialog', 'true', 'content'], how);
    await trig.click(); await settleClosed(page);
    assert.deepEqual(await aria(), ['dialog', 'false', ''], `closed again after ${how}`);
  }
  assert.deepEqual(await log(page), Array(3).fill(['trigger-press:true', 'trigger-press:false']).flat());
  await page.close();
});

test('the panel is role=dialog named by the label, focus moves to its first control, and the wrapper holds no stray ARIA', async () => {
  const page = await popover();
  await page.locator('#trig').click(); await settleOpen(page);
  assert.deepEqual(await axNames(page, 'dialog'), ['Share']);
  assert.equal(await focusPath(page), 'input#email');
  assert.equal(await page.locator('#p').evaluate(el => el.shadowRoot!.querySelector('ui-popover-content')!.getAttribute('role')), 'dialog');
  assert.equal(await page.locator('#p').evaluate(el => !!el.shadowRoot!.querySelector('.trigger[aria-expanded], .trigger[aria-haspopup]')), false, 'the wrapper around the trigger is not a disclosure');
  await page.close();
});

test('an sp-button trigger gets the disclosure state on the button inside it', async () => {
  const page = await popover('', CONTENT, '<sp-button id="trig">Share</sp-button>');
  const inner = () => page.locator('#trig').evaluate(el => { const b = el.shadowRoot!.querySelector('button')!; return [b.getAttribute('aria-haspopup'), b.getAttribute('aria-expanded')]; });
  await page.waitForFunction(() => document.querySelector('#trig')!.shadowRoot!.querySelector('button')?.getAttribute('aria-expanded') === 'false');
  assert.deepEqual(await inner(), ['dialog', 'false']);
  await page.locator('#trig').click(); await settleOpen(page);
  assert.deepEqual(await inner(), ['dialog', 'true']);
  await page.keyboard.press('Escape'); await settleClosed(page);
  assert.deepEqual(await inner(), ['dialog', 'false']);
  await page.close();
});

test('Escape closes it and focus returns to the trigger, from the first control and from a later one', async () => {
  const page = await popover();
  await page.locator('#trig').focus(); await page.keyboard.press('Enter'); await settleOpen(page);
  await page.keyboard.press('Escape'); await settleClosed(page);
  await page.waitForFunction(() => document.activeElement?.id === 'trig');
  // The wrapper re-asserts focus on the trigger for two frames after Escape, so let that finish before reopening.
  await page.evaluate(() => new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => done())))));
  await page.keyboard.press('Enter'); await settleOpen(page);
  await page.waitForFunction(() => document.activeElement?.id === 'email');
  await page.keyboard.press('Tab');
  assert.equal(await focusPath(page), 'button#send"Send"');
  await page.keyboard.press('Escape'); await settleClosed(page);
  await page.waitForFunction(() => document.activeElement?.id === 'trig');
  assert.deepEqual((await log(page)).filter(e => e.endsWith(':false')), ['escape-key:false', 'escape-key:false']);
  await page.close();
});

test('a press outside closes it and a press inside does not; focus is not pulled back after an outside press', async () => {
  const page = await popover();
  await page.locator('#trig').click(); await settleOpen(page);
  const { panel } = await boxes(page);
  await page.mouse.click(panel.left + panel.w / 2, panel.top + panel.h / 2);
  await page.waitForTimeout(250);
  assert.equal(await isOpen(page), true, 'a press on the panel keeps it open');
  await page.locator('#after').click(); await settleClosed(page);
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'after', 'the pressed control keeps focus');
  assert.match((await log(page)).at(-1)!, /^(outside-press|focus-out):false$/);
  await page.close();
});

test('Tab out of the last control closes it and moves on to the next control; Shift+Tab from the first control goes back to the trigger', async () => {
  const page = await popover();
  await page.locator('#trig').click(); await settleOpen(page);
  const seen = await tabbed(page, 2);
  assert.deepEqual(seen, ['button#send"Send"', 'button#after"After"'], 'Tab leaves the panel for the page');
  await settleClosed(page);
  assert.deepEqual((await log(page)).at(-1), 'focus-out:false');
  await page.locator('#trig').click(); await settleOpen(page);
  await page.keyboard.press('Shift+Tab');
  assert.equal(await focusPath(page), 'button#trig"Share"');
  await page.close();
});

test('a data-popover-close control closes it with reason close-press and returns focus to the trigger', async () => {
  const page = await popover();
  await page.locator('#trig').click(); await settleOpen(page);
  await page.locator('#send').click(); await settleClosed(page);
  assert.equal((await log(page)).at(-1), 'close-press:false');
  await page.waitForFunction(() => document.activeElement?.id === 'trig');
  await page.close();
});

test('ignore-escape and ignore-outside-press keep it open, and a vetoed sp-open-change does too', async () => {
  let page = await popover('ignore-escape ignore-outside-press');
  await page.locator('#trig').click(); await settleOpen(page);
  await page.keyboard.press('Escape'); await page.locator('#after').click(); await page.waitForTimeout(300);
  assert.equal(await isOpen(page), true);
  assert.deepEqual(await log(page), ['trigger-press:true'], 'no event fired for the ignored dismissals');
  await page.close();

  page = await popover();
  await page.locator('#p').evaluate(el => el.addEventListener('sp-open-change', e => { if (!(e as CustomEvent).detail.open) e.preventDefault(); }));
  await page.locator('#trig').click(); await settleOpen(page);
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  assert.equal(await isOpen(page), true, 'the close request was vetoed');
  await page.close();
});

test('modal wraps Tab inside the panel, makes the page inert and closes on an outside press', async () => {
  const page = await popover('modal');
  await page.locator('#trig').click(); await settleOpen(page);
  assert.equal(await page.evaluate(() => (document.getElementById('before') as any).inert && (document.getElementById('after') as any).inert), true, 'the page is inert');
  const forward = await tabbed(page, 5);
  assert.ok(forward.every(p => /^(input#email|button#send"Send")$/.test(p)), `Tab stays in the panel: ${forward.join(' | ')}`);
  assert.deepEqual(forward.slice(0, 3), ['button#send"Send"', 'input#email', 'button#send"Send"'], 'and wraps');
  const back = await tabbed(page, 2, 'Shift+Tab');
  assert.ok(back.every(p => /^(input#email|button#send"Send")$/.test(p)), 'Shift+Tab wraps too');
  await page.mouse.click(5, 5); await settleClosed(page);
  await page.close();
});

test('placement puts the panel on the requested side of the trigger', async () => {
  const place = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%)';
  for (const [placement, test] of [['bottom', (b: any) => b.panel.top >= b.trig.bottom], ['top', (b: any) => b.panel.bottom <= b.trig.top], ['right', (b: any) => b.panel.left >= b.trig.right], ['left', (b: any) => b.panel.right <= b.trig.left]] as const) {
    const page = await popover(`placement="${placement}"`, CONTENT, '<button id="trig">Share</button>', place);
    await page.locator('#trig').click(); await settleOpen(page);
    const b = await boxes(page);
    assert.ok(test(b), `${placement}: ${JSON.stringify(b)}`);
    assert.equal(b.side, placement);
    await page.close();
  }
});

test('near a viewport edge the panel flips to the side with room and stays on screen', async () => {
  let page = await popover('placement="bottom"', CONTENT, '<button id="trig">Share</button>', 'position:fixed;left:200px;bottom:12px');
  await page.locator('#trig').click(); await settleOpen(page);
  let b = await boxes(page);
  assert.equal(b.side, 'top', 'no room below, so it opens above');
  assert.ok(b.panel.bottom <= b.trig.top && b.panel.top >= 0, JSON.stringify(b));
  await page.close();

  page = await popover('placement="right"', CONTENT, '<button id="trig">Share</button>', 'position:fixed;right:12px;top:200px');
  await page.locator('#trig').click(); await settleOpen(page);
  b = await boxes(page);
  assert.equal(b.side, 'left', 'no room to the right, so it opens to the left');
  assert.ok(b.panel.right <= b.trig.left && b.panel.left >= 0, JSON.stringify(b));
  await page.close();

  // Resizing the window under an open panel moves it: shrink the height until the room below runs out.
  page = await popover('placement="bottom"', CONTENT, '<button id="trig">Share</button>', 'position:fixed;left:200px;top:300px');
  await page.locator('#trig').click(); await settleOpen(page);
  assert.equal((await boxes(page)).side, 'bottom');
  await page.setViewportSize({ width: 1280, height: 340 });
  await page.waitForFunction(() => document.querySelector('#p')!.shadowRoot!.querySelector('ui-popover-content')!.getAttribute('data-side') === 'top');
  b = await boxes(page);
  assert.ok(b.panel.top >= 0 && b.panel.bottom <= b.trig.top, `flipped above after the resize: ${JSON.stringify(b)}`);
  await page.close();
});

test('a panel wider than the room beside it shifts back inside the viewport', async () => {
  const page = await popover('placement="bottom"', `<div slot="content" style="width:320px"><input id="email" aria-label="Email" /></div>`, '<button id="trig">Share</button>', 'position:fixed;right:4px;top:100px');
  await page.locator('#trig').click(); await settleOpen(page);
  const b = await boxes(page);
  assert.ok(b.panel.right <= b.vw && b.panel.left >= 0, `shifted to fit: ${JSON.stringify(b)}`);
  await page.close();
});

test('the panel follows the Style (radius, border or shadow) and the color scheme', async () => {
  const page = await popover();
  await page.locator('#trig').click(); await settleOpen(page);
  const seen: Record<string, Awaited<ReturnType<typeof look>>> = {};
  for (const style of STYLES) {
    await setAttrs(page, { style });
    seen[style] = await look(page.locator('#p'), 'ui-popover-content');
    assert.equal(seen[style].radius, surfaceRadius(style), style);
  }
  assert.equal(seen.Ares.border, '2px');
  assert.equal(seen.Atlas.border, '1px');
  assert.deepEqual([seen.Atlas.shadowed, seen.Selene.shadowed, seen.Helios.shadowed, seen.Ares.shadowed], [false, false, true, false], 'only Helios lifts the panel with a shadow');
  await setAttrs(page, { style: 'Atlas' });
  const light = (await look(page.locator('#p'), 'ui-popover-content')).background;
  await setAttrs(page, { 'color-scheme': 'Dark' });
  assert.notEqual((await look(page.locator('#p'), 'ui-popover-content')).background, light, 'dark scheme changes the surface');
  await page.close();
});
