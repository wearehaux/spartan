// Real-keyboard checks for sp-toggle against the built Storybook: Tab focus, Space and Enter, the form value while
// pressed, cancelation, and disabled behavior, through Playwright's real keyboard and pointer.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright-core';
import type { Server } from 'node:http';
import { launch, openCanvas, setMarkup, startServer } from './harness';
import { focusPath } from './keys';

let browser: Browser, server: Server, base: string;
before(async () => { ({ server, base } = await startServer()); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });

const open = async (markup: string): Promise<Page> => {
  const page = await openCanvas(browser, base);
  assert.ok(await page.evaluate(() => !!customElements.get('sp-toggle')), 'sp-toggle is registered');
  await setMarkup(page, markup);
  await page.getByRole('button').first().waitFor();
  return page;
};
const watch = (page: Page, sel = '#t') => page.locator(sel).evaluate(el => { (el as any).log = []; for (const name of ['input', 'change']) el.addEventListener(name, () => (el as any).log.push(name + ':' + (el as any).pressed)); });
const log = (page: Page, sel = '#t') => page.locator(sel).evaluate(el => (el as any).log as string[]);
const pressed = (page: Page, name = 'Bold') => page.getByRole('button', { name }).getAttribute('aria-pressed');

test('Tab focuses the toggle once, shows the native button role, and Shift+Tab leaves it', async () => {
  const page = await open('<button id="before">Before</button><sp-toggle id="t">Bold</sp-toggle><button id="after">After</button>');
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  assert.equal(await focusPath(page), 'sp-toggle#t > button""', 'focus is on the shadow button (its text is slotted)');
  assert.equal(await pressed(page), 'false');
  await page.keyboard.press('Tab');
  assert.equal(await focusPath(page), 'button#after"After"', 'one Tab stop');
  await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Shift+Tab');
  assert.equal(await focusPath(page), 'button#before"Before"');
  await page.close();
});

test('Space and Enter each toggle once and fire one input and one change with the new state', async () => {
  const page = await open('<sp-toggle id="t">Bold</sp-toggle>');
  await watch(page);
  await page.getByRole('button', { name: 'Bold' }).focus();
  await page.keyboard.press('Space');
  assert.equal(await pressed(page), 'true'); assert.equal(await page.locator('#t').evaluate(el => (el as any).pressed), true);
  assert.deepEqual(await log(page), ['input:true', 'change:true']);
  await page.keyboard.press('Enter');
  assert.equal(await pressed(page), 'false');
  assert.deepEqual(await log(page), ['input:true', 'change:true', 'input:false', 'change:false']);
  await page.keyboard.press('Enter'); await page.keyboard.press('Space');
  assert.equal(await pressed(page), 'false', 'two presses return to the starting state');
  assert.equal((await log(page)).length, 8, 'exactly one input and one change per press');
  await page.close();
});

test('holding Space does not press until it is released, like a native button', async () => {
  const page = await open('<sp-toggle id="t">Bold</sp-toggle>');
  await page.getByRole('button', { name: 'Bold' }).focus();
  await page.keyboard.down('Space');
  assert.equal(await pressed(page), 'false');
  await page.keyboard.up('Space');
  assert.equal(await pressed(page), 'true');
  await page.close();
});

test('pointer click toggles, and the pressed attribute reflects the state', async () => {
  const page = await open('<sp-toggle id="t">Bold</sp-toggle>');
  await watch(page);
  await page.getByRole('button', { name: 'Bold' }).click();
  assert.equal(await pressed(page), 'true'); assert.equal(await page.locator('#t').getAttribute('pressed'), '');
  await page.getByRole('button', { name: 'Bold' }).click();
  assert.equal(await pressed(page), 'false'); assert.equal(await page.locator('#t').getAttribute('pressed'), null);
  assert.deepEqual(await log(page), ['input:true', 'change:true', 'input:false', 'change:false']);
  await page.close();
});

test('the form gets name=value only while pressed, resets to the initial state, and honors a custom value', async () => {
  const page = await open('<form id="f"><sp-toggle id="t" name="bold" value="yes">Bold</sp-toggle><sp-toggle id="u" name="italic" pressed>Italic</sp-toggle><button type="reset">Reset</button></form>');
  const data = () => page.locator('#f').evaluate(el => [...new FormData(el as HTMLFormElement)]);
  assert.deepEqual(await data(), [['italic', 'on']], 'a toggle pressed from the start submits its default value "on"');
  await page.getByRole('button', { name: 'Bold' }).focus(); await page.keyboard.press('Space');
  assert.deepEqual(await data(), [['bold', 'yes'], ['italic', 'on']]);
  await page.keyboard.press('Space');
  assert.deepEqual(await data(), [['italic', 'on']], 'unpressed submits nothing');
  await page.getByRole('button', { name: 'Bold' }).click(); await page.getByRole('button', { name: 'Italic' }).click();
  assert.deepEqual(await data(), [['bold', 'yes']]);
  await page.getByRole('button', { name: 'Reset' }).click();
  assert.deepEqual(await data(), [['italic', 'on']], 'reset restores the initial pressed state');
  assert.equal(await pressed(page, 'Italic'), 'true'); assert.equal(await pressed(page, 'Bold'), 'false');
  await page.close();
});

test('a toggle without a name submits nothing and a form Enter key does not press it', async () => {
  const page = await open('<form id="f"><input id="field" name="q" value="x"><sp-toggle id="t" pressed>Bold</sp-toggle></form>');
  await page.evaluate(() => { (window as any).sent = 0; document.querySelector('form')!.addEventListener('submit', e => { e.preventDefault(); (window as any).sent++; }); });
  assert.deepEqual(await page.locator('#f').evaluate(el => [...new FormData(el as HTMLFormElement)]), [['q', 'x']]);
  await page.locator('#field').focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => (window as any).sent), 1, 'Enter in the text field submits the form');
  assert.equal(await pressed(page), 'true', 'and does not press the toggle, which is a plain button, not a submit button');
  await page.close();
});

test('canceling the click from an ancestor rolls the state back and fires no events', async () => {
  const page = await open('<div id="wrap"><sp-toggle id="t">Bold</sp-toggle></div>');
  await watch(page);
  await page.locator('#wrap').evaluate(el => el.addEventListener('click', e => e.preventDefault()));
  await page.getByRole('button', { name: 'Bold' }).click();
  await page.waitForTimeout(50);
  assert.equal(await pressed(page), 'false'); assert.deepEqual(await log(page), []);
  await page.close();
});

test('disabled: skipped by Tab, ignores keys, pointer and click(), and submits nothing', async () => {
  const page = await open('<form id="f"><button id="before">Before</button><sp-toggle id="t" name="bold" pressed disabled>Bold</sp-toggle><button id="after">After</button></form>');
  await watch(page);
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  assert.equal(await focusPath(page), 'button#after"After"', 'disabled toggles are not tab stops');
  await page.getByRole('button', { name: 'Bold' }).click({ force: true });
  await page.locator('#t').evaluate(el => (el as HTMLElement).click());
  assert.equal(await pressed(page), 'true'); assert.deepEqual(await log(page), []);
  assert.deepEqual(await page.locator('#f').evaluate(el => [...new FormData(el as HTMLFormElement)]), []);
  assert.equal(await page.locator('#t').evaluate(el => (el as any).pressed), true, 'disabling keeps the state');
  await page.close();
});

test('a disabled fieldset disables the toggle and drops its value; enabling it restores both', async () => {
  const page = await open('<form id="f"><fieldset id="fs"><sp-toggle id="t" name="bold" pressed>Bold</sp-toggle></fieldset></form>');
  const data = () => page.locator('#f').evaluate(el => [...new FormData(el as HTMLFormElement)]);
  assert.deepEqual(await data(), [['bold', 'on']]);
  await page.locator('#fs').evaluate(el => ((el as HTMLFieldSetElement).disabled = true));
  await page.waitForFunction(() => document.querySelector('sp-toggle')!.shadowRoot!.querySelector('button')!.disabled);
  assert.deepEqual(await data(), []);
  await page.locator('#fs').evaluate(el => ((el as HTMLFieldSetElement).disabled = false));
  await page.waitForFunction(() => !document.querySelector('sp-toggle')!.shadowRoot!.querySelector('button')!.disabled);
  assert.deepEqual(await data(), [['bold', 'on']]);
  await page.close();
});

test('setting pressed from script fires no events; a label click and an external <label for> toggle once', async () => {
  const page = await open('<label id="l" for="t">External bold</label><sp-toggle id="t" label="Bold">B</sp-toggle>');
  await watch(page);
  await page.locator('#t').evaluate(async el => { (el as any).pressed = true; await (el as any).updateComplete; });
  assert.equal(await pressed(page), 'true'); assert.deepEqual(await log(page), []);
  await page.locator('#l').click();
  await page.waitForFunction(() => !(document.querySelector('#t') as any).pressed);
  assert.deepEqual(await log(page), ['input:false', 'change:false'], 'one pair for the label activation');
  await page.close();
});

test('an icon-only toggle is named by its label, keeps the name in both states, and works from the keyboard', async () => {
  const page = await open('<sp-toggle id="t" icon-only label="Bold"><svg slot="start" width="16" height="16" aria-hidden="true"><path d="M2 2h10"/></svg></sp-toggle>');
  await page.getByRole('button', { name: 'Bold' }).focus(); await page.keyboard.press('Space');
  assert.equal(await pressed(page), 'true');
  assert.equal(await page.getByRole('button', { name: 'Bold', pressed: true }).count(), 1, 'the accessible name is unchanged while pressed');
  await page.close();
});
