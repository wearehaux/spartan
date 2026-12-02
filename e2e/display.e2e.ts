// Render and accessibility smoke checks for the display components (badge, avatar, skeleton, spinner, kbd,
// separator) against the built Storybook: they render, expose the right roles and names, and stay out of Tab order.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright-core';
import type { Server } from 'node:http';
import { launch, openCanvas, setMarkup, startServer } from './harness';
import { focusPath } from './keys';

let browser: Browser, server: Server, base: string;
before(async () => { ({ server, base } = await startServer()); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });

const open = async (tag: string, markup: string): Promise<Page> => {
  const page = await openCanvas(browser, base);
  assert.ok(await page.evaluate(t => !!customElements.get(t), tag), `${tag} is registered`);
  await setMarkup(page, markup);
  await page.locator(tag).first().evaluate(el => (el as any).updateComplete);
  return page;
};
const box = (page: Page, sel: string) => page.locator(sel).first().evaluate(el => { const r = el.getBoundingClientRect(); return { width: r.width, height: r.height }; });

test('badge renders its text across variants and tones, is not focusable, and keeps text readable to assistive tech', async () => {
  const page = await open('sp-badge', '<button id="before">Before</button><sp-badge id="b1">New</sp-badge><sp-badge id="b2" variant="solid" tone="success" dot>Active</sp-badge><sp-badge id="b3" variant="outline" tone="danger" size="lg"><svg slot="start" width="12" height="12"><circle cx="6" cy="6" r="5"/></svg>Failed</sp-badge><button id="after">After</button>');
  for (const id of ['b1', 'b2', 'b3']) { const b = await box(page, '#' + id); assert.ok(b.width > 0 && b.height > 0, `${id} has a size`); }
  assert.equal(await page.getByText('New', { exact: true }).isVisible(), true);
  assert.match(await page.locator('#b2').ariaSnapshot(), /Active/);
  assert.equal(await page.locator('#b2').evaluate(el => !!el.shadowRoot!.querySelector('.dot[aria-hidden="true"]')), true, 'the dot is decorative');
  assert.equal(await page.locator('#b3').evaluate(el => el.shadowRoot!.querySelector('.icon')!.classList.contains('has-content')), true, 'a start icon takes a frame');
  assert.equal(await page.locator('#b1').evaluate(el => el.shadowRoot!.querySelector('.icon')!.classList.contains('has-content')), false);
  assert.deepEqual(await page.locator('sp-badge').evaluateAll(els => els.map(el => [el.getAttribute('variant'), el.getAttribute('tone'), el.getAttribute('size')])), [['soft', 'neutral', 'md'], ['solid', 'success', 'md'], ['outline', 'danger', 'lg']]);
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  assert.equal(await focusPath(page), 'button#after"After"', 'a badge is not a tab stop');
  await page.close();
});

test('avatar is an image named by alt or name plus status, shows initials without an image, and is not a tab stop', async () => {
  const page = await open('sp-avatar', '<button id="before">Before</button><sp-avatar id="a1" name="Ada Lovelace" status="online"></sp-avatar><sp-avatar id="a2" alt="Profile photo of Grace" name="Grace Hopper"></sp-avatar><sp-avatar id="a3"></sp-avatar><sp-avatar id="a4" name="Alan Turing" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"></sp-avatar><sp-avatar id="a5" name="Broken" src="/missing-avatar.png"></sp-avatar><button id="after">After</button>');
  assert.equal(await page.getByRole('img', { name: 'Ada Lovelace, Online' }).count(), 1, 'name plus status is the accessible name');
  assert.equal(await page.getByRole('img', { name: 'Profile photo of Grace', exact: true }).count(), 1, 'alt wins over name');
  assert.equal(await page.locator('#a1').evaluate(el => el.shadowRoot!.querySelector('.initials')!.textContent), 'AL');
  assert.equal(await page.locator('#a3').evaluate(el => !!el.shadowRoot!.querySelector('.icon svg')), true, 'a placeholder icon without a name');
  assert.equal(await page.locator('#a3').evaluate(el => el.shadowRoot!.querySelector('.root')!.getAttribute('role')), null, 'an unnamed avatar is not announced');
  await page.waitForFunction(() => (document.querySelector('#a4') as any).imageState === 'loaded' && (document.querySelector('#a5') as any).imageState === 'error');
  assert.equal(await page.locator('#a5').evaluate(el => !el.shadowRoot!.querySelector('img') && el.shadowRoot!.querySelector('.initials')!.textContent), 'B', 'a failed image falls back to initials');
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  assert.equal(await focusPath(page), 'button#after"After"');
  await page.close();
});

test('skeleton is hidden from assistive tech unless it has a label, which makes it a status; it takes no focus', async () => {
  const page = await open('sp-skeleton', '<button id="before">Before</button><sp-skeleton id="s1" width="120" height="16"></sp-skeleton><sp-skeleton id="s2" variant="text" lines="3" label="Loading profile"></sp-skeleton><sp-skeleton id="s3" variant="circle" width="48" height="48"></sp-skeleton><button id="after">After</button>');
  const shape = (id: string) => page.locator(id).evaluate(el => { const r = el.shadowRoot!.querySelector('.shape')!.getBoundingClientRect(); return { width: r.width, height: r.height }; });
  assert.deepEqual(await shape('#s1'), { width: 120, height: 16 }, 'a bare number is read as pixels');
  assert.equal(await page.locator('#s1').evaluate(el => el.shadowRoot!.querySelector('.base')!.getAttribute('aria-hidden')), 'true');
  assert.equal(await page.locator('#s2').evaluate(el => el.shadowRoot!.querySelectorAll('.shape').length), 3, 'three text lines');
  assert.equal(await page.locator('#s2').evaluate(el => el.shadowRoot!.querySelector('.base')!.getAttribute('role')), 'status');
  assert.equal(await page.getByRole('status').count(), 1, 'only the labelled skeleton is exposed');
  assert.deepEqual(await shape('#s3'), { width: 48, height: 48 }, 'a circle is square');
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  assert.equal(await focusPath(page), 'button#after"After"');
  await page.close();
});

test('spinner is a status named "Loading" by default, takes a custom label, and is hidden when the label is empty', async () => {
  const page = await open('sp-spinner', '<button id="before">Before</button><sp-spinner id="p1"></sp-spinner><sp-spinner id="p2" variant="dots" size="lg" label="Saving changes"></sp-spinner><sp-spinner id="p3" label=""></sp-spinner><button id="after">After</button>');
  assert.equal(await page.getByRole('status').count(), 2, 'the decorative spinner is not a status');
  assert.equal(await page.locator('#p1').evaluate(el => el.shadowRoot!.querySelector('.base')!.getAttribute('role')), 'status');
  assert.match(await page.locator('#p1').ariaSnapshot(), /status/); assert.match(await page.locator('#p1').ariaSnapshot(), /Loading/);
  assert.match(await page.locator('#p2').ariaSnapshot(), /Saving changes/);
  assert.equal(await page.locator('#p3').evaluate(el => el.shadowRoot!.querySelector('.base')!.getAttribute('aria-hidden')), 'true');
  assert.equal(await page.locator('#p2').evaluate(el => el.shadowRoot!.querySelectorAll('.dot').length), 3);
  for (const id of ['p1', 'p2', 'p3']) { const b = await box(page, '#' + id); assert.ok(b.width > 0 && b.height > 0, `${id} has a size`); }
  assert.equal(await page.locator('#p1').evaluate(el => getComputedStyle(el.shadowRoot!.querySelector('.indicator')!).animationName), 'rotate', 'the ring rotates');
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  assert.equal(await focusPath(page), 'button#after"After"');
  await page.close();
});

test('spinner swaps its rotation for a gentler animation under prefers-reduced-motion', async () => {
  const page = await open('sp-spinner', '<sp-spinner id="p1"></sp-spinner>');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const play = await page.locator('#p1').evaluate(el => { const s = getComputedStyle(el.shadowRoot!.querySelector('.indicator')!); return { name: s.animationName, duration: s.animationDuration }; });
  assert.equal(play.name, 'pulse', 'the rotation is replaced by a pulse under reduced motion');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  assert.equal(await page.locator('#p1').evaluate(el => getComputedStyle(el.shadowRoot!.querySelector('.indicator')!).animationName), 'rotate');
  await page.close();
});

test('kbd speaks named keys in full, hides the glyphs, adapts to the platform, and passes plain text through', async () => {
  const page = await open('sp-kbd', '<sp-kbd id="k1" keys="mod+k" platform="apple"></sp-kbd><sp-kbd id="k2" keys="mod+k" platform="other"></sp-kbd><sp-kbd id="k3" keys="shift+enter" platform="other"></sp-kbd><sp-kbd id="k4">Esc</sp-kbd><sp-kbd id="k5" keys="ctrl++" platform="other"></sp-kbd>');
  const spoken = (id: string) => page.locator(id).evaluate(el => [...el.shadowRoot!.querySelectorAll('.sr')].map(n => n.textContent).join('').replace(/\s+/g, ' ').trim());
  const shown = (id: string) => page.locator(id).evaluate(el => [...el.shadowRoot!.querySelectorAll('[aria-hidden="true"]')].map(n => n.textContent).join(''));
  assert.equal(await spoken('#k1'), 'Command plus K'); assert.equal(await shown('#k1'), '⌘K');
  assert.equal(await spoken('#k2'), 'Control plus K'); assert.equal(await shown('#k2'), 'CtrlK');
  assert.equal(await spoken('#k3'), 'Shift plus Enter');
  assert.equal(await spoken('#k5'), 'Control plus Plus', 'a literal plus key is spoken as Plus');
  assert.equal(await page.locator('#k1 >> css=kbd.key').count(), 2, 'one kbd per key, found through the shadow root');
  assert.equal(await page.locator('#k4').evaluate(el => el.shadowRoot!.querySelectorAll('kbd').length), 1);
  assert.match(await page.locator('#k1').ariaSnapshot(), /Command/);
  assert.equal(await page.getByText('Esc', { exact: true }).isVisible(), true);
  await page.close();
});

test('kbd follows the platform: auto picks Command symbols on Apple platforms only', async () => {
  const page = await openCanvas(browser, base);
  const apple = await page.evaluate(() => /mac|iphone|ipad|ipod/i.test((navigator as any).userAgentData?.platform || navigator.platform || ''));
  await setMarkup(page, '<sp-kbd id="k" keys="mod+k"></sp-kbd>');
  await page.locator('#k').evaluate(el => (el as any).updateComplete);
  assert.equal(await page.locator('#k').evaluate(el => el.shadowRoot!.querySelector('.key .sr')!.textContent), apple ? 'Command' : 'Control');
  await page.close();
});

test('separator is a horizontal or vertical separator with the right orientation, decorative ones are hidden, and a label is not a tab stop', async () => {
  const page = await open('sp-separator', '<button id="before">Before</button><sp-separator id="h"></sp-separator><sp-separator id="v" orientation="vertical" style="height:24px"></sp-separator><sp-separator id="d" decorative></sp-separator><sp-separator id="l">Or continue with</sp-separator><button id="after">After</button>');
  await page.waitForFunction(() => !!customElements.get('ui-separator'));
  await page.waitForTimeout(100);
  assert.equal(await page.getByRole('separator').count(), 2, 'the horizontal and vertical separators; decorative and the labelled line are not exposed');
  assert.equal(await page.locator('#v').getByRole('separator').getAttribute('aria-orientation'), 'vertical');
  assert.equal(await page.locator('#l').getByText('Or continue with').isVisible(), true);
  const hb = await box(page, '#h'); assert.ok(hb.width > 0);
  const vb = await page.locator('#v').evaluate(el => { const r = el.shadowRoot!.querySelector('ui-separator')!.getBoundingClientRect(); return [r.width, r.height]; });
  assert.ok(vb[1] > vb[0], `vertical line is taller than wide: ${vb}`);
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  assert.equal(await focusPath(page), 'button#after"After"');
  await page.close();
});
