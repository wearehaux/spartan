import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Browser, Page } from 'playwright-core';
import type { Server } from 'node:http';
import type { TokenSourceV2 } from '@spartan/token-tools/figma-tokens';
import { close, expectedColor, launch, openCanvas, parseColor, setAttrs, setMarkup, startServer, themeAttrs } from './harness';

const source: TokenSourceV2 = JSON.parse(readFileSync('tokens/source.json', 'utf8'));
let browser: Browser, server: Server, base: string;
before(async () => { ({ server, base } = await startServer()); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });

// The Field story bundle registers sp-field; the shared preview registers every other control.
const open = async (html: string, modes: Record<string, string> = {}) => {
  const page = await openCanvas(browser, base, 'components-field--default', modes);
  assert.ok(await page.evaluate(() => !!customElements.get('sp-field')), 'the Field story must register sp-field');
  await setMarkup(page, html); await settled(page); return page;
};
const settled = (page: Page) => page.evaluate(async () => {
  for (const el of document.querySelectorAll<any>('sp-field, sp-input, sp-textarea, sp-select, sp-checkbox, sp-switch, sp-radio-group')) await el.updateComplete;
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  for (const el of document.querySelectorAll<any>('sp-field')) await el.updateComplete;
});
// Name and description as Chromium's accessibility tree computes them.
const ax = async (page: Page, role: string, name: string) => {
  const cdp = await page.context().newCDPSession(page);
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  const node = nodes.find(n => n.role?.value === role && (n.name?.value ?? '').trim() === name);
  return { found: !!node, description: String(node?.description?.value ?? ''), invalid: node?.properties?.find(p => p.name === 'invalid')?.value.value, required: node?.properties?.find(p => p.name === 'required')?.value.value, disabled: node?.properties?.find(p => p.name === 'disabled')?.value.value, all: nodes.filter(n => n.role?.value === role).map(n => ({ name: n.name?.value, description: n.description?.value })) };
};

test('Field names and describes every supported control across shadow roots', async () => {
  const page = await open(`
    <sp-field label="Full name" description="As on your passport"><sp-input name="a"></sp-input></sp-field>
    <sp-field label="About you" description="A few sentences"><sp-textarea name="b"></sp-textarea></sp-field>
    <sp-field label="Timezone" description="Used for reminders"><sp-select name="c"><sp-select-item value="utc">UTC</sp-select-item></sp-select></sp-field>
    <sp-field label="Accept terms" description="Required to continue"><sp-checkbox name="d"></sp-checkbox></sp-field>
    <sp-field label="Two-factor" description="Adds a second step"><sp-switch name="e"></sp-switch></sp-field>
    <sp-field label="Plan" description="Billed monthly"><sp-radio-group name="f" value="free"><sp-radio-group-item value="free" label="Free"></sp-radio-group-item><sp-radio-group-item value="pro" label="Pro"></sp-radio-group-item></sp-radio-group></sp-field>
    <sp-field label="Native" description="Plain input"><input name="g"></sp-field>`);
  const cases: [string, string, string][] = [['textbox', 'Full name', 'As on your passport'], ['textbox', 'About you', 'A few sentences'], ['combobox', 'Timezone', 'Used for reminders'], ['checkbox', 'Accept terms', 'Required to continue'], ['switch', 'Two-factor', 'Adds a second step'], ['radiogroup', 'Plan', 'Billed monthly'], ['textbox', 'Native', 'Plain input']];
  for (const [role, name, description] of cases) {
    assert.equal(await page.getByRole(role as any, { name, exact: true }).count(), 1, `${role} "${name}" has its field label as accessible name`);
    const node = await ax(page, role, name);
    assert.ok(node.found, `${role} ${name}: ${JSON.stringify(node.all)}`);
    assert.equal(node.description, description, `${role} ${name} description`);
  }
  // Generated texts are light-DOM siblings of the control, so the control can resolve their IDs.
  assert.deepEqual(await page.locator('sp-field').first().evaluate(el => [...el.children].map(c => c.getAttribute('slot'))), [null, 'label', 'description']);
  // Changing the label renames the control.
  await page.locator('sp-field').first().evaluate(async el => { (el as any).label = 'Legal name'; await (el as any).updateComplete; });
  await settled(page); await page.waitForTimeout(30);
  assert.equal(await page.getByRole('textbox', { name: 'Legal name', exact: true }).count(), 1);
  await page.close();
});

test('Slotted rich label, description and error are wired, and the author\'s own describedBy is kept', async () => {
  const page = await open(`<p id="hint">Outside hint</p><p id="later">Later hint</p><sp-field><span slot="label">Workspace <em>URL</em></span><span slot="description">Lowercase only</span><span slot="error"></span><sp-input aria-describedby="hint" name="url"></sp-input></sp-field>`);
  let node = await ax(page, 'textbox', 'Workspace URL');
  assert.ok(node.found, JSON.stringify(node.all)); assert.equal(node.description, 'Lowercase only Outside hint');
  // An empty error element is not an error; filling it is.
  await page.locator('[slot=error]').evaluate(el => { el.textContent = 'Already taken'; });
  await settled(page); await page.waitForTimeout(30);
  node = await ax(page, 'textbox', 'Workspace URL');
  assert.equal(node.description, 'Already taken Lowercase only Outside hint'); assert.equal(node.invalid, 'true');
  // A describedBy the author sets later replaces the recorded one.
  await page.locator('sp-input').evaluate(async el => { (el as any).describedBy = 'later'; await (el as any).updateComplete; });
  await page.locator('sp-field').evaluate(async el => { (el as any).requestUpdate(); await (el as any).updateComplete; });
  await settled(page);
  node = await ax(page, 'textbox', 'Workspace URL');
  assert.equal(node.description, 'Already taken Lowercase only Later hint');
  // Removing the control from the field restores what the author set.
  const restored = await page.evaluate(async () => { const i = document.querySelector('sp-input') as any; document.body.append(i); await new Promise(r => setTimeout(r, 10)); return [i.labelledBy, i.describedBy, i.invalid]; });
  assert.deepEqual(restored, ['', 'later', false]);
  await page.close();
});

test('Error, invalid, required, optional and disabled propagate to the control and are restored', async () => {
  const page = await open(`<form id="f"><sp-field id="f1" label="Email" description="Work address" required><sp-input type="email" name="email"></sp-input></sp-field><sp-field id="f2" label="Company" optional><sp-input name="company"></sp-input></sp-field></form>`);
  let node = await ax(page, 'textbox', 'Email');
  assert.equal(node.required, true); assert.equal(node.invalid, 'false');
  assert.equal(await page.getByRole('textbox', { name: 'Company Optional', exact: true }).count(), 1);
  await page.locator('#f1').evaluate(async el => { (el as any).error = 'Use your work email'; await (el as any).updateComplete; });
  await settled(page);
  node = await ax(page, 'textbox', 'Email');
  assert.equal(node.invalid, 'true'); assert.equal(node.description, 'Use your work email Work address');
  assert.equal(await page.locator('#f1').evaluate(el => el.shadowRoot!.querySelector('.root')!.hasAttribute('data-invalid')), true);
  // Disabled wins over invalid in the field styling; the control is disabled.
  await page.locator('#f1').evaluate(async el => { (el as any).disabled = true; await (el as any).updateComplete; }); await settled(page);
  node = await ax(page, 'textbox', 'Email');
  assert.equal(node.disabled, true);
  assert.deepEqual(await page.locator('#f1').evaluate(el => { const r = el.shadowRoot!.querySelector('.root')!; return [r.hasAttribute('data-disabled'), r.hasAttribute('data-invalid'), el.matches(':state(disabled)')]; }), [true, false, true]);
  assert.deepEqual(await page.evaluate(() => [...new FormData(document.querySelector<HTMLFormElement>('#f')!).keys()]), ['company']);
  await page.locator('#f1').evaluate(async el => { const f = el as any; f.disabled = false; f.error = ''; f.required = false; await f.updateComplete; }); await settled(page);
  assert.deepEqual(await page.locator('#f1 sp-input').evaluate(el => [(el as any).disabled, (el as any).invalid, (el as any).required]), [false, false, false]);
  node = await ax(page, 'textbox', 'Email'); assert.equal(node.invalid, 'false'); assert.equal(node.description, 'Work address');
  await page.close();
});

test('Native constraint failures mark the field invalid until the value becomes valid', async () => {
  const page = await open(`<form id="f"><sp-field label="Email" required><sp-input type="email" name="email"></sp-input></sp-field><button>Send</button></form>`);
  await page.evaluate(() => document.querySelector('#f')!.addEventListener('submit', e => e.preventDefault()));
  await page.getByRole('button', { name: 'Send' }).click(); await settled(page);
  assert.equal(await page.locator('sp-field').evaluate(el => el.shadowRoot!.querySelector('.root')!.hasAttribute('data-invalid')), true);
  await page.getByRole('textbox', { name: 'Email' }).fill('ada@example.com'); await settled(page);
  assert.equal(await page.locator('sp-field').evaluate(el => el.shadowRoot!.querySelector('.root')!.hasAttribute('data-invalid')), false);
  await page.close();
});

test('Pressing the label focuses a text control and toggles a checkbox or switch; the field adds no tab stops', async () => {
  const page = await open(`<sp-field label="Name"><sp-input name="n"></sp-input></sp-field><sp-field label="Terms"><sp-checkbox name="t"></sp-checkbox></sp-field><sp-field label="Beta" orientation="horizontal"><sp-switch name="b"></sp-switch></sp-field><sp-field label="Off" disabled><sp-switch name="o"></sp-switch></sp-field>`);
  const label = (i: number) => page.locator('sp-field').nth(i).locator('[slot=label]');
  await label(0).click();
  assert.equal(await page.evaluate(() => document.activeElement?.localName), 'sp-input');
  await label(1).click(); await label(2).click(); await label(3).click();
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll<any>('sp-checkbox, sp-switch')].map(el => el.checked)), [true, true, false]);
  await page.locator('body').click({ position: { x: 1, y: 1 } });
  const order: string[] = [];
  for (let i = 0; i < 3; i++) { await page.keyboard.press('Tab'); order.push(await page.evaluate(() => document.activeElement?.localName ?? '')); }
  assert.deepEqual(order, ['sp-input', 'sp-checkbox', 'sp-switch']);
  await page.close();
});

test('The character count follows typing, turns Warning then Danger, and announces politely near the limit', async () => {
  const page = await open(`<sp-field id="hard" label="Bio" counter><sp-textarea name="bio" maxlength="20" value="1234567890"></sp-textarea></sp-field><sp-field id="soft" label="Status" counter maxlength="5"><sp-input name="s" value="abc"></sp-input></sp-field>`);
  const counter = (id: string) => page.locator(id).evaluate(async el => { const c = el.shadowRoot!.querySelector('.counter')!; await Promise.all(c.getAnimations().map(a => a.finished.catch(() => {}))); return { text: c.textContent, level: c.getAttribute('data-level'), color: getComputedStyle(c).color, hidden: c.getAttribute('aria-hidden') }; });
  assert.deepEqual((await counter('#hard')).text, '10/20');
  const box = page.getByRole('textbox', { name: 'Bio' });
  await box.press('End'); await page.keyboard.type('12345678');
  let got = await counter('#hard'); assert.equal(got.text, '18/20'); assert.equal(got.level, 'warning'); assert.equal(got.hidden, 'true');
  assert.ok(close(parseColor(got.color), expectedColor(source, 'semantic-color.color.warning.text', { 'semantic-color': 'Light' })), got.color);
  await page.waitForTimeout(600);
  assert.equal(await page.locator('#hard').evaluate(el => el.shadowRoot!.querySelector('[aria-live].visually-hidden')!.textContent?.trim()), '2 characters left');
  // The soft limit lets typing continue and makes the field invalid.
  const status = page.getByRole('textbox', { name: 'Status' });
  await status.press('End'); await page.keyboard.type('def');
  got = await counter('#soft'); assert.equal(got.text, '6/5'); assert.equal(got.level, 'danger');
  assert.ok(close(parseColor(got.color), expectedColor(source, 'semantic-color.color.danger.text', { 'semantic-color': 'Light' })), got.color);
  assert.equal((await ax(page, 'textbox', 'Status')).invalid, 'true');
  await page.waitForTimeout(600);
  assert.equal(await page.locator('#soft').evaluate(el => el.shadowRoot!.querySelector('[aria-live].visually-hidden')!.textContent?.trim()), '1 character over the limit');
  await page.keyboard.press('Backspace'); await settled(page);
  assert.equal((await ax(page, 'textbox', 'Status')).invalid, 'false');
  // A color transition runs on the level change.
  const transition = await page.locator('#soft').evaluate(el => getComputedStyle(el.shadowRoot!.querySelector('.counter')!).transitionProperty);
  assert.match(transition, /color/);
  await page.close();
});

test('Nothing animates on first render; the error opens its row and fades in, leaves faster, and reduced motion keeps only opacity', async () => {
  const page = await open('');
  const first = await page.evaluate(async () => {
    const root = document.getElementById('storybook-root')!;
    root.innerHTML = '<sp-field id="f" label="URL" description="Lowercase" error="Taken"><sp-input name="u"></sp-input></sp-field>';
    const f = root.querySelector<any>('#f'); await f.updateComplete; await f.updateComplete;
    return f.shadowRoot.getAnimations().length;
  });
  assert.equal(first, 0, 'resting state with an error does not animate in');
  await settled(page); await page.waitForTimeout(50);
  const run = () => page.locator('#f').evaluate(async el => {
    const f = el as any; const sr = el.shadowRoot!;
    f.error = ''; await f.updateComplete; await f.updateComplete;
    const exit = sr.getAnimations().map(a => ({ prop: (a as CSSTransition).transitionProperty, duration: Number(a.effect!.getTiming().duration) }));
    await Promise.all(sr.getAnimations().map(a => a.finished.catch(() => {})));
    const closed = sr.querySelector('.error .clip')!.getBoundingClientRect().height;
    f.error = 'Taken again'; await f.updateComplete; await f.updateComplete;
    const enter = sr.getAnimations().map(a => ({ prop: (a as CSSTransition).transitionProperty, duration: Number(a.effect!.getTiming().duration) }));
    await Promise.all(sr.getAnimations().map(a => a.finished.catch(() => {})));
    const text = sr.querySelector<HTMLElement>('.error .text')!;
    return { exit, enter, closed, open: sr.querySelector('.error .clip')!.getBoundingClientRect().height, opacity: getComputedStyle(text).opacity, translate: getComputedStyle(text).translate, description: getComputedStyle(sr.querySelector('.description .text')!).visibility };
  });
  const motion = await run();
  const props = (list: { prop: string }[]) => list.map(a => a.prop).sort();
  assert.deepEqual(props(motion.enter).filter(p => ['grid-template-rows', 'opacity', 'translate'].includes(p)), ['grid-template-rows', 'opacity', 'opacity', 'translate']);
  assert.ok(motion.enter.filter(a => a.prop === 'grid-template-rows').every(a => a.duration === 150), JSON.stringify(motion.enter));
  assert.ok(motion.exit.filter(a => a.prop === 'grid-template-rows').every(a => a.duration === 100), JSON.stringify(motion.exit));
  assert.equal(motion.closed, 0); assert.ok(motion.open > 0); assert.equal(motion.opacity, '1'); assert.equal(motion.description, 'hidden', 'the error takes the description\'s place');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const reduced = await run();
  assert.deepEqual([...reduced.enter, ...reduced.exit].filter(a => ['grid-template-rows', 'translate'].includes(a.prop)), [], 'no movement with reduced motion');
  assert.ok(reduced.enter.some(a => a.prop === 'opacity'), 'opacity still changes');
  assert.equal(reduced.translate, 'none');
  await page.close();
});

test('Horizontal fields sit beside their label when wide, stack when narrow, and mirror in RTL', async () => {
  const page = await open(`<div id="w" style="inline-size:720px"><sp-field id="f" label="Public profile" description="Anyone with the link" orientation="horizontal"><sp-switch name="p"></sp-switch></sp-field></div>`);
  const geometry = () => page.locator('#f').evaluate(el => { const [label, control, description] = ['.label-row', '.control', '.description'].map(s => el.shadowRoot!.querySelector(s)!.getBoundingClientRect().toJSON()); return { label, control, description }; });
  let g = await geometry();
  assert.ok(g.control.left >= g.label.right, 'control after label'); assert.ok(g.description.right <= g.control.left, 'description under the label');
  await page.locator('#w').evaluate(el => { el.style.inlineSize = '320px'; }); await page.waitForTimeout(30);
  g = await geometry(); assert.ok(g.control.top >= g.label.bottom, 'stacked when narrow');
  await page.locator('#w').evaluate(el => { el.style.inlineSize = '720px'; el.setAttribute('dir', 'rtl'); }); await page.waitForTimeout(30);
  g = await geometry(); assert.ok(g.control.right <= g.label.left, 'mirrored in RTL');
  await page.setViewportSize({ width: 320, height: 640 });
  await page.locator('#w').evaluate(el => { el.style.inlineSize = '100%'; });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= 320), true, 'no horizontal overflow at 320px');
  await page.close();
});

test('Field text uses semantic roles in every Style, scheme, contrast and density', async () => {
  const page = await open(`<sp-field id="f" label="Handle" description="Visible to everyone" error="Taken" counter maxlength="4"><sp-input name="h" value="abc"></sp-input></sp-field>`);
  let count = 0;
  for (const style of ['Atlas', 'Selene', 'Helios', 'Ares']) for (const theme of ['Light', 'Dark', 'Light High Contrast', 'Dark High Contrast']) for (const density of ['Relaxed', 'Compact']) {
    await setAttrs(page, { style, ...themeAttrs(theme), density }); const assign = { style, 'semantic-color': theme, density };
    const got = await page.locator('#f').evaluate(async el => {
      const sr = el.shadowRoot!; await Promise.all(sr.getAnimations().map(a => a.finished.catch(() => {})));
      const [label, error, counter] = ['.label-row', '.error .text', '.counter'].map(s => getComputedStyle(sr.querySelector(s)!));
      return { label: label.color, labelSize: label.fontSize, error: error.color, counter: counter.color };
    });
    assert.ok(close(parseColor(got.label), expectedColor(source, 'semantic-color.color.foreground.default', assign)), `${style}/${theme}/${density} label ${got.label}`);
    assert.ok(close(parseColor(got.error), expectedColor(source, 'semantic-color.color.danger.text', assign)), `${style}/${theme}/${density} error ${got.error}`);
    assert.ok(close(parseColor(got.counter), expectedColor(source, 'semantic-color.color.warning.text', assign)), `${style}/${theme}/${density} counter ${got.counter}`);
    assert.equal(got.labelSize, density === 'Relaxed' ? '14px' : '13px');
    count++;
  }
  assert.equal(count, 32);
  await page.close();
});

test('Forced colors keep the disabled field legible', async () => {
  const page = await browser.newPage({ forcedColors: 'active' } as any);
  await page.goto(`${base}/iframe.html?id=components-field--disabled&viewMode=story`);
  await page.waitForFunction(() => customElements.get('sp-field') && document.querySelector('sp-field'));
  await page.waitForTimeout(100);
  const color = await page.locator('sp-field').first().evaluate(el => getComputedStyle(el.shadowRoot!.querySelector('.label-row')!).color);
  assert.ok(color, 'resolves a system color'); assert.equal(await page.evaluate(() => matchMedia('(forced-colors: active)').matches), true);
  await page.close();
});
