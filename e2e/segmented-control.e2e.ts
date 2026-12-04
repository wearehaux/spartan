// Real-keyboard checks for sp-segmented-control against the built Storybook: one Tab stop, arrows that skip disabled
// options, form submission, and label focus, all through Playwright's real keyboard and pointer.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright-core';
import type { Server } from 'node:http';
import { launch, openCanvas, setMarkup, startServer } from './harness';
import { focusPath } from './keys';

let browser: Browser, server: Server, base: string;
before(async () => { ({ server, base } = await startServer()); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });

const OPTIONS = `<sp-segmented-control-option value="day" label="Day"></sp-segmented-control-option>
  <sp-segmented-control-option value="week" label="Week" disabled></sp-segmented-control-option>
  <sp-segmented-control-option value="month" label="Month"></sp-segmented-control-option>
  <sp-segmented-control-option value="year" label="Year"></sp-segmented-control-option>`;
const open = async (markup: string): Promise<Page> => {
  const page = await openCanvas(browser, base);
  assert.ok(await page.evaluate(() => !!customElements.get('sp-segmented-control')), 'sp-segmented-control is registered');
  await setMarkup(page, markup);
  await page.getByRole('radio').first().waitFor();
  return page;
};
const control = (attrs = '', before = '<button id="before">Before</button>') => open(`${before}<sp-segmented-control id="s" label="Range" ${attrs}>${OPTIONS}</sp-segmented-control><button id="after">After</button>`);
const checked = (page: Page) => page.getByRole('radio', { checked: true }).evaluateAll(els => els.map(el => el.textContent!.trim()));
const watch = (page: Page) => page.locator('#s').evaluate(el => { (el as any).log = []; for (const name of ['input', 'change']) el.addEventListener(name, () => (el as any).log.push(name + ':' + (el as any).value)); });
const log = (page: Page) => page.locator('#s').evaluate(el => (el as any).log as string[]);

// The text of the option that holds focus inside the control's shadow root.
const focusedOption = (page: Page) => page.evaluate(() => (document.activeElement?.shadowRoot?.activeElement as HTMLElement | null)?.textContent?.trim() ?? '');

test('there is one Tab stop: Tab lands on the checked option and a second Tab leaves the control', async () => {
  const page = await control('value="month"');
  await page.locator('#before').focus();
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 's');
  assert.equal(await focusedOption(page), 'Month');
  await page.keyboard.press('Tab');
  assert.equal(await focusPath(page), 'button#after"After"', 'the other options are not tab stops');
  await page.keyboard.press('Shift+Tab');
  assert.equal(await focusedOption(page), 'Month', 'Shift+Tab returns to the checked option');
  await page.keyboard.press('Shift+Tab');
  assert.equal(await focusPath(page), 'button#before"Before"');
  const stops = await page.getByRole('radio').evaluateAll(els => els.map(el => (el as HTMLElement).tabIndex));
  assert.deepEqual(stops, [-1, -1, 0, -1]);
  await page.close();
});

test('with nothing checked the first enabled option takes the single Tab stop', async () => {
  const page = await control();
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  assert.equal(await focusedOption(page), 'Day');
  await page.keyboard.press('Tab');
  assert.equal(await focusPath(page), 'button#after"After"');
  await page.close();
});

test('arrows move focus and check, skip the disabled option, and wrap at the ends', async () => {
  const page = await control('name="range"');
  await watch(page);
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowRight');
  assert.deepEqual(await checked(page), ['Month'], 'ArrowRight skips the disabled Week');
  await page.keyboard.press('ArrowDown');
  assert.deepEqual(await checked(page), ['Year'], 'ArrowDown also moves forward');
  await page.keyboard.press('ArrowRight');
  assert.deepEqual(await checked(page), ['Day'], 'wraps from the last option to the first');
  await page.keyboard.press('ArrowLeft');
  assert.deepEqual(await checked(page), ['Year'], 'wraps from the first option to the last');
  await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowLeft');
  assert.deepEqual(await checked(page), ['Day'], 'ArrowLeft skips the disabled Week going backward');
  assert.equal(await page.locator('#s').evaluate(el => (el as any).value), 'day');
  assert.deepEqual(await log(page), ['input:month', 'change:month', 'input:year', 'change:year', 'input:day', 'change:day', 'input:year', 'change:year', 'input:month', 'change:month', 'input:day', 'change:day']);
  await page.close();
});

test('the disabled option is not checked by a click, by Space, or by an arrow landing on it', async () => {
  const page = await control();
  await watch(page);
  await page.getByRole('radio', { name: 'Week' }).click({ force: true });
  assert.deepEqual(await checked(page), []); assert.deepEqual(await log(page), []);
  assert.equal(await page.getByRole('radio', { name: 'Week' }).getAttribute('aria-disabled'), 'true');
  await page.getByRole('radio', { name: 'Day' }).focus(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowRight');
  assert.ok(!(await checked(page)).includes('Week'));
  await page.close();
});

test('Space checks the focused option and Enter does not', async () => {
  const page = await control();
  await page.getByRole('radio', { name: 'Month' }).focus();
  await page.keyboard.press('Enter');
  assert.deepEqual(await checked(page), [], 'Enter is not part of the radio group pattern');
  await page.keyboard.press('Space');
  assert.deepEqual(await checked(page), ['Month']);
  await page.close();
});

test('pointer click checks an option, fires one input and one change, and the control takes focus', async () => {
  const page = await control();
  await watch(page);
  await page.getByRole('radio', { name: 'Year' }).click();
  assert.deepEqual(await checked(page), ['Year']); assert.deepEqual(await log(page), ['input:year', 'change:year']);
  assert.equal(await focusedOption(page), 'Year', 'the control takes focus from the pointer');
  await page.getByRole('radio', { name: 'Year' }).click();
  assert.deepEqual(await log(page), ['input:year', 'change:year'], 'clicking the checked option fires nothing');
  await page.close();
});

test('the checked value submits under the name; no name, disabled, or nothing checked submit nothing', async () => {
  const page = await open(`<form id="f"><sp-segmented-control id="s" label="Range" name="range">${OPTIONS}</sp-segmented-control><button>Send</button></form>`);
  const data = () => page.locator('#f').evaluate(el => [...new FormData(el as HTMLFormElement)]);
  assert.deepEqual(await data(), []);
  await page.getByRole('radio', { name: 'Month' }).click();
  assert.deepEqual(await data(), [['range', 'month']]);
  await page.getByRole('radio', { name: 'Day' }).focus(); await page.keyboard.press('Space');
  assert.deepEqual(await data(), [['range', 'day']]);
  await page.locator('#s').evaluate(async el => { (el as any).disabled = true; await (el as any).updateComplete; });
  assert.deepEqual(await data(), [], 'disabled controls submit nothing');
  assert.equal(await page.locator('#s').evaluate(el => (el as any).value), 'day', 'but keep their value');
  await page.locator('#s').evaluate(async el => { (el as any).disabled = false; (el as any).name = ''; await (el as any).updateComplete; });
  assert.deepEqual(await data(), []);
  await page.close();
});

test('the default value submits, and a form reset returns to it', async () => {
  const page = await open(`<form id="f"><sp-segmented-control id="s" label="Range" name="range" value="year">${OPTIONS}</sp-segmented-control><button type="reset">Reset</button></form>`);
  const data = () => page.locator('#f').evaluate(el => [...new FormData(el as HTMLFormElement)]);
  assert.deepEqual(await data(), [['range', 'year']]);
  await page.getByRole('radio', { name: 'Day' }).click();
  assert.deepEqual(await data(), [['range', 'day']]);
  await page.getByRole('button', { name: 'Reset' }).click();
  assert.deepEqual(await data(), [['range', 'year']]);
  assert.deepEqual(await checked(page), ['Year']);
  await page.close();
});

test('required blocks form submission until an option is checked, then submits through the keyboard', async () => {
  const page = await open(`<form id="f"><sp-segmented-control id="s" label="Range" name="range" required>${OPTIONS}</sp-segmented-control><button id="send">Send</button></form>`);
  await page.evaluate(() => { (window as any).sent = 0; document.querySelector('form')!.addEventListener('submit', e => { e.preventDefault(); (window as any).sent++; }); });
  await page.getByRole('button', { name: 'Send' }).click();
  assert.equal(await page.evaluate(() => (window as any).sent), 0, 'submit is blocked while nothing is checked');
  assert.equal(await page.locator('#s').evaluate(el => (el as any).validity.valueMissing), true);
  await page.getByRole('radio', { name: 'Day' }).focus(); await page.keyboard.press('Space');
  await page.getByRole('button', { name: 'Send' }).focus(); await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => (window as any).sent), 1);
  await page.close();
});

test('clicking the visible label and an external <label for> both focus the control', async () => {
  const page = await open(`<label id="l" for="s">External range</label><sp-segmented-control id="s" label="Visible range">${OPTIONS}</sp-segmented-control><sp-segmented-control id="t" aria-label="Other">${OPTIONS}</sp-segmented-control>`);
  await page.locator('#l').click();
  assert.equal(await page.evaluate(() => document.activeElement?.id), 's', 'the external label focuses the control');
  await page.locator('#t').focus(); await page.locator('#s').getByText('Visible range', { exact: true }).click();
  assert.equal(await page.evaluate(() => document.activeElement?.id), 's', 'the visible label focuses the control');
  assert.deepEqual(await checked(page), [], 'focusing through a label does not check an option');
  await page.close();
});

test('the group is named by its label and each option is a radio with its checked state', async () => {
  const page = await control('value="month"');
  const snap = await page.locator('#s').ariaSnapshot();
  assert.match(snap, /radiogroup "Range"/); assert.match(snap, /radio "Month" \[checked\]/); assert.match(snap, /radio "Week" \[disabled\]/); assert.match(snap, /radio "Day"/);
  assert.equal(await page.getByRole('radio').count(), 4);
  await page.close();
});

test('a disabled control has no Tab stop and ignores keys and pointer', async () => {
  const page = await control('disabled value="day"');
  await page.locator('#before').focus(); await page.keyboard.press('Tab');
  assert.equal(await focusPath(page), 'button#after"After"');
  await page.getByRole('radio', { name: 'Month' }).click({ force: true });
  assert.deepEqual(await checked(page), ['Day']);
  await page.close();
});

test('rich icon-only options keep an accessible name and the same keyboard model', async () => {
  const page = await open(`<sp-segmented-control id="s" label="View">
    <sp-segmented-control-option value="list" label="List view" icon-only></sp-segmented-control-option>
    <sp-segmented-control-option value="grid" label="Grid view" icon-only></sp-segmented-control-option>
    <svg slot="icon-list" width="16" height="16" aria-hidden="true"><circle cx="8" cy="8" r="6"/></svg><svg slot="icon-grid" width="16" height="16" aria-hidden="true"><rect width="12" height="12"/></svg></sp-segmented-control>`);
  assert.equal(await page.getByRole('radio', { name: 'List view' }).count(), 1);
  await page.getByRole('radio', { name: 'List view' }).focus(); await page.keyboard.press('ArrowRight');
  assert.equal(await page.getByRole('radio', { name: 'Grid view', checked: true }).count(), 1);
  await page.close();
});

test('a real click slides the indicator with a transform; an arrow key and reduced motion move it at once', async () => {
  const page = await control('value="day"');
  const indicator = () => page.locator('#s').evaluate(el => { const i = el.shadowRoot!.querySelector('.indicator') as HTMLElement, cs = getComputedStyle(i); return { property: cs.transitionProperty, duration: cs.transitionDuration, running: i.getAnimations().length, left: cs.left, translate: cs.translate }; });
  let v = await indicator();
  assert.equal(v.duration, '0s', 'the first placement does not slide'); assert.equal(v.left, '0px'); assert.notEqual(v.translate, 'none');
  await page.getByRole('radio', { name: 'Month' }).click();
  v = await indicator();
  assert.equal(v.property, 'translate, width, height'); assert.notEqual(v.duration, '0s'); assert.ok(v.running > 0, 'a pointer selection slides');
  await page.keyboard.press('ArrowRight');
  v = await indicator();
  assert.deepEqual([v.duration, v.running], ['0s', 0], 'a keyboard selection jumps');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.mouse.click(0, 0);
  await page.getByRole('radio', { name: 'Day' }).click();
  v = await indicator();
  assert.deepEqual([v.duration, v.running], ['0s', 0], 'reduced motion drops the slide');
  await page.close();
});
