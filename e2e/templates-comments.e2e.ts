// Real-input checks for sp-comments against the built Storybook: typing @ with the real keyboard opens the
// mention list, arrow keys move the active option the textarea points at, Enter inserts and typing continues
// after the name, Cmd/Ctrl+Enter sends, reactions toggle with Space, reply mode starts and Escape ends it, and a
// resolved thread expands with Enter.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright-core';
import type { Server } from 'node:http';
import { launch, openCanvas, setMarkup, startServer } from './harness';
import { focusLeaf } from './keys';
import { prep } from './overlay';

let browser: Browser, server: Server, base: string;
before(async () => { ({ server, base } = await startServer()); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });

const json = (value: unknown) => JSON.stringify(value).replace(/'/g, '&#39;');
const PEOPLE = [{ id: 'u1', name: 'Maya Chen' }, { id: 'u2', name: 'Jonas Weber' }, { id: 'u3', name: 'Priya Natarajan' }];
const ITEMS = [
  { id: 'c1', author: { name: 'Maya Chen' }, time: '-3h', body: 'Ship the annual toggle?', reactions: [{ emoji: '👍', count: 2 }], replies: [{ id: 'c1r1', author: { name: 'Leo Martins' }, time: '-2h', body: 'Yes, finance agreed.' }] },
  { id: 'c2', author: { name: 'Priya Natarajan' }, time: '-40m', body: 'Cards updated.' },
];

const open = async (attrs = ''): Promise<Page> => {
  const page = await openCanvas(browser, base, 'templates-comments--empty');
  await prep(page);
  await page.waitForFunction(() => customElements.get('sp-comments'));
  await setMarkup(page, `<div style="inline-size:520px;padding-block-end:320px"><sp-comments id="c" ${attrs} items='${json(ITEMS)}' people='${json(PEOPLE)}' current-user='${json({ name: 'Alex Rivera' })}'></sp-comments></div>`);
  await page.waitForFunction(() => !!(document.getElementById('c') as any)?.shadowRoot?.querySelector('.thread'));
  await page.evaluate(() => {
    (window as any).events = [];
    const host = document.getElementById('c')!;
    for (const type of ['sp-comments-submit', 'sp-comments-react', 'sp-comments-reply', 'sp-comments-toggle'])
      host.addEventListener(type, e => (window as any).events.push(type + ':' + JSON.stringify((e as CustomEvent).detail, (k, v) => (k === 'comment' ? undefined : v))));
    // The app's part: store the comment and add it back.
    host.addEventListener('sp-comments-submit', e => { const d = (e as CustomEvent).detail; (host as any).add({ id: 'new', author: { name: 'Alex Rivera' }, time: Date.now(), body: d.body }, d.parentId); });
  });
  return page;
};
const events = (page: Page) => page.evaluate(() => (window as any).events as string[]);
const field = (page: Page) => page.locator('#c').evaluate(el => (el.shadowRoot!.querySelector('sp-textarea')!.shadowRoot!.querySelector('textarea') as HTMLTextAreaElement).value);
const options = (page: Page) => page.locator('#c').evaluate(el => [...el.shadowRoot!.querySelectorAll('[role="option"]')].map(o => `${o.getAttribute('aria-selected') === 'true' ? '*' : ''}${o.querySelector('.option-name')!.textContent}`));
const activeDescendant = (page: Page) => page.locator('#c').evaluate(el => ((el.shadowRoot!.querySelector('sp-textarea')!.shadowRoot!.querySelector('textarea') as any).ariaActiveDescendantElement as Element | null)?.querySelector('.option-name')?.textContent ?? null);
const focusComposer = (page: Page) => page.locator('#c').evaluate(el => (el.shadowRoot!.querySelector('sp-textarea')!.shadowRoot!.querySelector('textarea') as HTMLTextAreaElement).focus());

test('@ opens the mention list, arrows move the active option, Enter inserts, and typing continues after the name', async () => {
  const page = await open();
  await focusComposer(page);
  await page.keyboard.type('Thanks @');
  await page.waitForFunction(() => document.getElementById('c')!.shadowRoot!.querySelectorAll('[role="option"]').length === 3);
  assert.deepEqual(await options(page), ['*Maya Chen', 'Jonas Weber', 'Priya Natarajan']);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  assert.deepEqual(await options(page), ['Maya Chen', 'Jonas Weber', '*Priya Natarajan']);
  assert.equal(await activeDescendant(page), 'Priya Natarajan');
  await page.keyboard.press('ArrowDown');
  assert.equal(await activeDescendant(page), 'Maya Chen', 'the list wraps');
  await page.keyboard.type('jo');
  assert.deepEqual(await options(page), ['*Jonas Weber']);
  await page.keyboard.press('Enter');
  assert.equal(await field(page), 'Thanks @Jonas Weber ');
  assert.deepEqual(await options(page), []);
  assert.equal(await activeDescendant(page), null);
  await page.keyboard.type('please review');
  assert.equal(await field(page), 'Thanks @Jonas Weber please review');
  const mod = process.platform === 'darwin' ? 'Meta' : 'Control';
  await page.keyboard.press(`${mod}+Enter`);
  await page.waitForFunction(() => (window as any).events.length === 1);
  assert.deepEqual(await events(page), ['sp-comments-submit:{"body":"Thanks @Jonas Weber please review","mentions":["u2"],"parentId":null}']);
  await page.waitForFunction(() => !!document.getElementById('c')!.shadowRoot!.querySelector('[data-id="new"]'));
  assert.equal(await field(page), '');
  // The new comment is the last top-level comment and opens in.
  const last = await page.locator('#c').evaluate(el => { const c = [...el.shadowRoot!.querySelectorAll('.list > .comment')].at(-1) as HTMLElement; return { id: c.dataset.id, anim: getComputedStyle(c).animationName }; });
  assert.deepEqual(last, { id: 'new', anim: 'open' });
  await page.close();
});

test('Escape closes the mention list and keeps the draft; a pointer click on an option inserts it', async () => {
  const page = await open();
  await focusComposer(page);
  await page.keyboard.type('cc @m');
  await page.waitForFunction(() => document.getElementById('c')!.shadowRoot!.querySelectorAll('[role="option"]').length === 1);
  await page.keyboard.press('Escape');
  assert.deepEqual(await options(page), []);
  assert.equal(await field(page), 'cc @m');
  await page.keyboard.type('a');
  await page.waitForFunction(() => document.getElementById('c')!.shadowRoot!.querySelectorAll('[role="option"]').length === 1);
  const option = await page.locator('#c').evaluateHandle(el => el.shadowRoot!.querySelector('[role="option"]'));
  await option.asElement()!.click();
  assert.equal(await field(page), 'cc @Maya Chen ');
  assert.equal((await focusLeaf(page)).tag, 'textarea', 'focus stays in the field');
  await page.close();
});

test('Space toggles a reaction, which pops and reports the change', async () => {
  const page = await open();
  const thumbs = await page.locator('#c').evaluateHandle(el => el.shadowRoot!.querySelector('[data-id="c1"] .reaction'));
  await thumbs.asElement()!.focus();
  await page.keyboard.press('Space');
  await page.waitForFunction(() => document.getElementById('c')!.shadowRoot!.querySelector('[data-id="c1"] .reaction')!.getAttribute('aria-pressed') === 'true');
  const state = await page.locator('#c').evaluate(el => { const b = el.shadowRoot!.querySelector('[data-id="c1"] .reaction')!; return { label: b.getAttribute('aria-label'), pop: getComputedStyle(b.querySelector('.emoji')!).animationName }; });
  assert.deepEqual(state, { label: 'Thumbs up, 3 reactions', pop: 'pop' });
  assert.deepEqual(await events(page), ['sp-comments-react:{"id":"c1","emoji":"👍","reacted":true}']);
  const box = await thumbs.asElement()!.boundingBox();
  // The hit area reaches the minimum target height: a click just outside the visible pill still lands on it.
  const hit = await page.evaluate(([x, y]) => { let el: Element | null = document.elementFromPoint(x, y); while (el?.shadowRoot) { const inner = el.shadowRoot.elementFromPoint(x, y); if (!inner || inner === el) break; el = inner; } return el?.className; }, [box!.x + box!.width / 2, box!.y - 4]);
  assert.equal(hit, 'reaction');
  await page.close();
});

test('Reply starts reply mode on the composer, Escape ends it, and a reply nests under its thread', async () => {
  const page = await open();
  const reply = await page.locator('#c').evaluateHandle(el => el.shadowRoot!.querySelector('[data-id="c1r1"] .reply'));
  await reply.asElement()!.focus();
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => !!document.getElementById('c')!.shadowRoot!.querySelector('.replying'));
  const leaf = await focusLeaf(page);
  assert.equal(leaf.tag, 'textarea');
  assert.equal(leaf.name, 'Reply to Leo Martins');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('c')!.shadowRoot!.querySelector('.replying'));
  await reply.asElement()!.click();
  await page.keyboard.type('Agreed');
  await page.keyboard.press('Control+Enter');
  await page.waitForFunction(() => !!document.getElementById('c')!.shadowRoot!.querySelector('[data-id="c1"] .replies [data-id="new"]'));
  assert.match((await events(page)).at(-1)!, /"parentId":"c1"/);
  await page.close();
});

test('a resolved thread hides behind Show 3 comments, which Enter expands', async () => {
  const page = await open('resolved');
  const expander = await page.locator('#c').evaluateHandle(el => el.shadowRoot!.querySelector('.expander'));
  assert.equal(await expander.evaluate(b => (b as HTMLElement).textContent!.trim()), 'Show 3 comments');
  assert.equal(await page.locator('#c').evaluate(el => el.shadowRoot!.querySelector('sp-textarea')), null);
  await (expander.asElement()!).focus();
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => (document.getElementById('c') as any).expanded === true);
  const state = await page.locator('#c').evaluate(el => ({ expanded: el.shadowRoot!.querySelector('.expander')!.getAttribute('aria-expanded'), inert: el.shadowRoot!.querySelector('#region')!.hasAttribute('inert'), rows: getComputedStyle(el.shadowRoot!.querySelector('#region')!).transitionProperty }));
  assert.equal(state.expanded, 'true');
  assert.equal(state.inert, false);
  assert.match(state.rows, /grid-template-rows/);
  await page.close();
});
