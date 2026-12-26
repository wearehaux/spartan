import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright-core';
import type { Server } from 'node:http';
import { readFileSync } from 'node:fs';
import { launch, startServer, setAttrs, themeAttrs, parseColor, expectedColor, close } from './harness';
import type { TokenSourceV2 } from '@spartan/token-tools/figma-tokens';

const source: TokenSourceV2 = JSON.parse(readFileSync('tokens/source.json', 'utf8'));
let browser: Browser, server: Server, base: string;
before(async () => { ({ server, base } = await startServer()); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });

const options = '<sp-combobox-item value="apple">Apple</sp-combobox-item><sp-combobox-item value="banana">Banana</sp-combobox-item><sp-combobox-item value="blueberry" keywords="bilberry">Blueberry</sp-combobox-item><sp-combobox-item value="grape" disabled>Grape</sp-combobox-item><sp-combobox-item value="pear">Pear</sp-combobox-item>';

const setMarkup = async (page: Page, markup: string) => {
  await page.evaluate(markup => {
    document.getElementById('storybook-root')!.hidden = true;
    let fixture = document.getElementById('combobox-test-root');
    if (!fixture) { fixture = document.createElement('div'); fixture.id = 'combobox-test-root'; fixture.style.padding = '16px'; document.body.append(fixture); }
    fixture.innerHTML = markup;
  }, markup);
  await page.locator('#c').evaluate(async el => { await (el as any).updateComplete; });
};
const open = async (markup = '<sp-combobox id="c" label="Fruit">' + options + '</sp-combobox>', reducedMotion: 'reduce' | 'no-preference' = 'reduce') => {
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  await page.emulateMedia({ reducedMotion });
  await page.goto(base + '/iframe.html?id=components-combobox--carriers&viewMode=story');
  await page.waitForFunction(() => !!document.querySelector('sp-combobox')?.shadowRoot?.querySelector('input[role=combobox]'));
  await page.waitForLoadState('networkidle');
  await setMarkup(page, markup);
  return page;
};
const value = (p: Page) => p.locator('#c').evaluate((el: any) => el.value);
const values = (p: Page) => p.locator('#c').evaluate((el: any) => el.values);
const isOpen = (p: Page) => p.locator('#c').evaluate((el: any) => el.open);
const active = (p: Page) => p.locator('#c').evaluate((el: any) => el.input.getAttribute('aria-activedescendant')?.replace(/^.*-option-/, '') ?? null);
const visibleOptions = (p: Page) => p.locator('#c').evaluate(el => [...el.shadowRoot!.querySelectorAll('ui-combobox-item')].filter(i => (i as HTMLElement).getBoundingClientRect().height > 0).map(i => i.getAttribute('value')));
const record = (p: Page) => p.locator('#c').evaluate(el => { (el as any).events = []; for (const n of ['input', 'change', 'sp-search']) el.addEventListener(n, () => (el as any).events.push(n)); });
const events = (p: Page) => p.locator('#c').evaluate(el => (el as any).events.filter((n: string) => n !== 'sp-search'));
const focusedInInput = (p: Page) => p.locator('#c').evaluate(el => el.shadowRoot!.activeElement === (el as any).input);
const popupVisible = (p: Page) => p.locator('#c').evaluate(el => { const pop = el.shadowRoot!.querySelector('.popup') as HTMLElement; const box = pop.getBoundingClientRect(); return pop.matches(':popover-open') && box.height > 0 && getComputedStyle(pop).visibility !== 'hidden'; });

test('typing filters and marks matches, arrows explore without committing, Enter commits once and keeps focus', async () => {
  const p = await open();
  await record(p);
  const input = p.getByRole('combobox', { name: 'Fruit', exact: true });
  await input.click();
  await p.keyboard.type('b');
  assert.equal(await isOpen(p), true);
  assert.equal(await popupVisible(p), true);
  assert.deepEqual(await visibleOptions(p), ['banana', 'blueberry']);
  assert.equal(await active(p), 'banana', 'the first match is highlighted while typing');
  assert.equal(await p.locator('#c ui-combobox-item[value=banana] mark').textContent(), 'B');
  await p.keyboard.press('ArrowDown');
  assert.equal(await active(p), 'blueberry');
  assert.equal(await value(p), '');
  await p.keyboard.press('Enter');
  assert.equal(await value(p), 'blueberry');
  assert.equal(await input.inputValue(), 'Blueberry');
  assert.equal(await isOpen(p), false);
  assert.deepEqual(await events(p), ['input', 'change']);
  assert.equal(await focusedInInput(p), true);
  // Keywords match without showing; disabled options are skipped.
  await input.fill('');
  await p.keyboard.type('bilb');
  assert.deepEqual(await visibleOptions(p), ['blueberry']);
  await p.keyboard.press('Escape');
  assert.equal(await isOpen(p), false);
  assert.equal(await p.locator('#c').evaluate(el => (el as any).events.includes('sp-search')), true);
  await p.close();
});

test('Escape closes and restores the chosen label; leaving after deleting the text clears; Tab moves on', async () => {
  const p = await open('<sp-combobox id="c" label="Fruit" value="pear">' + options + '</sp-combobox><button>After</button>');
  const input = p.getByRole('combobox', { name: 'Fruit' });
  assert.equal(await input.inputValue(), 'Pear');
  await input.click();
  await input.press('ControlOrMeta+a');
  await p.keyboard.type('app');
  assert.deepEqual(await visibleOptions(p), ['apple']);
  await p.keyboard.press('Escape');
  await p.keyboard.press('Escape');
  assert.equal(await input.inputValue(), 'Pear');
  assert.equal(await value(p), 'pear');
  await p.keyboard.press('ArrowDown');
  assert.equal(await isOpen(p), true);
  await p.keyboard.press('Tab');
  assert.equal(await isOpen(p), false);
  assert.equal(await p.getByRole('button', { name: 'After' }).evaluate(el => el === document.activeElement), true);
  await p.close();
});

test('pointer: the toggle opens, an option click chooses it, an outside press closes, disabled options ignore clicks', async () => {
  const p = await open('<sp-combobox id="c" label="Fruit" clearable>' + options + '</sp-combobox><p id="outside" style="margin-top:400px">Outside</p>');
  await record(p);
  await p.getByRole('button', { name: 'Show options' }).click();
  assert.equal(await isOpen(p), true);
  assert.equal(await popupVisible(p), true);
  await p.locator('#c ui-combobox-item[value=grape]').click({ force: true });
  assert.equal(await value(p), '');
  await p.locator('#c ui-combobox-item[value=banana]').click();
  assert.equal(await value(p), 'banana');
  assert.equal(await isOpen(p), false);
  assert.equal(await focusedInInput(p), true);
  await p.getByRole('button', { name: 'Show options' }).click();
  assert.equal(await isOpen(p), true);
  await p.mouse.click(5, 5);
  assert.equal(await isOpen(p), false);
  await p.getByRole('button', { name: 'Clear' }).click();
  assert.equal(await value(p), '');
  assert.equal(await p.getByRole('combobox', { name: 'Fruit' }).inputValue(), '');
  assert.deepEqual(await events(p), ['input', 'change', 'input', 'change']);
  assert.equal(await focusedInInput(p), true);
  await p.close();
});

test('multiple: Enter toggles chips and keeps the list open, Backspace removes the last chip without moving focus, chip buttons remove', async () => {
  const p = await open('<form><sp-combobox id="c" label="Fruits" name="fruit" multiple value="apple">' + options + '</sp-combobox></form>');
  await record(p);
  const chips = () => p.locator('#c').evaluate(el => [...el.shadowRoot!.querySelectorAll('ui-combobox-chip')].filter(c => (c as HTMLElement).getBoundingClientRect().width > 0).map(c => c.getAttribute('data-value')));
  assert.deepEqual(await chips(), ['apple']);
  const input = p.getByRole('combobox', { name: 'Fruits' });
  await input.click();
  await p.keyboard.type('pe');
  await p.keyboard.press('Enter');
  assert.deepEqual(await values(p), ['apple', 'pear']);
  assert.equal(await isOpen(p), true, 'the list stays open in multiple mode');
  assert.equal(await input.inputValue(), '');
  assert.deepEqual(await chips(), ['apple', 'pear']);
  assert.deepEqual(await p.locator('form').evaluate(f => [...new FormData(f as HTMLFormElement)]), [['fruit', 'apple'], ['fruit', 'pear']]);
  // Enter on a selected option toggles it off.
  await p.keyboard.type('app');
  await p.keyboard.press('Enter');
  assert.deepEqual(await values(p), ['pear']);
  await p.keyboard.press('Backspace');
  assert.deepEqual(await values(p), []);
  assert.deepEqual(await chips(), []);
  assert.equal(await focusedInInput(p), true, 'focus stays in the input after a keyboard removal');
  await p.keyboard.type('ban');
  await p.keyboard.press('Enter');
  await p.keyboard.type('blue');
  await p.keyboard.press('Enter');
  await p.keyboard.press('Escape');
  await p.locator('#c').getByRole('button', { name: 'Remove Banana' }).click();
  assert.deepEqual(await values(p), ['blueberry']);
  assert.deepEqual(await events(p), Array(6).fill(['input', 'change']).flat());
  await p.close();
});

test('multiple: max-selected disables the rest, reset restores the default chips silently', async () => {
  const p = await open('<form><sp-combobox id="c" label="Fruits" name="fruit" multiple max-selected="2" value="apple,pear">' + options + '</sp-combobox><button type="reset">Reset</button></form>');
  const input = p.getByRole('combobox', { name: 'Fruits' });
  await input.click();
  await p.keyboard.press('ArrowDown');
  assert.equal(await p.locator('#c ui-combobox-item[value=banana]').getAttribute('data-disabled'), '');
  await p.keyboard.press('Escape');
  await p.keyboard.press('Backspace');
  assert.deepEqual(await values(p), ['apple']);
  await record(p);
  await p.getByRole('button', { name: 'Reset' }).click();
  await p.waitForFunction(() => (document.querySelector('#c') as any).values.length === 2);
  assert.deepEqual(await values(p), ['apple', 'pear']);
  assert.deepEqual(await events(p), []);
  await p.close();
});

test('form: required blocks submit, reset restores the label, disabled fieldsets omit data, readonly never opens', async () => {
  const p = await open('<form><fieldset><sp-combobox id="c" label="Fruit" name="fruit" value="apple" required>' + options + '</sp-combobox></fieldset><button>Send</button><button type="reset">Reset</button></form>');
  await p.evaluate(() => { (window as any).sent = 0; document.querySelector('form')!.addEventListener('submit', e => { e.preventDefault(); (window as any).sent++; }); });
  const input = p.getByRole('combobox', { name: 'Fruit' });
  assert.deepEqual(await p.locator('form').evaluate(f => [...new FormData(f as HTMLFormElement)]), [['fruit', 'apple']]);
  await input.click();
  await p.getByRole('button', { name: 'Clear' }).count().then(n => assert.equal(n, 0));
  await input.press('ControlOrMeta+a');
  await input.press('Backspace');
  await p.keyboard.press('Tab');
  assert.equal(await value(p), '', 'deleting all the text clears a single choice');
  await p.getByRole('button', { name: 'Send' }).click();
  assert.equal(await p.evaluate(() => (window as any).sent), 0);
  assert.equal(await p.locator('#c').evaluate((el: any) => el.validity.valueMissing), true);
  assert.equal(await input.getAttribute('aria-invalid'), 'true');
  await p.getByRole('button', { name: 'Reset' }).click();
  await p.waitForFunction(() => (document.querySelector('#c') as any).value === 'apple');
  assert.equal(await input.inputValue(), 'Apple');
  await p.getByRole('button', { name: 'Send' }).click();
  assert.equal(await p.evaluate(() => (window as any).sent), 1);
  await p.locator('fieldset').evaluate(el => { (el as HTMLFieldSetElement).disabled = true; });
  await p.waitForFunction(() => (document.querySelector('#c') as any).input.disabled);
  assert.deepEqual(await p.locator('form').evaluate(f => [...new FormData(f as HTMLFormElement)]), []);
  await p.locator('fieldset').evaluate(el => { (el as HTMLFieldSetElement).disabled = false; });
  await p.locator('#c').evaluate(async (el: any) => { el.readOnly = true; await el.updateComplete; });
  await input.click();
  await p.keyboard.press('ArrowDown');
  await p.keyboard.type('b');
  assert.equal(await isOpen(p), false);
  assert.equal(await value(p), 'apple');
  await p.close();
});

test('async: sp-search reports typing, loading shows a visible status row, results replace items, empty shows when nothing matches', async () => {
  const p = await open('<sp-combobox id="c" label="Movie" filter="none"><span slot="empty">Nothing found</span></sp-combobox>');
  await p.locator('#c').evaluate(el => {
    el.addEventListener('sp-search', (e: any) => {
      const host = el as any;
      host.loading = true;
      (window as any).queries = [...((window as any).queries ?? []), e.detail.query];
      setTimeout(() => { host.items = e.detail.query === 'zz' ? [] : [{ value: 'a', label: 'Arrival' }, { value: 'b', label: 'Alien' }]; host.loading = false; }, 300);
    });
  });
  const input = p.getByRole('combobox', { name: 'Movie' });
  await input.click();
  await p.keyboard.type('a');
  assert.equal(await p.locator('#c').evaluate((el: any) => el.loading), true);
  const status = p.locator('#c ui-combobox-status');
  assert.equal(await status.isVisible(), true);
  assert.match(await status.textContent() ?? '', /Loading/);
  assert.equal(await p.locator('#c [part=empty]').isVisible(), false, 'empty hides while loading');
  await p.waitForFunction(() => !(document.querySelector('#c') as any).loading);
  assert.deepEqual(await visibleOptions(p), ['a', 'b'], 'filter none keeps server results');
  await p.keyboard.press('Enter');
  assert.equal(await value(p), 'a');
  await input.press('ControlOrMeta+a');
  await p.keyboard.type('zz');
  await p.waitForFunction(() => !(document.querySelector('#c') as any).loading && (document.querySelector('#c') as any).items.length === 0);
  await p.waitForTimeout(50);
  assert.equal(await p.locator('#c [part=empty]').isVisible(), true);
  assert.deepEqual(await p.evaluate(() => (window as any).queries), ['a', 'z', 'zz']);
  await p.close();
});

test('field and chip geometry hold across Styles, densities and sizes; System owns the highlighted option', async () => {
  const p = await open('<sp-combobox id="c" label="Fruit" multiple value="apple,pear">' + options + '</sp-combobox>');
  for (const style of ['Atlas', 'Selene', 'Helios', 'Ares'])
    for (const theme of ['Light', 'Dark', 'Light High Contrast', 'Dark High Contrast'])
      for (const density of ['Relaxed', 'Compact']) {
        await setAttrs(p, { style, density, primary: 'Purple', ...themeAttrs(theme) });
        for (const size of ['sm', 'base'])
          for (const multiple of [true, false]) {
            await p.locator('#c').evaluate(async (el: any, v) => { el.size = v.size; el.multiple = v.multiple; await el.updateComplete; }, { size, multiple });
            const v = await p.locator('#c').evaluate(el => { const field = el.shadowRoot!.querySelector('.field')!; const chip = el.shadowRoot!.querySelector('ui-combobox-chip'); return { height: field.getBoundingClientRect().height, radius: getComputedStyle(field).borderRadius, chip: chip ? chip.getBoundingClientRect().height : null }; });
            assert.equal(v.height, density === 'Relaxed' ? (size === 'sm' ? 32 : 40) : (size === 'sm' ? 28 : 32), `${style} ${theme} ${density} ${size} multiple=${multiple}`);
            assert.equal(v.radius, ({ Atlas: '8px', Selene: '12px', Helios: '9999px', Ares: '0px' } as Record<string, string>)[style]);
            if (multiple) assert.equal(v.chip, density === 'Relaxed' ? 24 : 20);
          }
        await p.locator('#c').evaluate(async (el: any) => { el.multiple = false; el.size = 'base'; await el.updateComplete; });
        const input = p.getByRole('combobox', { name: 'Fruit' });
        await input.focus();
        await p.keyboard.press('ArrowDown');
        await p.waitForFunction(() => !!(document.querySelector('#c') as any).shadowRoot.querySelector('ui-combobox-item[data-highlighted]'));
        const row = await p.locator('#c ui-combobox-item[data-highlighted]').evaluate(el => ({ bg: getComputedStyle(el).backgroundColor, fg: getComputedStyle(el).color, height: el.getBoundingClientRect().height }));
        const assign = { style, 'semantic-color': theme, primary: 'Purple', density };
        assert.ok(close(parseColor(row.bg), expectedColor(source, 'semantic-color.color.system.control.default', assign)), `${style} ${theme} highlight background`);
        assert.ok(close(parseColor(row.fg), expectedColor(source, 'semantic-color.color.system.control.foreground', assign)), `${style} ${theme} highlight text`);
        assert.equal(row.height, density === 'Relaxed' ? 32 : 28);
        await p.keyboard.press('Escape');
        await p.locator('#c').evaluate(async (el: any) => { el.multiple = true; el.values = ['apple', 'pear']; await el.updateComplete; });
      }
  await p.close();
});

test('targets reach 44px, RTL mirrors at 320px without overflow, forced colors keep the highlight distinct', async () => {
  const p = await open();
  await p.setViewportSize({ width: 320, height: 640 });
  await setMarkup(p, '<section dir="rtl" data-sp-mode-density="Compact"><sp-combobox id="c" label="A long fruit label that wraps on a narrow screen" multiple clearable value="apple,banana,blueberry,pear">' + options + '</sp-combobox></section>');
  const v = await p.locator('#c').evaluate(el => {
    const [toggleHit, removeHit, clearHit] = ['.toggle', '.chip-remove', '.clear'].map(selector => { const b = el.shadowRoot!.querySelector(selector)!; const r = b.getBoundingClientRect(); const s = getComputedStyle(b, '::after'); return Math.min(r.width - 2 * parseFloat(s.insetInlineStart), r.height - 2 * parseFloat(s.top)); });
    const field = el.shadowRoot!.querySelector('.field')!;
    const toggle = el.shadowRoot!.querySelector('.toggle')!;
    const chip = el.shadowRoot!.querySelector('ui-combobox-chip')!;
    return { overflow: document.documentElement.scrollWidth > innerWidth, dir: getComputedStyle(field).direction, toggleRight: toggle.getBoundingClientRect().left < chip.getBoundingClientRect().left, toggle: toggleHit, remove: removeHit, clear: clearHit, wraps: field.getBoundingClientRect().height > 40 };
  });
  assert.equal(v.overflow, false);
  assert.equal(v.dir, 'rtl');
  assert.equal(v.toggleRight, true, 'the toggle sits at the inline end, on the left in RTL');
  assert.ok(v.toggle >= 44 && v.remove >= 44 && v.clear >= 44, JSON.stringify(v));
  assert.equal(v.wraps, true, 'chips wrap onto more rows instead of overflowing');
  const input = p.getByRole('combobox', { name: 'A long fruit label that wraps on a narrow screen' });
  await input.focus();
  await p.emulateMedia({ forcedColors: 'active' });
  await p.keyboard.press('ArrowDown');
  await p.waitForFunction(() => !!(document.querySelector('#c') as any).shadowRoot.querySelector('ui-combobox-item[data-highlighted]'));
  const colors = await p.locator('#c ui-combobox-item[data-highlighted]').evaluate(el => [getComputedStyle(el).backgroundColor, getComputedStyle(el).color]);
  assert.notEqual(colors[0], colors[1]);
  await p.close();
});

test('motion: the popup enters from the field and exits faster, chips scale in, highlight never animates, reduced motion keeps fades only', async () => {
  const p = await open('<sp-combobox id="c" label="Fruit" multiple>' + options + '</sp-combobox>', 'no-preference');
  const css = () => p.locator('#c').evaluate(el => {
    const pop = el.shadowRoot!.querySelector('.popup')!;
    const item = el.shadowRoot!.querySelector('ui-combobox-item')!;
    return { popup: getComputedStyle(pop).transitionProperty, duration: getComputedStyle(pop).transitionDuration, origin: getComputedStyle(pop).transformOrigin, item: getComputedStyle(item).transitionDuration };
  });
  const normal = await css();
  assert.match(normal.popup, /opacity.*scale.*translate/);
  assert.equal(normal.duration.split(',')[0].trim(), '0.2s');
  assert.equal(normal.item, '0s', 'option highlight is instant');
  const input = p.getByRole('combobox', { name: 'Fruit' });
  await input.click();
  await p.keyboard.type('pe');
  // A chip starts smaller and transparent, then settles; sample it inside the 150ms enter.
  const sample = await p.evaluate(() => new Promise<{ start: string; end: string; opacity: string }>(resolve => {
    const host = document.querySelector('#c') as any;
    const observer = new MutationObserver(() => {
      const chip = host.shadowRoot.querySelector('ui-combobox-chip');
      if (!chip) return;
      observer.disconnect();
      requestAnimationFrame(() => { const s = getComputedStyle(chip); const mid = { scale: s.scale, opacity: s.opacity }; setTimeout(() => resolve({ start: mid.scale, opacity: mid.opacity, end: getComputedStyle(chip).scale }), 400); });
    });
    observer.observe(host.shadowRoot, { subtree: true, childList: true });
    host.shadowRoot.querySelector('input').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, composed: true, cancelable: true }));
  }));
  assert.ok(parseFloat(sample.start) < 1 || parseFloat(sample.opacity) < 1, JSON.stringify(sample));
  assert.ok(sample.end === 'none' || parseFloat(sample.end) === 1, JSON.stringify(sample));
  await p.keyboard.press('Escape');
  await p.emulateMedia({ reducedMotion: 'reduce' });
  const reduced = await css();
  assert.equal(reduced.popup, 'opacity');
  assert.equal(await p.locator('#c').evaluate(el => getComputedStyle(el.shadowRoot!.querySelector('ui-combobox-chip')!).transitionProperty), 'opacity');
  await p.close();
});

test('labels and descriptions reach the input, the listbox and chips are named, no page errors over repeated renders', async () => {
  const p = await open('<label for="c" id="ext">Favourite fruit</label><p id="hint">External hint</p><sp-combobox id="c" described-by="hint" description="Local hint" multiple value="apple">' + options + '</sp-combobox>');
  const errors: string[] = [];
  p.on('pageerror', e => errors.push(e.message));
  const input = p.getByRole('combobox', { name: 'Favourite fruit', exact: true });
  assert.equal(await input.count(), 1);
  await input.click();
  await p.keyboard.press('ArrowDown');
  const cdp = await p.context().newCDPSession(p);
  const tree = await cdp.send('Accessibility.getFullAXTree');
  const ax = tree.nodes.find(n => n.role?.value === 'combobox');
  assert.match(ax?.description?.value ?? '', /Local hint.*External hint/);
  assert.ok(tree.nodes.some(n => n.role?.value === 'listbox'));
  assert.ok(tree.nodes.some(n => n.role?.value === 'option' && n.name?.value === 'Banana'));
  assert.ok(tree.nodes.some(n => n.role?.value === 'button' && n.name?.value === 'Remove Apple'));
  for (let i = 0; i < 6; i++) await p.locator('#c').evaluate(async (el: any, i) => { el.error = 'Error ' + i; await el.updateComplete; }, i);
  await p.locator('#c sp-combobox-item[value=apple]').evaluate(el => { el.textContent = 'Green apple'; });
  await p.waitForTimeout(50);
  assert.equal(await p.locator('#c').evaluate(el => el.shadowRoot!.querySelector('ui-combobox-chip')!.getAttribute('aria-label')), 'Green apple');
  assert.deepEqual(errors, []);
  await p.close();
});

test('multiple: ArrowLeft moves into the chips, Backspace there removes the focused chip and focus lands at once', async () => {
  const p = await open('<sp-combobox id="c" label="Fruits" multiple value="apple,banana,pear">' + options + '</sp-combobox>');
  const input = p.getByRole('combobox', { name: 'Fruits' });
  await input.click();
  await p.keyboard.press('Escape');
  await p.keyboard.press('ArrowLeft');
  const focused = () => p.locator('#c').evaluate(el => { const a = el.shadowRoot!.activeElement; return a?.getAttribute('data-value') ?? a?.closest('ui-combobox-chip')?.getAttribute('data-value') ?? a?.localName ?? null; });
  assert.equal(await focused(), 'pear');
  await p.keyboard.press('ArrowLeft');
  assert.equal(await focused(), 'banana');
  await p.keyboard.press('Backspace');
  assert.deepEqual(await values(p), ['apple', 'pear']);
  // Focus moves synchronously to a neighbor or the input: never left on a removed node.
  const after = await focused();
  assert.ok(after === 'apple' || after === 'pear' || after === 'input', String(after));
  assert.equal(await p.locator('#c').evaluate(el => el.shadowRoot!.activeElement?.isConnected), true);
  await p.close();
});
