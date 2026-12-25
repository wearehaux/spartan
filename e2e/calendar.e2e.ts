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
  await page.goto(`${base}/iframe.html?id=components-calendar--styles&viewMode=story`);
  await page.waitForFunction(() => !!customElements.get('sp-calendar') && !!customElements.get('ui-calendar'));
  await page.evaluate(markup => {
    // Not the hidden attribute: Storybook removes it when the story finishes rendering, and the story is wider than 320 px.
    document.getElementById('storybook-root')!.style.setProperty('display', 'none', 'important');
    let fixture = document.getElementById('calendar-test-root');
    if (!fixture) { fixture = document.createElement('div'); fixture.id = 'calendar-test-root'; document.body.append(fixture); }
    fixture.innerHTML = markup;
  }, markup);
  await page.locator('#c').evaluate(async el => { await (el as any).updateComplete; });
  await page.waitForFunction(() => (document.querySelector('#c') as HTMLElement).shadowRoot!.querySelectorAll('ui-calendar-day').length > 27);
  return page;
};
const day = (page: Page, date: string) => page.locator(`#c ui-calendar-day[value="${date}"]`);
const focused = (page: Page) => page.locator('#c').evaluate(el => el.shadowRoot!.activeElement?.getAttribute('value') ?? null);
const heading = (page: Page) => page.locator('#c ui-calendar-heading').textContent().then(t => t?.trim());
const value = (page: Page) => page.locator('#c').evaluate(el => (el as any).value);

test('APG date grid keys move focus by day, week, week edge, month and year, and Enter or Space pick once', async () => {
  const p = await open('<button id="before">Before</button><sp-calendar id="c" today="2026-10-16" value="2026-10-16" locale="en-US"></sp-calendar><button id="after">After</button>');
  await p.locator('#c').evaluate(el => { (el as any).events = 0; el.addEventListener('change', () => (el as any).events++); });
  await p.locator('#before').focus();
  // Tab order: Previous, Next, then the grid's one stop on the selected date.
  await p.keyboard.press('Tab'); await p.keyboard.press('Tab'); await p.keyboard.press('Tab');
  assert.equal(await focused(p), '2026-10-16', 'the selected date holds the one Tab stop');
  await p.keyboard.press('ArrowRight'); assert.equal(await focused(p), '2026-10-17');
  await p.keyboard.press('ArrowDown'); assert.equal(await focused(p), '2026-10-24');
  await p.keyboard.press('Home'); assert.equal(await focused(p), '2026-10-18');
  await p.keyboard.press('End'); assert.equal(await focused(p), '2026-10-24');
  await p.keyboard.press('PageDown'); assert.equal(await focused(p), '2026-11-24'); assert.equal(await heading(p), 'November 2026');
  await p.keyboard.press('Shift+PageUp'); assert.equal(await focused(p), '2025-11-24');
  await p.keyboard.press('Shift+PageDown'); await p.keyboard.press('PageUp');
  assert.equal(await heading(p), 'October 2026');
  assert.equal(await p.locator('#c').evaluate(el => el.shadowRoot!.querySelector('.months')!.hasAttribute('data-turn')), false, 'keyboard turns are instant');
  await p.keyboard.press('Enter'); assert.equal(await value(p), '2026-10-24');
  await p.keyboard.press('ArrowLeft'); await p.keyboard.press(' '); assert.equal(await value(p), '2026-10-23');
  assert.equal(await p.locator('#c').evaluate(el => (el as any).events), 2);
  await p.keyboard.press('Tab');
  assert.equal(await p.evaluate(() => document.activeElement?.id), 'after', 'Tab leaves the grid after one stop');
  await p.close();
});

test('range mode previews with keys, Escape drops the start, and min, max and unavailable dates hold', async () => {
  const p = await open('<sp-calendar id="c" mode="range" today="2026-10-16" min="2026-10-05" max="2026-10-28" unavailable="2026-10-21" locale="en-US"></sp-calendar>');
  await day(p, '2026-10-12').click();
  await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight');
  assert.equal(await day(p, '2026-10-13').getAttribute('data-preview'), '');
  await p.keyboard.press('Escape');
  assert.equal(await day(p, '2026-10-13').getAttribute('data-preview'), null);
  await day(p, '2026-10-12').click(); await day(p, '2026-10-15').click();
  assert.equal(await value(p), '2026-10-12,2026-10-15');
  await day(p, '2026-10-21').click({ force: true });
  assert.equal(await value(p), '2026-10-12,2026-10-15', 'an unavailable date cannot start a range');
  await day(p, '2026-10-06').focus();
  await p.keyboard.press('ArrowUp');
  assert.equal(await focused(p), '2026-10-05', 'a key past min lands on min');
  await p.keyboard.press('ArrowLeft');
  assert.equal(await focused(p), '2026-10-05', 'keys stop at min');
  await p.close();
});

test('pointer month turns slide from the side they come from, mirrored in RTL, and reduced motion only fades', async () => {
  const p = await open('<sp-calendar id="c" today="2026-10-16" value="2026-10-16" locale="en-US"></sp-calendar>');
  const turn = () => p.locator('#c').evaluate(el => { const m = el.shadowRoot!.querySelector('.months')!; return { turn: m.getAttribute('data-turn'), name: getComputedStyle(m).animationName }; });
  await p.locator('#c [part=next]').click();
  assert.deepEqual(await turn(), { turn: 'right', name: 'sp-calendar-turn-right' });
  await p.locator('#c [part=previous]').click();
  assert.equal((await turn()).turn, 'left');
  await p.locator('#c').evaluate(el => el.setAttribute('dir', 'rtl'));
  await p.waitForTimeout(300);
  await p.locator('#c [part=next]').click();
  assert.equal((await turn()).turn, 'left', 'in RTL the next month comes from the left');
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.locator('#c [part=next]').click();
  assert.equal((await turn()).name, 'sp-calendar-turn-fade');
  await p.close();
});

test('RTL mirrors the grid and the arrow keys, and two months move focus across grids without turning', async () => {
  const p = await open('<div dir="rtl"><sp-calendar id="c" months="2" today="2026-10-16" value="2026-10-30" locale="en-US"></sp-calendar></div>');
  const a = await day(p, '2026-10-13').boundingBox(), b = await day(p, '2026-10-14').boundingBox();
  assert.ok(a && b && b.x < a.x);
  const oct = await p.locator('#c [role=grid]').first().boundingBox(), nov = await p.locator('#c [role=grid]').nth(1).boundingBox();
  assert.ok(oct && nov && nov.x < oct.x, 'the later month sits at the inline end');
  await day(p, '2026-10-30').focus();
  await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowLeft');
  assert.equal(await focused(p), '2026-11-01');
  assert.match(await heading(p) ?? '', /October.*November/);
  await p.close();
});

test('every Style, scheme, contrast and Primary keeps System selection colors, Style radius and density day size', async () => {
  const p = await open('<sp-calendar id="c" today="2026-10-16" mode="range" value="2026-10-12,2026-10-16" locale="en-US"></sp-calendar>');
  for (const style of ['Atlas', 'Selene', 'Helios', 'Ares'])
    for (const theme of ['Light', 'Dark', 'Light High Contrast', 'Dark High Contrast'])
      for (const primary of ['Blue', 'Purple'])
        for (const density of ['Relaxed', 'Compact']) {
          await setAttrs(p, { style, primary, density, ...themeAttrs(theme) });
          // The picked fill eases over the fast duration, so a theme switch settles before it is read.
          await p.waitForTimeout(200);
          const v = await day(p, '2026-10-12').evaluate(el => { const s = getComputedStyle(el); return { bg: s.backgroundColor, fg: s.color, h: el.getBoundingClientRect().height, radius: s.borderStartStartRadius, inner: s.borderStartEndRadius }; });
          const assign = { style, 'semantic-color': theme, primary, density };
          assert.ok(close(parseColor(v.bg), expectedColor(source, 'semantic-color.color.system.control.default', assign)), `${style} ${theme} ${primary} selected fill`);
          assert.ok(close(parseColor(v.fg), expectedColor(source, 'semantic-color.color.system.control.foreground', assign)), `${style} ${theme} ${primary} selected text`);
          assert.equal(v.h, density === 'Relaxed' ? 44 : 36);
          assert.equal(v.radius, ({ Atlas: '8px', Selene: '12px', Helios: '9999px', Ares: '0px' })[style]);
          assert.equal(v.inner, '0px', 'the range start squares its inner corners');
          const middle = await day(p, '2026-10-14').evaluate(el => getComputedStyle(el).color);
          assert.ok(close(parseColor(middle), expectedColor(source, 'semantic-color.color.system.text', assign)), `${style} ${theme} band text`);
        }
  await p.close();
});

test('hover is instant, a picked day fills with the fast duration, and forced colors use system colors', async () => {
  const p = await open('<sp-calendar id="c" today="2026-10-16" value="2026-10-16" locale="en-US"></sp-calendar>');
  assert.equal(await day(p, '2026-10-20').evaluate(el => getComputedStyle(el).transitionDuration), '0s');
  assert.equal(await day(p, '2026-10-16').evaluate(el => getComputedStyle(el).transitionDuration), '0.15s, 0.15s');
  await p.emulateMedia({ forcedColors: 'active' });
  const v = await day(p, '2026-10-16').evaluate(el => [getComputedStyle(el).backgroundColor, getComputedStyle(el).color]);
  assert.notEqual(v[0], v[1]);
  await p.setViewportSize({ width: 320, height: 640 });
  // Let the resize lay out before measuring. It resolves as soon as it fits, so the long limit only matters on a loaded
  // machine, where the browsers of the other test files compete for the same cores and a two-second window is too short.
  const fits = await p.waitForFunction(() => document.documentElement.scrollWidth <= innerWidth, undefined, { timeout: 10000 }).then(() => true, () => false);
  // When it does not fit, say what overflows: another machine's fonts or scrollbars show up only as this message.
  const why = fits ? '' : JSON.stringify(await p.evaluate(() => {
    const root = document.documentElement;
    const limit = root.clientWidth;
    const wide: string[] = [];
    // Iterative on purpose: a named function here would get tsx's __name helper, which does not exist in the page.
    const scopes: ParentNode[] = [document];
    for (let i = 0; i < scopes.length; i++) {
      for (const el of Array.from(scopes[i].querySelectorAll('*'))) {
        const box = el.getBoundingClientRect();
        if (box.right > limit + 0.5) wide.push(`${el.localName}.${(el as HTMLElement).className} right=${Math.round(box.right)} width=${Math.round(box.width)}`);
        if ((el as HTMLElement).shadowRoot) scopes.push((el as HTMLElement).shadowRoot!);
      }
    }
    return { scrollWidth: root.scrollWidth, clientWidth: limit, innerWidth, scrollbar: innerWidth - limit, font: getComputedStyle(document.querySelector('sp-calendar')!).fontFamily, wide: wide.slice(0, 8) };
  }));
  assert.equal(fits, true, `no horizontal scroll at 320 px ${why}`);
  await p.close();
});
