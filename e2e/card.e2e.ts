// Real-keyboard and real-mouse checks for sp-card against the built Storybook. The interactive card stretches a
// slotted link over the whole card with a pseudo-element and keeps `action` and `footer` controls above it; story
// tests use synthetic events and cannot Tab into a shadow root or prove which element a real click lands on.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright-core';
import type { Server } from 'node:http';
import { launch, openCanvas, setAttrs, setMarkup, startServer } from './harness';
import { focusPath } from './keys';
import { look, prep, STYLES, surfaceRadius } from './overlay';

let browser: Browser, server: Server, base: string;
before(async () => { ({ server, base } = await startServer()); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });

const LINK = `<a slot="title" id="link" href="#project">Project Alpha</a>`;
const PARTS = `<span slot="description">Quarterly planning</span><button slot="action" id="act" type="button">Menu</button><p id="body" style="margin:0;height:80px">Body copy</p><button slot="footer" id="foot" type="button">Share</button>`;
const card = async (attrs = '', inner = LINK + PARTS, style = 'inline-size:320px'): Promise<Page> => {
  const page = await openCanvas(browser, base);
  await prep(page);
  await page.addStyleTag({ content: 'body{margin:0}' });
  await setMarkup(page, `<button id="before">Before</button><sp-card id="c" ${attrs} style="${style}">${inner}</sp-card><button id="after">After</button>`);
  await page.locator('#c').evaluate(el => (el as any).updateComplete);
  // Counts the clicks each control receives, so a click that lands on the card is told apart from one that lands on a control.
  await page.evaluate(() => { (window as any).clicks = { link: 0, act: 0, foot: 0 }; for (const id of ['link', 'act', 'foot']) document.getElementById(id)?.addEventListener('click', e => { e.preventDefault(); (window as any).clicks[id]++; }); });
  return page;
};
const clicks = (page: Page) => page.evaluate(() => ({ ...(window as any).clicks }));
const base_ = (page: Page) => page.locator('#c').evaluate(el => { const r = el.shadowRoot!.querySelector('.base')!.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
const box = (page: Page, sel: string) => page.locator(sel).evaluate(el => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });

test('an interactive card is one tab stop on the title link, then the action and footer controls in order; Shift+Tab walks back', async () => {
  const page = await card('interactive');
  await page.locator('#before').focus();
  const forward: string[] = [];
  for (let i = 0; i < 4; i++) { await page.keyboard.press('Tab'); forward.push(await focusPath(page)); }
  assert.deepEqual(forward, ['a#link', 'button#act"Menu"', 'button#foot"Share"', 'button#after"After"'], 'slotted light DOM controls are focused in place, so there is no shadow path');
  const back: string[] = [];
  for (let i = 0; i < 4; i++) { await page.keyboard.press('Shift+Tab'); back.push(await focusPath(page)); }
  assert.deepEqual(back, ['button#foot"Share"', 'button#act"Menu"', 'a#link', 'button#before"Before"']);
  await page.close();
});

test('the focus ring is drawn on the stretched pseudo-element, only for keyboard focus, and covers the card', async () => {
  const page = await card('interactive');
  const ring = () => page.locator('#link').evaluate(el => { const a = getComputedStyle(el, '::after'), s = getComputedStyle(el); return { style: a.outlineStyle, width: a.outlineWidth, linkOutline: s.outlineStyle, w: parseFloat(a.width), h: parseFloat(a.height), pos: a.position }; });
  const idle = await ring();
  assert.equal(idle.style, 'none', 'no ring while idle');
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  const focused = await ring();
  assert.equal(focused.style, 'solid'); assert.notEqual(focused.width, '0px');
  assert.equal(focused.pos, 'absolute');
  const card_ = await base_(page);
  assert.ok(Math.abs(focused.w - (card_.w - 2)) <= 1 && Math.abs(focused.h - (card_.h - 2)) <= 1, `the hit area covers the card: ${JSON.stringify({ focused, card_ })}`);
  await page.close();
});

// The ui-sdk stylesheet is document-level CSS (`:is(a, summary):focus-visible { outline: 4px solid var(--ui-ring) }`),
// and a document rule beats the card's `::slotted(a) { outline: none }`, so a slotted <a> draws its own 4px ring in
// addition to the card ring. The ::slotted rule therefore uses `outline: none !important`, and this test guards it.
test('the focused title link draws no ring of its own, only the card ring', async () => {
  const page = await card('interactive');
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  assert.equal(await page.locator('#link').evaluate(el => getComputedStyle(el).outlineStyle), 'none');
  await page.close();
});

test('Enter activates the target; a real click on blank card area activates it; clicks on action and footer controls do not', async () => {
  const page = await card('interactive');
  await page.locator('#before').focus(); await page.keyboard.press('Tab'); await page.keyboard.press('Enter');
  assert.deepEqual(await clicks(page), { link: 1, act: 0, foot: 0 });
  const body = await box(page, '#body');
  await page.mouse.click(body.x + body.w / 2, body.y + body.h / 2);
  assert.deepEqual(await clicks(page), { link: 2, act: 0, foot: 0 }, 'blank body area is the stretched hit area');
  const c = await base_(page);
  await page.mouse.click(c.x + c.w - 6, c.y + 6);
  assert.deepEqual(await clicks(page), { link: 3, act: 0, foot: 0 }, 'so is the padding at the corner');
  const act = await box(page, '#act'); await page.mouse.click(act.x + act.w / 2, act.y + act.h / 2);
  assert.deepEqual(await clicks(page), { link: 3, act: 1, foot: 0 }, 'the action control keeps its own click');
  const foot = await box(page, '#foot'); await page.mouse.click(foot.x + foot.w / 2, foot.y + foot.h / 2);
  assert.deepEqual(await clicks(page), { link: 3, act: 1, foot: 1 }, 'the footer control keeps its own click');
  await page.keyboard.press('Space');
  assert.deepEqual(await clicks(page), { link: 3, act: 1, foot: 2 }, 'and Space presses the focused footer button, not the card');
  await page.close();
});

test('a button title works the same way: Space and Enter press it and a card click presses it', async () => {
  const page = await card('interactive', `<button slot="title" id="link" type="button">Open project</button>${PARTS}`);
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  assert.equal(await focusPath(page), 'button#link"Open project"');
  await page.keyboard.press('Enter'); await page.keyboard.press('Space');
  const body = await box(page, '#body'); await page.mouse.click(body.x + 10, body.y + 10);
  assert.equal((await clicks(page)).link, 3);
  await page.close();
});

test('a card that is not interactive has no stretched hit area: blank clicks do nothing, and the link is still one tab stop', async () => {
  const page = await card('');
  const body = await box(page, '#body'); await page.mouse.click(body.x + body.w / 2, body.y + body.h / 2);
  assert.equal((await clicks(page)).link, 0);
  assert.equal(await page.locator('#link').evaluate(el => getComputedStyle(el, '::after').position), 'static');
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  assert.equal(await focusPath(page), 'a#link');
  await page.close();
});

test('the title is a real heading at the chosen level, with level 3 as the default and invalid values falling back', async () => {
  const page = await card('', `<span slot="title">Plain title</span>${PARTS}`);
  const level = () => page.locator('#c').evaluate(el => el.shadowRoot!.querySelector('.title')!.localName);
  assert.equal(await level(), 'h3');
  assert.match(await page.locator('#c').ariaSnapshot(), /heading "Plain title" \[level=3\]/);
  await page.locator('#c').evaluate(el => ((el as any).headingLevel = 5)); await page.locator('#c').evaluate(el => (el as any).updateComplete);
  assert.equal(await level(), 'h5'); assert.match(await page.locator('#c').ariaSnapshot(), /heading "Plain title" \[level=5\]/);
  await page.locator('#c').evaluate(el => ((el as any).headingLevel = 9)); await page.locator('#c').evaluate(el => (el as any).updateComplete);
  assert.equal(await level(), 'h3', 'out of range falls back to 3');
  await page.close();
});

test('selected draws a ring without changing the card size or the position of its content', async () => {
  const page = await card('interactive');
  const before = [await base_(page), await box(page, '#body'), await box(page, '#foot')];
  await page.locator('#c').evaluate(el => ((el as any).selected = true)); await page.locator('#c').evaluate(el => (el as any).updateComplete);
  assert.deepEqual([await base_(page), await box(page, '#body'), await box(page, '#foot')], before);
  const ring = await page.locator('#c').evaluate(el => { const s = getComputedStyle(el.shadowRoot!.querySelector('.base')!, '::after'); return { style: s.borderTopStyle, width: s.borderTopWidth, color: s.borderTopColor }; });
  assert.equal(ring.style, 'solid'); assert.notEqual(ring.width, '0px');
  assert.equal(await page.locator('#c').evaluate(el => el.hasAttribute('aria-selected') || el.hasAttribute('aria-pressed')), false, 'selection is visual only');
  await page.close();
});

test('vertical puts the media above the body; horizontal puts it beside the body, mirrors under dir=rtl, and wraps above when narrow', async () => {
  const media = `<div slot="media" id="media" style="min-height:120px;background:#888"></div>`;
  const geometry = (page: Page) => page.evaluate(() => { const m = document.getElementById('media')!.getBoundingClientRect(), b = document.querySelector('#c')!.shadowRoot!.querySelector('.body')!.getBoundingClientRect(); return { mTop: m.top, mBottom: m.bottom, mLeft: m.left, mRight: m.right, bTop: b.top, bLeft: b.left, bRight: b.right }; });
  let page = await card('', media + LINK + PARTS);
  let g = await geometry(page);
  assert.ok(g.mBottom <= g.bTop + 1 && g.mTop < g.bTop, 'media above body');
  await page.close();
  page = await card('orientation="horizontal"', media + LINK + PARTS, 'inline-size:640px');
  g = await geometry(page);
  assert.ok(g.mRight <= g.bLeft + 1 && Math.abs(g.mTop - g.bTop) <= 1, `media beside body at start: ${JSON.stringify(g)}`);
  await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
  g = await geometry(page);
  assert.ok(g.bRight <= g.mLeft + 1, 'media on the right under rtl');
  await page.evaluate(() => { document.documentElement.dir = 'ltr'; (document.getElementById('c') as HTMLElement).style.inlineSize = '220px'; });
  g = await geometry(page);
  assert.ok(g.mBottom <= g.bTop + 1, 'media wraps above the body when narrow, with no breakpoint');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await page.close();
});

test('the surface follows the Style (radius, border or shadow) and the color scheme; variants override it', async () => {
  const page = await card('interactive');
  const seen: Record<string, Awaited<ReturnType<typeof look>>> = {};
  for (const style of STYLES) {
    await setAttrs(page, { style });
    seen[style] = await look(page.locator('#c'), '.base');
    assert.equal(seen[style].radius, surfaceRadius(style), style);
  }
  assert.equal(seen.Ares.radius, '0px'); assert.equal(seen.Ares.border, '2px', 'Ares draws a heavier outline'); assert.equal(seen.Atlas.border, '1px');
  assert.deepEqual([seen.Atlas.shadowed, seen.Selene.shadowed, seen.Helios.shadowed, seen.Ares.shadowed], [false, false, true, false], 'only Helios lifts the default surface with a shadow');
  await setAttrs(page, { style: 'Atlas' });
  await page.locator('#c').evaluate(el => el.setAttribute('variant', 'elevated'));
  assert.equal((await look(page.locator('#c'), '.base')).shadowed, true, 'elevated lifts the card in every Style');
  await page.locator('#c').evaluate(el => el.setAttribute('variant', 'outline'));
  assert.equal((await look(page.locator('#c'), '.base')).shadowed, false);
  await page.locator('#c').evaluate(el => el.removeAttribute('variant'));
  const light = (await look(page.locator('#c'), '.base')).background;
  await setAttrs(page, { 'color-scheme': 'Dark' });
  assert.notEqual((await look(page.locator('#c'), '.base')).background, light, 'dark scheme changes the surface');
  await page.close();
});

test('motion: pressing the title of an interactive card presses the whole card; an action or footer press does not', async () => {
  const page = await card('interactive');
  const scale = () => page.locator('#c').evaluate(el => getComputedStyle(el.shadowRoot!.querySelector('.base')!).scale);
  const settle = (value: string) => page.waitForFunction(v => getComputedStyle(document.querySelector('#c')!.shadowRoot!.querySelector('.base')!).scale === v, value);
  assert.equal(await scale(), 'none');
  const body = await box(page, '#body');
  await page.mouse.move(body.x + body.w / 2, body.y + body.h / 2);
  await page.mouse.down();
  await settle('0.97');
  await page.mouse.up();
  await settle('none');
  const foot = await box(page, '#foot');
  await page.mouse.move(foot.x + foot.w / 2, foot.y + foot.h / 2);
  await page.mouse.down();
  assert.equal(await scale(), 'none', 'a footer control keeps the card still');
  await page.mouse.up();
  // A static card never presses, and reduced motion drops the press scale.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.mouse.move(body.x + body.w / 2, body.y + body.h / 2);
  await page.mouse.down();
  assert.equal(await scale(), 'none');
  await page.mouse.up();
  await page.close();
});
