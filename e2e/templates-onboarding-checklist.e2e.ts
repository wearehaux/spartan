// Real keyboard and pointer checks for sp-onboarding-checklist against the built Storybook.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright-core';
import type { Server } from 'node:http';
import { launch, openCanvas, setMarkup, startServer } from './harness';

let browser: Browser, server: Server, base: string;
before(async () => { ({ server, base } = await startServer()); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });

const STEPS = JSON.stringify([
  { id: 'a', title: 'Create your workspace', description: 'Name it.', action: 'Open settings', estimate: '1 min', done: true },
  { id: 'b', title: 'Invite your team', description: 'Teammates join.', action: 'Invite people', estimate: '2 min' },
  { id: 'c', title: 'Start a project', description: 'Group tasks.', action: 'New project', estimate: '3 min' },
]);
const open = async (attrs = '', reducedMotion: 'reduce' | 'no-preference' = 'no-preference'): Promise<Page> => {
  const page = await openCanvas(browser, base, 'templates-onboarding-checklist--default');
  page.setDefaultTimeout(8000);
  await page.emulateMedia({ reducedMotion });
  await page.waitForFunction(() => customElements.get('sp-onboarding-checklist'));
  await setMarkup(page, `<button id="before">Before</button><sp-onboarding-checklist id="c" heading="Get started" dismissible ${attrs} steps='${STEPS}'></sp-onboarding-checklist>`);
  await page.locator('#c').evaluate(async el => { await (el as any).updateComplete; });
  await page.evaluate(() => { (window as any).events = []; for (const t of ['change', 'action', 'complete', 'toggle', 'dismiss']) document.addEventListener('sp-onboarding-checklist-' + t, e => (window as any).events.push(t + ':' + ((e as CustomEvent).detail?.step?.id ?? (e as CustomEvent).detail?.collapsed ?? ''))); });
  return page;
};
const events = (p: Page) => p.evaluate(() => (window as any).events as string[]);
const state = (p: Page) => p.locator('#c').evaluate((el: any) => ({ done: el.steps.map((s: any) => !!s.done), open: el.shadowRoot.querySelector('.step[data-open] .title')?.textContent ?? null, summary: el.shadowRoot.querySelector('.summary').textContent }));
const focused = (p: Page) => p.evaluate(() => { let a: Element | null = document.activeElement; while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement; return a?.getAttribute('aria-label') ?? a?.textContent?.trim() ?? a?.localName; });

test('Tab reaches the checks and titles in order; Space checks a step, advances progress and expands the next', async () => {
  const p = await open();
  await p.focus('#before');
  await p.keyboard.press('Tab'); // collapse
  await p.keyboard.press('Tab'); // dismiss
  await p.keyboard.press('Tab');
  assert.equal(await focused(p), 'Create your workspace');
  assert.equal(await p.getByRole('checkbox', { name: 'Create your workspace' }).getAttribute('aria-checked'), 'true');
  await p.keyboard.press('Tab');
  await p.keyboard.press('Tab');
  assert.equal(await focused(p), 'Invite your team');
  assert.deepEqual(await state(p), { done: [true, false, false], open: 'Invite your team', summary: '1 of 3 done' });
  // The instant marker lasts one frame, so record it as it appears rather than reading it afterwards.
  await p.locator('#c').evaluate(el => {
    const card = el.shadowRoot!.querySelector('.card')!;
    new MutationObserver(records => { if (records.some(r => r.oldValue === null)) (window as unknown as { sawInstant: boolean }).sawInstant = true; }).observe(card, { attributes: true, attributeOldValue: true, attributeFilter: ['data-instant'] });
  });
  await p.keyboard.press('Space');
  assert.deepEqual(await state(p), { done: [true, true, false], open: 'Start a project', summary: '2 of 3 done' });
  assert.deepEqual(await events(p), ['change:b']);
  // Keyboard changes are instant: the card is marked for the frame of the change.
  assert.equal(await p.evaluate(() => (window as unknown as { sawInstant?: boolean }).sawInstant === true), true);
  await p.close();
});

test('a pointer completion of the last step celebrates once and fires complete', async () => {
  const p = await open();
  await p.getByRole('checkbox', { name: 'Invite your team' }).click();
  await p.getByRole('checkbox', { name: 'Start a project' }).click();
  assert.deepEqual(await events(p), ['change:b', 'change:c', 'complete:']);
  assert.equal(await p.locator('#c').evaluate(el => el.shadowRoot!.querySelector('.card')!.hasAttribute('data-celebrate')), true);
  assert.equal(await p.getByRole('status').textContent().then(t => /all set/.test(t ?? '')), true);
  await p.close();
});

test('titles are disclosure buttons; the action reports its step; collapse makes the list inert', async () => {
  const p = await open();
  const title = p.getByRole('button', { name: /Create your workspace/ });
  assert.equal(await title.getAttribute('aria-expanded'), 'false');
  await title.click();
  assert.equal(await title.getAttribute('aria-expanded'), 'true');
  assert.equal(await p.getByRole('button', { name: 'Open settings' }).count(), 0, 'a done step hides its action');
  await p.getByRole('button', { name: /Invite your team/ }).click();
  await p.getByRole('button', { name: 'Invite people' }).click();
  await p.getByRole('button', { name: 'Hide steps' }).focus();
  await p.keyboard.press('Enter');
  assert.equal(await p.locator('#c').evaluate((el: any) => el.collapsed), true);
  // Collapsed steps are inert: they cannot take focus.
  assert.equal(await p.locator('#c').evaluate(el => { const check = el.shadowRoot!.querySelector<HTMLElement>('.check')!; check.focus(); return !!check.closest('[inert]') && el.shadowRoot!.activeElement !== check; }), true);
  assert.deepEqual(await events(p), ['action:b', 'toggle:true']);
  await p.close();
});

test('dismiss collapses and hides the card; reduced motion keeps opacity only', async () => {
  const p = await open('', 'reduce');
  const props = await p.locator('#c').evaluate(el => getComputedStyle(el.shadowRoot!.querySelector('.frame')!).transitionProperty);
  assert.doesNotMatch(props, /grid-template-rows/);
  await p.getByRole('button', { name: 'Dismiss checklist' }).click();
  assert.equal(await p.locator('#c').evaluate((el: any) => el.dismissed), true);
  await p.waitForTimeout(450);
  assert.equal(await p.locator('#c').evaluate(el => getComputedStyle(el.shadowRoot!.querySelector('.frame')!).visibility), 'hidden');
  await p.close();
});

test('the entrance plays only with animate, staying under 400ms', async () => {
  const p = await open('animate');
  const ends = await p.locator('#c').evaluate(el => [...el.shadowRoot!.querySelectorAll('.enter')].flatMap(n => n.getAnimations().map(a => Number(a.effect!.getComputedTiming().endTime))));
  assert.ok(ends.length >= 3, 'rows animate');
  assert.ok(Math.max(...ends) <= 400, `entrance ends at ${Math.max(...ends)}ms`);
  const still = await open();
  assert.equal(await still.locator('#c').evaluate(el => el.shadowRoot!.querySelectorAll('.enter').length && [...el.shadowRoot!.querySelectorAll('.enter')].every(n => n.getAnimations().length === 0)), true);
  await p.close(); await still.close();
});

test('targets are at least 44px and the layout holds at 320px', async () => {
  const p = await open();
  await p.setViewportSize({ width: 320, height: 700 });
  const sizes = await p.locator('#c').evaluate(el => [...el.shadowRoot!.querySelectorAll('.step-toggle')].map(b => b.getBoundingClientRect().height));
  assert.ok(sizes.every(h => h >= 44), String(sizes));
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= 320), true);
  await p.close();
});
