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

const open = async (html: string) => {
  const page = await openCanvas(browser, base, 'components-form-layout--stacked');
  assert.ok(await page.evaluate(() => !!customElements.get('sp-form-layout') && !!customElements.get('sp-field')), 'the Form Layout story must register its elements');
  await setMarkup(page, html); await settled(page); return page;
};
const settled = (page: Page) => page.evaluate(async () => {
  for (const el of document.querySelectorAll<any>('sp-form-layout, sp-form-section, sp-fieldset, sp-field, sp-input, sp-switch')) await el.updateComplete;
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
});
const tree = async (page: Page) => (await (await page.context().newCDPSession(page)).send('Accessibility.getFullAXTree')).nodes;

const page = (saveBar = false, width = '960px') => `<form id="form" style="inline-size:${width};max-inline-size:100%"><sp-form-layout id="layout" ${saveBar ? 'save-bar' : ''}>
  <sp-form-section id="profile" heading="Profile" description="How teammates see you">
    <sp-field label="Display name" required><sp-input name="name" value="Ada"></sp-input></sp-field>
  </sp-form-section>
  <sp-form-section id="notify" heading="Notifications">
    <sp-fieldset id="group" legend="Email me about" description="Sent to your work address">
      <sp-field label="Product updates" orientation="horizontal"><sp-switch name="updates"></sp-switch></sp-field>
      <sp-field label="Mentions" orientation="horizontal"><sp-switch name="mentions" checked></sp-switch></sp-field>
    </sp-fieldset>
  </sp-form-section>
  <sp-form-section id="danger" heading="Danger zone" description="Cannot be undone" tone="danger" heading-level="3">
    <sp-field label="Delete workspace" orientation="horizontal"><sp-button type="button" variant="danger">Delete</sp-button></sp-field>
  </sp-form-section>
  <span slot="status">You have unsaved changes</span>
  <sp-button slot="actions" type="reset" variant="secondary">Discard</sp-button>
  <sp-button slot="actions" type="submit">Save</sp-button>
</sp-form-layout></form>`;

test('Sections are groups named by their heading and described by their description; fieldsets are named by their legend', async () => {
  const p = await open(page());
  const nodes = await tree(p);
  const group = (name: string) => nodes.find(n => n.role?.value === 'group' && n.name?.value === name);
  assert.equal(group('Profile')?.description?.value, 'How teammates see you');
  assert.equal(group('Danger zone')?.description?.value, 'Cannot be undone');
  assert.equal(group('Email me about')?.description?.value, 'Sent to your work address');
  assert.ok(nodes.some(n => n.role?.value === 'heading' && n.name?.value === 'Danger zone' && n.properties?.some(x => x.name === 'level' && x.value.value === 3)));
  assert.equal(await p.getByRole('switch', { name: 'Product updates', exact: true }).count(), 1);
  // The accessibility tree follows the flat tree, so the slotted switches are children of the fieldset group.
  const byId = new Map(nodes.map(n => [n.nodeId, n]));
  const inside: string[] = [];
  const walk = (id: string) => { const n = byId.get(id); if (!n) return; if (n.role?.value === 'switch') inside.push(String(n.name?.value)); for (const c of n.childIds ?? []) walk(c); };
  walk(group('Email me about')!.nodeId);
  assert.deepEqual(inside, ['Product updates', 'Mentions'], 'slotted switches are inside the fieldset group');
  await p.close();
});

test('Sections place the header beside the fields when wide, stack when narrow, mirror in RTL and never overflow 320px', async () => {
  const p = await open(page());
  const geometry = () => p.locator('#profile').evaluate(el => { const [header, content] = ['.header', '.content'].map(s => el.shadowRoot!.querySelector(s)!.getBoundingClientRect().toJSON()); return { header, content }; });
  let g = await geometry(); assert.ok(g.content.left >= g.header.right, `two columns: ${JSON.stringify(g)}`);
  await p.locator('#form').evaluate(el => { (el as HTMLElement).style.inlineSize = '420px'; }); await p.waitForTimeout(30);
  g = await geometry(); assert.ok(g.content.top >= g.header.bottom, 'stacked');
  await p.locator('#form').evaluate(el => { (el as HTMLElement).style.inlineSize = '960px'; el.setAttribute('dir', 'rtl'); }); await p.waitForTimeout(30);
  g = await geometry(); assert.ok(g.content.right <= g.header.left, 'mirrored');
  await p.setViewportSize({ width: 320, height: 640 }); await p.locator('#form').evaluate(el => { (el as HTMLElement).style.inlineSize = '100%'; el.removeAttribute('dir'); }); await p.waitForTimeout(30);
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 320);
  await p.close();
});

test('A disabled fieldset disables its fields and restores their own state', async () => {
  const p = await open(page());
  await p.locator('#group sp-field').nth(1).evaluate(async el => { (el as any).disabled = true; await (el as any).updateComplete; });
  await p.locator('#group').evaluate(async el => { (el as any).disabled = true; await (el as any).updateComplete; }); await settled(p);
  assert.deepEqual(await p.locator('#group sp-switch').evaluateAll(els => els.map(el => (el as any).disabled)), [true, true]);
  await p.locator('#group').evaluate(async el => { (el as any).disabled = false; await (el as any).updateComplete; }); await settled(p);
  assert.deepEqual(await p.locator('#group sp-field').evaluateAll(els => els.map(el => (el as any).disabled)), [false, true]);
  assert.deepEqual(await p.locator('#group sp-switch').evaluateAll(els => els.map(el => (el as any).disabled)), [false, true]);
  await p.close();
});

test('Danger sections and the footer use semantic roles in every Style, scheme and contrast', async () => {
  const p = await open(page(true));
  for (const style of ['Atlas', 'Selene', 'Helios', 'Ares']) for (const theme of ['Light', 'Dark', 'Light High Contrast', 'Dark High Contrast']) {
    await setAttrs(p, { style, ...themeAttrs(theme) }); const assign = { style, 'semantic-color': theme };
    const got = await p.evaluate(() => {
      const danger = getComputedStyle(document.querySelector('#danger')!.shadowRoot!.querySelector('.root')!);
      const footer = getComputedStyle(document.querySelector('#layout')!.shadowRoot!.querySelector('.footer')!);
      return { border: danger.borderTopColor, heading: getComputedStyle(document.querySelector('#danger')!.shadowRoot!.querySelector('.heading')!).color, footer: footer.backgroundColor };
    });
    assert.ok(close(parseColor(got.border), expectedColor(source, 'semantic-color.color.danger.border', assign)), `${style}/${theme} ${got.border}`);
    assert.ok(close(parseColor(got.heading), expectedColor(source, 'semantic-color.color.danger.text', assign)), `${style}/${theme} ${got.heading}`);
    assert.ok(close(parseColor(got.footer), expectedColor(source, 'semantic-color.color.surface.elevated', assign)), `${style}/${theme} ${got.footer}`);
  }
  await p.close();
});

test('The save bar stays hidden and out of the tab order until an edit, slides up, and hides after a reset', async () => {
  const p = await open(page(true));
  const state = () => p.locator('#layout').evaluate(async el => {
    const footer = el.shadowRoot!.querySelector<HTMLElement>('.footer')!;
    const animations = el.shadowRoot!.getAnimations().map(a => ({ prop: (a as CSSTransition).transitionProperty, duration: Number(a.effect!.getTiming().duration) }));
    await Promise.all(el.shadowRoot!.getAnimations().map(a => a.finished.catch(() => {})));
    const cs = getComputedStyle(footer);
    return { dirty: (el as any).dirty, inert: footer.inert, visibility: cs.visibility, opacity: cs.opacity, translate: cs.translate, animations };
  });
  let s = await state();
  assert.deepEqual([s.dirty, s.inert, s.visibility, s.animations.length], [false, true, 'hidden', 0], 'no entrance on first render');
  assert.equal(await p.getByRole('button', { name: 'Save' }).count(), 0, 'hidden bar is not exposed');
  await p.evaluate(() => { (window as any).changes = []; document.querySelector('#layout')!.addEventListener('sp-dirty-change', e => (window as any).changes.push((e as CustomEvent).detail.dirty)); });
  await p.getByRole('textbox', { name: 'Display name' }).press('End');
  await p.keyboard.type(' L');
  s = await state();
  assert.deepEqual([s.dirty, s.inert, s.visibility, s.opacity, s.translate], [true, false, 'visible', '1', '0px']);
  assert.ok(s.animations.some(a => a.prop === 'translate' && a.duration === 200), JSON.stringify(s.animations));
  assert.deepEqual(await p.evaluate(() => (window as any).changes), [true], 'one event for the first edit only');
  // Keyboard users reach the bar after the form.
  await p.getByRole('button', { name: 'Save' }).focus();
  await p.keyboard.press('Shift+Tab');
  assert.equal(await p.evaluate(() => document.activeElement?.textContent), 'Discard');
  await p.keyboard.press('Enter');
  s = await state();
  assert.deepEqual([s.dirty, s.inert, s.visibility], [false, true, 'hidden']);
  assert.ok(s.animations.some(a => a.prop === 'translate' && a.duration === 150), JSON.stringify(s.animations));
  assert.equal(await p.locator('sp-input').evaluate(el => (el as any).value), 'Ada', 'reset restored the value');
  assert.equal(await p.evaluate(() => { let el = document.activeElement; while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement; return el?.getAttribute('part'); }), 'root', 'focus moves to the layout, not the body');
  assert.deepEqual(await p.evaluate(() => (window as any).changes), [true, false]);
  // Reduced motion: opacity only.
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.locator('sp-switch').first().evaluate(el => (el as HTMLElement).click());
  s = await state();
  assert.equal(s.dirty, true); assert.equal(s.translate, 'none'); assert.ok(!s.animations.some(a => a.prop === 'translate'));
  await p.close();
});

test('Without save-bar the footer is always shown, and setting dirty to false marks a save', async () => {
  const p = await open(page(false));
  assert.equal(await p.getByRole('button', { name: 'Save' }).count(), 1);
  await p.locator('sp-switch').first().evaluate(el => (el as HTMLElement).click());
  assert.equal(await p.locator('#layout').evaluate(el => (el as any).dirty), true);
  await p.locator('#layout').evaluate(async el => { (el as any).dirty = false; await (el as any).updateComplete; });
  assert.equal(await p.locator('#layout').getAttribute('dirty'), null);
  assert.equal(await p.getByRole('button', { name: 'Save' }).count(), 1);
  await p.close();
});
