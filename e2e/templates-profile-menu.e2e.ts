// Real keyboard and pointer checks for sp-profile-menu against the built Storybook. The menu behavior belongs to
// sp-dropdown-menu; these cases prove the template wires it: Tab and Enter on the trigger, arrow keys through the
// rows, the Theme submenu by keyboard, workspace switching by pointer, Escape back to the trigger, the JSON
// attribute path and the avatar-only target size.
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

const WORKSPACES = JSON.stringify([{ id: 'northwind', name: 'Northwind Studio', description: 'Team plan' }, { id: 'harbor', name: 'Harbor Labs', description: 'Business plan' }]);
const MENU = (attrs = '') => `<button id="before">Before</button><sp-profile-menu id="m" name="Avery Chen" email="avery@example.com" workspaces='${WORKSPACES}' ${attrs}></sp-profile-menu>`;

const open = async (markup: string): Promise<Page> => {
  const page = await openCanvas(browser, base, 'templates-profile-menu--default');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await prep(page);
  await setMarkup(page, markup);
  await page.waitForFunction(() => !!document.getElementById('m')?.shadowRoot?.querySelector('sp-dropdown-menu')?.shadowRoot?.querySelector('ui-menu-content'));
  await page.evaluate(() => {
    (window as any).events = [];
    for (const type of ['sp-profile-menu-workspace-change', 'sp-profile-menu-theme-change', 'sp-profile-menu-select'])
      document.addEventListener(type, e => (window as any).events.push(`${type.replace('sp-profile-menu-', '')}:${JSON.stringify((e as CustomEvent).detail)}`));
  });
  return page;
};
const events = (page: Page) => page.evaluate(() => (window as any).events as string[]);
const isOpen = (page: Page) => page.evaluate(() => document.getElementById('m')!.shadowRoot!.querySelector('sp-dropdown-menu')!.shadowRoot!.querySelector('ui-menu-content')!.matches(':popover-open'));
const subOpen = (page: Page) => page.evaluate(() => document.getElementById('m')!.shadowRoot!.querySelector('sp-dropdown-menu')!.shadowRoot!.querySelector('ui-menu-sub-content')!.matches(':popover-open'));

test('Tab and Enter open the menu on the first row; arrows move; Escape returns to the trigger', async () => {
  const page = await open(MENU());
  await page.locator('#before').focus();
  await page.keyboard.press('Tab');
  const trigger = await focusLeaf(page);
  assert.equal(trigger.tag, 'button');
  assert.match(trigger.name, /Avery Chen/);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.getElementById('m')!.shadowRoot!.querySelector('sp-dropdown-menu')!.open);
  assert.equal(await isOpen(page), true);
  assert.equal((await focusLeaf(page)).name, 'Northwind Studio');
  await page.keyboard.press('ArrowDown');
  assert.equal((await focusLeaf(page)).name, 'Harbor Labs');
  await page.keyboard.press('ArrowDown');
  assert.equal((await focusLeaf(page)).name, 'Profile');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('m')!.shadowRoot!.querySelector('sp-dropdown-menu')!.open);
  assert.equal((await focusLeaf(page)).tag, 'button');
  assert.equal(await page.locator('#m button.trigger').getAttribute('aria-expanded'), 'false');
  await page.close();
});

test('the Theme submenu by keyboard: ArrowRight opens it, Enter picks Dark and keeps it open', async () => {
  const page = await open(MENU());
  await page.locator('#m button.trigger').focus();
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.getElementById('m')!.shadowRoot!.querySelector('sp-dropdown-menu')!.open);
  for (let i = 0; i < 8 && (await focusLeaf(page)).name !== 'Theme'; i++) await page.keyboard.press('ArrowDown');
  assert.equal((await focusLeaf(page)).name, 'Theme');
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => document.getElementById('m')!.shadowRoot!.querySelector('sp-dropdown-menu')!.shadowRoot!.querySelector('ui-menu-sub-content')!.matches(':popover-open'));
  assert.equal((await focusLeaf(page)).name, 'System');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  assert.equal((await focusLeaf(page)).name, 'Dark');
  await page.keyboard.press('Enter');
  assert.deepEqual(await events(page), ['theme-change:{"theme":"dark"}']);
  assert.equal(await subOpen(page), true);
  assert.equal(await page.locator('#m').getAttribute('theme'), 'dark');
  await page.close();
});

test('a pointer switch of workspace fires once, updates the trigger and closes the menu; Sign out reports its value', async () => {
  const page = await open(MENU());
  await page.locator('#m button.trigger').click();
  await page.waitForFunction(() => document.getElementById('m')!.shadowRoot!.querySelector('sp-dropdown-menu')!.open);
  await page.locator('#m sp-dropdown-menu ui-menu-radio-item[value="harbor"]').click();
  await page.waitForFunction(() => !document.getElementById('m')!.shadowRoot!.querySelector('sp-dropdown-menu')!.open);
  assert.equal(await page.locator('#m .workspace').textContent(), 'Harbor Labs');
  await page.locator('#m button.trigger').click();
  await page.waitForFunction(() => document.getElementById('m')!.shadowRoot!.querySelector('sp-dropdown-menu')!.open);
  const kbd = await page.locator('#m sp-dropdown-menu ui-menu-item sp-kbd').count();
  assert.equal(kbd, 1, 'the shortcuts row shows its key with sp-kbd');
  await page.locator('#m sp-dropdown-menu ui-menu-item[value="sign-out"]').click();
  assert.deepEqual(await events(page), ['workspace-change:{"workspace":"harbor"}', 'select:{"value":"sign-out"}']);
  await page.close();
});

test('the avatar-only trigger has an accessible name and at least a 44 px target', async () => {
  const page = await open(MENU('trigger="avatar"'));
  const t = page.locator('#m button.trigger');
  assert.equal(await t.getAttribute('aria-label'), 'Account menu, Avery Chen');
  const box = (await t.boundingBox())!;
  assert.ok(box.width >= 44 && box.height >= 44, `${box.width} x ${box.height}`);
  await page.close();
});
