// Real-keyboard checks for sp-tabs against the built Storybook. Story tests use synthetic events and cannot Tab
// into a shadow root, so Tab, arrows, Home, End, Enter and Space are pressed through Playwright here.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright-core';
import type { Server } from 'node:http';
import { launch, openCanvas, setMarkup, startServer } from './harness';
import { focusLeaf, focusPath } from './keys';

let browser: Browser, server: Server, base: string;
before(async () => { ({ server, base } = await startServer()); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });

const TABS = `<sp-tab value="account" label="Account">Account panel</sp-tab>
  <sp-tab value="password" label="Password">Password panel</sp-tab>
  <sp-tab value="billing" label="Billing" disabled>Billing panel</sp-tab>
  <sp-tab value="notifications" label="Notifications">Notifications panel</sp-tab>`;
const open = async (markup: string, wait = true): Promise<Page> => {
  const page = await openCanvas(browser, base);
  assert.ok(await page.evaluate(() => !!customElements.get('sp-tabs')), 'sp-tabs is registered');
  await setMarkup(page, markup);
  await page.locator('#t').evaluate(el => (el as any).updateComplete);
  if (wait) await page.getByRole('tab').first().waitFor();
  return page;
};
const page1 = (attrs = '') => open(`<button id="before">Before</button><sp-tabs id="t" label="Account" ${attrs}>${TABS}</sp-tabs><button id="after">After</button>`);
const selected = (page: Page) => page.getByRole('tab', { selected: true }).innerText();
// The tab that labels the one visible panel. Reads the panel's wiring so it works whatever the panel holds.
const panelText = (page: Page) => page.locator('#t').evaluate(el => { const panel = el.shadowRoot!.querySelector('[role=tabpanel]:not([hidden])'); return panel ? el.shadowRoot!.getElementById(panel.getAttribute('aria-labelledby')!)!.textContent!.trim() : ''; });
const events = async (page: Page) => { await page.locator('#t').evaluate(el => { (el as any).log = []; el.addEventListener('sp-change', e => (el as any).log.push((e as CustomEvent).detail.value)); }); };
const log = (page: Page) => page.locator('#t').evaluate(el => (el as any).log as string[]);

test('Tab enters the list on the selected tab, then the panel, then the next control; Shift+Tab walks back', async () => {
  const page = await page1();
  await page.locator('#before').focus();
  await page.keyboard.press('Tab');
  assert.match(await focusPath(page), /^sp-tabs#t > button\[tab\]"Account"$/);
  await page.keyboard.press('Tab');
  assert.match(await focusPath(page), /^sp-tabs#t > ui-tabs-panel\[tabpanel\]$/, 'one Tab stop for the list, then the panel');
  await page.keyboard.press('Tab');
  assert.equal(await focusPath(page), 'button#after"After"');
  await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Shift+Tab');
  assert.match(await focusPath(page), /\[tab\]"Account"$/, 'Shift+Tab returns to the tab that holds the tab stop');
  await page.keyboard.press('Shift+Tab');
  assert.equal(await focusPath(page), 'button#before"Before"');
  await page.close();
});

test('roving tab stop: the selected tab is the only tab stop in the list, even after moving focus away', async () => {
  const page = await page1();
  await page.locator('#before').focus(); await page.keyboard.press('Tab'); await page.keyboard.press('ArrowRight');
  assert.equal(await selected(page), 'Password');
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  assert.match(await focusPath(page), /\[tab\]"Password"$/, 'Tab lands on the selected tab, not the first');
  const stops = await page.getByRole('tab').evaluateAll(els => els.map(el => (el as HTMLElement).tabIndex));
  assert.deepEqual(stops, [-1, 0, -1, -1]);
  await page.close();
});

test('automatic activation: arrows move focus and select; Home and End jump; disabled tabs get focus but are not selected; arrows wrap', async () => {
  const page = await page1();
  await events(page);
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowRight');
  assert.equal(await selected(page), 'Password'); assert.equal(await panelText(page), 'Password');
  await page.keyboard.press('ArrowRight');
  assert.match(await focusPath(page), /\[tab\]"Billing"$/, 'the disabled tab is focusable so it can be discovered');
  assert.equal(await selected(page), 'Password', 'but it is not selected');
  assert.match(await page.locator('#t').ariaSnapshot(), /tab "Billing" \[disabled\]/);
  await page.keyboard.press('Enter'); await page.keyboard.press('Space');
  assert.equal(await selected(page), 'Password', 'Enter and Space do nothing on a disabled tab');
  await page.keyboard.press('ArrowRight');
  assert.equal(await selected(page), 'Notifications'); assert.equal(await panelText(page), 'Notifications');
  await page.keyboard.press('ArrowRight');
  assert.equal(await selected(page), 'Account', 'ArrowRight wraps from the last tab to the first');
  await page.keyboard.press('ArrowLeft');
  assert.equal(await selected(page), 'Notifications', 'ArrowLeft wraps from the first tab to the last');
  await page.keyboard.press('Home'); assert.equal(await selected(page), 'Account');
  await page.keyboard.press('End'); assert.equal(await selected(page), 'Notifications');
  assert.deepEqual(await log(page), ['password', 'notifications', 'account', 'notifications', 'account', 'notifications']);
  assert.equal(await page.locator('#t').evaluate(el => (el as any).value), 'notifications');
  await page.close();
});

test('loop="false" stops arrows at the first and last tab', async () => {
  const page = await page1('loop="false"');
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowLeft'); assert.equal(await selected(page), 'Account');
  await page.keyboard.press('End'); assert.equal(await selected(page), 'Notifications');
  await page.keyboard.press('ArrowRight'); assert.equal(await selected(page), 'Notifications');
  await page.close();
});

test('manual activation: arrows move focus only; Enter and Space select the focused tab', async () => {
  const page = await page1('activation="manual"');
  await events(page);
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowRight');
  assert.match(await focusPath(page), /\[tab\]"Password"$/);
  assert.equal(await selected(page), 'Account'); assert.equal(await panelText(page), 'Account');
  assert.deepEqual(await log(page), []);
  await page.keyboard.press('Enter');
  assert.equal(await selected(page), 'Password'); assert.equal(await panelText(page), 'Password');
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
  assert.match(await focusPath(page), /\[tab\]"Notifications"$/); assert.equal(await selected(page), 'Password');
  await page.keyboard.press('Space');
  assert.equal(await selected(page), 'Notifications'); assert.equal(await panelText(page), 'Notifications');
  assert.deepEqual(await log(page), ['password', 'notifications']);
  await page.close();
});

test('vertical orientation uses ArrowUp and ArrowDown and ignores Left and Right', async () => {
  const page = await page1('orientation="vertical"');
  assert.equal(await page.getByRole('tablist').getAttribute('aria-orientation'), 'vertical');
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowRight'); assert.equal(await selected(page), 'Account', 'ArrowRight does nothing when vertical');
  await page.keyboard.press('ArrowDown'); assert.equal(await selected(page), 'Password');
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown');
  assert.equal(await selected(page), 'Notifications', 'ArrowDown passes the disabled tab\'s selection');
  await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowUp'); assert.equal(await selected(page), 'Password');
  await page.keyboard.press('End'); assert.equal(await selected(page), 'Notifications');
  await page.keyboard.press('Home'); assert.equal(await selected(page), 'Account');
  await page.close();
});

test('the tab list is named, tabs and panels are wired, and only the selected panel shows', async () => {
  const page = await page1();
  const snap = await page.locator('#t').ariaSnapshot();
  assert.match(snap, /tablist "Account"/); assert.match(snap, /tab "Account" \[selected\]/); assert.match(snap, /tab "Billing" \[disabled\]/);
  assert.match(snap, /tabpanel "Account"/);
  assert.equal(await page.getByRole('tabpanel').count(), 1, 'hidden panels are not exposed');
  const wiring = await page.locator('#t').evaluate(el => {
    const root = el.shadowRoot!, tab = root.querySelector('[role=tab][aria-selected=true]')!, panel = root.querySelector('[role=tabpanel]:not([hidden])')!;
    return { controls: tab.getAttribute('aria-controls') === panel.id, labelled: panel.getAttribute('aria-labelledby') === tab.id };
  });
  assert.deepEqual(wiring, { controls: true, labelled: true });
  await page.close();
});

test('real pointer click selects a tab, fires one cancelable sp-change, and a disabled tab ignores the pointer', async () => {
  const page = await page1();
  await events(page);
  await page.getByRole('tab', { name: 'Password' }).click();
  assert.equal(await selected(page), 'Password'); assert.deepEqual(await log(page), ['password']);
  await page.getByRole('tab', { name: 'Billing' }).click({ force: true });
  assert.equal(await selected(page), 'Password'); assert.deepEqual(await log(page), ['password']);
  await page.close();
});

test('canceling sp-change keeps the current tab, from the keyboard and the pointer, and the app can then set value', async () => {
  const page = await page1();
  await page.locator('#t').evaluate(el => { el.addEventListener('sp-change', e => { if ((e as CustomEvent).detail.value === 'notifications') e.preventDefault(); }); });
  await page.locator('#before').focus(); await page.keyboard.press('Tab'); await page.keyboard.press('End');
  assert.equal(await selected(page), 'Account', 'a canceled keyboard change does not select');
  assert.equal(await page.locator('#t').evaluate(el => (el as any).value), 'account');
  await page.getByRole('tab', { name: 'Notifications' }).click();
  assert.equal(await selected(page), 'Account', 'a canceled pointer change does not select');
  assert.equal(await panelText(page), 'Account');
  await page.locator('#t').evaluate(async el => { (el as any).value = 'notifications'; await (el as any).updateComplete; });
  assert.equal(await selected(page), 'Notifications', 'the app can complete the change by setting value');
  await page.close();
});

test('setting value from script selects without firing sp-change; a disabled value falls back to the first enabled tab', async () => {
  const page = await page1();
  await events(page);
  await page.locator('#t').evaluate(async el => { (el as any).value = 'password'; await (el as any).updateComplete; });
  assert.equal(await selected(page), 'Password'); assert.deepEqual(await log(page), []);
  await page.locator('#t').evaluate(async el => { (el as any).value = 'billing'; await (el as any).updateComplete; });
  assert.equal(await selected(page), 'Account', 'a disabled tab cannot be selected programmatically');
  await page.close();
});

test('a panel with a focusable control is reachable with Tab after the tab list', async () => {
  const page = await open(`<sp-tabs id="t" label="Form"></sp-tabs><button id="after">After</button>`, false);
  await page.locator('#t').evaluate(async el => {
    (el as any).items = [{ value: 'a', label: 'First' }, { value: 'b', label: 'Second', content: 'Second panel' }];
    el.innerHTML = '<div slot="panel-a"><input id="field" aria-label="Name"></div>';
    await (el as any).updateComplete;
  });
  await page.getByRole('tab', { name: 'First' }).focus();
  await page.keyboard.press('Tab');
  let leaf = await focusLeaf(page);
  // ui-sdk makes a panel a tab stop unless its own children hold a focusable element, and slotted content is not its
  // child, so the panel may take one extra stop before the field. Either order is acceptable, the field must be reached.
  if (leaf.role === 'tabpanel') { await page.keyboard.press('Tab'); leaf = await focusLeaf(page); }
  assert.equal(leaf.id, 'field', 'the field inside the panel is reachable from the tab list');
  await page.keyboard.press('Tab');
  assert.equal(await focusPath(page), 'button#after"After"');
  await page.close();
});

test('<sp-tab> children show their content in the selected panel', async () => {
  const page = await open(`<sp-tabs id="t" label="Account"><sp-tab value="a" label="A"><span id="in">Panel A</span></sp-tab><sp-tab value="b" label="B"><span>Panel B</span></sp-tab></sp-tabs>`);
  assert.equal(await page.locator('#in').isVisible(), true);
  await page.getByRole('tab', { name: 'B' }).click();
  assert.equal(await page.getByText('Panel B').isVisible(), true);
  assert.equal(await page.getByText('Panel A').isVisible(), false);
  await page.close();
});

test('items property renders the same tabs and keyboard model, with plain panel content visible', async () => {
  const page = await open(`<sp-tabs id="t" label="Items" variant="pill" size="sm"></sp-tabs><button id="after">After</button>`, false);
  await page.locator('#t').evaluate(async el => { (el as any).items = [{ value: 'x', label: 'One', content: 'Panel one' }, { value: 'y', label: 'Two', content: 'Panel two' }]; await (el as any).updateComplete; });
  await page.getByRole('tab', { name: 'One' }).waitFor();
  await page.getByRole('tab', { name: 'One' }).focus(); await page.keyboard.press('ArrowRight');
  assert.equal(await panelText(page), 'Two');
  assert.equal(await page.getByText('Panel two', { exact: true }).isVisible(), true, 'items content renders in the panel');
  assert.equal(await page.getByText('Panel one', { exact: true }).isVisible(), false);
  await page.close();
});

test('motion: a pointer slides the indicator and fades the panel in, the keyboard moves both at once', async () => {
  const page = await page1();
  const motion = () => page.locator('#t').evaluate(el => {
    const root = el.shadowRoot!, ind = getComputedStyle(root.querySelector('ui-tabs-indicator')!);
    return { input: (root.querySelector('ui-tabs') as HTMLElement).dataset.input ?? '', property: ind.transitionProperty, duration: ind.transitionDuration.split(', ')[0], translate: ind.translate };
  });
  // The first placement does not animate.
  assert.equal((await motion()).input, '');
  const before = (await motion()).translate;
  await page.getByRole('tab', { name: 'Password' }).click();
  const pointer = await motion();
  assert.equal(pointer.input, 'pointer');
  assert.match(pointer.property, /translate/);
  assert.equal(pointer.duration, '0.2s', 'slides over the base duration');
  await page.waitForFunction(b => getComputedStyle(document.querySelector('#t')!.shadowRoot!.querySelector('ui-tabs-indicator')!).translate !== b, before);
  // The panel that a pointer shows fades in.
  assert.match(await page.locator('#t').evaluate(el => getComputedStyle(el.shadowRoot!.querySelector('ui-tabs-panel:not([hidden])')!).transitionProperty), /opacity/);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  const keys = await motion();
  assert.equal(keys.input, 'keyboard');
  assert.equal(keys.duration, '0s', 'the keyboard never waits on the indicator');
  assert.equal(await selected(page), 'Notifications');
  // Under reduced motion the indicator never slides.
  await page.getByRole('tab', { name: 'Account' }).click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  assert.equal((await motion()).duration, '0s');
  await page.close();
});
