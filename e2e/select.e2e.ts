import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser } from 'playwright-core';
import type { Server } from 'node:http';
import { readFileSync } from 'node:fs';
import { launch, openCanvas, startServer, setAttrs, themeAttrs, parseColor, expectedColor, close } from './harness';
import type { TokenSourceV2 } from '@spartan/token-tools/figma-tokens';
const source: TokenSourceV2 = JSON.parse(readFileSync('tokens/source.json', 'utf8'));
let browser: Browser, server: Server, base: string;
before(async () => { ({ server, base } = await startServer()); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });
const setMarkup = async (page: import('playwright-core').Page, markup: string) => {
 await page.evaluate(markup => {
  document.getElementById('storybook-root')!.hidden=true;
  let fixture=document.getElementById('select-test-root');
  if(!fixture){fixture=document.createElement('div');fixture.id='select-test-root';document.body.append(fixture);}
  fixture.innerHTML=markup;
 },markup);
 await page.locator('#s').evaluate(async el=>{await (el as any).updateComplete;});
};
const options = '<sp-select-item value="apple">Apple</sp-select-item><sp-select-item value="banana">Banana</sp-select-item><sp-select-item value="blueberry">Blueberry</sp-select-item><sp-select-item value="grape" disabled>Grape</sp-select-item><sp-select-item value="pear">Pear</sp-select-item>';
const open = async (markup = '<sp-select id="s" label="Fruit" value="apple">' + options + '</sp-select>') => { const page = await browser.newPage(); page.setDefaultTimeout(5000); await page.goto(base + '/iframe.html?id=components-select--groups&viewMode=story'); await page.waitForFunction(() => !!document.querySelector('sp-select')?.shadowRoot?.querySelector('button')); await page.waitForLoadState('networkidle'); assert.ok(await page.evaluate(() => !!customElements.get('sp-select'))); await setMarkup(page, markup); return page; };
const isOpen = (page: any) => page.locator('#s').evaluate((el: any) => el.open);
// The popup fades and scales in from the trigger; measurements of an open popup wait for that to finish.
const settle = (page: any) => page.locator('#s').evaluate(async (el: any) => { await Promise.all(el.shadowRoot.getAnimations().map((a: Animation) => a.finished.catch(() => {}))); });
const current = (page: any) => page.locator('#s').evaluate((el: any) => el.value);
const active = (page: any) => page.locator('#s').evaluate((el: any) => el.trigger.ariaActiveDescendantElement?.value);
test('combobox explores without changing value, Escape cancels and Enter commits exactly once', async () => { const p = await open(); const trigger = p.getByRole('combobox', { name: 'Fruit', exact: true }); await p.locator('#s').evaluate(el => { (el as any).events = []; for (const name of ['input', 'change'])
    el.addEventListener(name, () => (el as any).events.push(name)); }); await trigger.focus(); await trigger.press('ArrowDown'); assert.equal(await isOpen(p), true); assert.equal(await active(p), 'apple'); await trigger.press('ArrowDown'); assert.equal(await active(p), 'banana'); assert.equal(await current(p), 'apple'); await trigger.press('Escape'); assert.equal(await isOpen(p), false); assert.equal(await current(p), 'apple'); await trigger.press('Enter'); await trigger.press('End'); assert.equal(await active(p), 'pear'); await trigger.press('Enter'); assert.equal(await current(p), 'pear'); assert.deepEqual(await p.locator('#s').evaluate(el => (el as any).events), ['input', 'change']); assert.equal(await trigger.evaluate(el => el === (el.getRootNode() as ShadowRoot).activeElement), true); await p.close(); });
test('Space, typeahead prefixes/repeated characters, Home and Tab follow single-select keyboard behavior', async () => { const p = await open('<sp-select id="s" label="Fruit">' + options + '</sp-select><button style="position:fixed;right:4px;bottom:4px">After</button>'); const t = p.getByRole('combobox', { name: 'Fruit' }); await t.focus(); await t.press('b'); assert.equal(await active(p), 'banana'); await t.press('b'); assert.equal(await active(p), 'blueberry'); await p.waitForTimeout(720); await t.press('b'); await t.press('l'); assert.equal(await active(p), 'blueberry'); await t.press('Tab'); assert.equal(await current(p), 'blueberry'); assert.equal(await p.getByRole('button', { name: 'After' }).evaluate(el => el === document.activeElement), true); await t.focus(); await t.press('Space'); await t.press('Home'); assert.equal(await active(p), 'apple'); await t.press('Space'); assert.equal(await current(p), 'apple'); await p.close(); });
test('pointer activation and canceling trigger/item clicks preserve one editing event pair', async () => { const p = await open(); await p.locator('#s').evaluate(el => { (el as any).events = []; for (const n of ['input', 'change'])
    el.addEventListener(n, () => (el as any).events.push(n)); }); const t = p.getByRole('combobox', { name: 'Fruit' }); await t.click(); await p.waitForTimeout(30); await p.locator('#s ui-select-item[value=banana]').click(); await p.waitForFunction(() => (document.querySelector('#s') as any).value === 'banana'); assert.deepEqual(await p.locator('#s').evaluate(el => (el as any).events), ['input', 'change']); await t.click(); await p.waitForTimeout(30); await p.locator('#s ui-select-item[value=banana]').click(); await p.waitForTimeout(30); assert.deepEqual(await p.locator('#s').evaluate(el => (el as any).events), ['input', 'change']); await p.locator('#s').evaluate(el => el.addEventListener('click', e => e.preventDefault())); await t.click(); await p.waitForTimeout(30); await p.waitForTimeout(30); assert.equal(await isOpen(p), false); await p.close(); });
test('current/default value, checked-only single form entry, reset and string restoration remain silent', async () => { const p = await open('<form><sp-select id="s" label="Fruit" name="fruit" value="apple">' + options + '</sp-select><button type="reset">Reset</button></form>'); const data = () => p.locator('form').evaluate(el => [...new FormData(el as HTMLFormElement)]); assert.deepEqual(await data(), [['fruit', 'apple']]); await p.locator('#s').evaluate(async (el) => { (el as any).events = 0; el.addEventListener('change', () => (el as any).events++); (el as any).value = 'banana'; await (el as any).updateComplete; }); assert.equal(await p.locator('#s').getAttribute('value'), 'apple'); assert.deepEqual(await data(), [['fruit', 'banana']]); await p.getByRole('button', { name: 'Reset' }).click(); assert.equal(await current(p), 'apple'); await p.locator('#s').evaluate(async (el) => { (el as any).formStateRestoreCallback('pear'); await (el as any).updateComplete; }); assert.deepEqual(await data(), [['fruit', 'pear']]); await p.locator('#s').evaluate(async (el) => { (el as any).value = 'missing'; await (el as any).updateComplete; }); assert.deepEqual(await data(), []); assert.equal(await p.locator('#s').evaluate(el => (el as any).events), 0); await p.close(); });
test('required/custom validity blocks submit, disabled fieldsets omit data and readonly suppresses opening', async () => { const p = await open('<form><fieldset><sp-select id="s" label="Fruit" name="fruit" required>' + options + '</sp-select></fieldset><button>Send</button></form>'); await p.evaluate(() => { (window as any).sent = 0; document.querySelector('form')!.addEventListener('submit', e => { e.preventDefault(); (window as any).sent++; }); }); await p.getByRole('button', { name: 'Send' }).click(); assert.equal(await p.evaluate(() => (window as any).sent), 0); assert.equal(await p.locator('#s').evaluate(el => (el as any).validity.valueMissing), true); await p.locator('#s').evaluate(async (el) => { (el as any).value = 'pear'; await (el as any).updateComplete; }); await p.getByRole('button', { name: 'Send' }).click(); assert.equal(await p.evaluate(() => (window as any).sent), 1); await p.locator('#s').evaluate(el => (el as any).setCustomValidity('Review this fruit')); await p.getByRole('button', { name: 'Send' }).click(); assert.equal(await p.evaluate(() => (window as any).sent), 1); await p.locator('fieldset').evaluate(el => (el as HTMLFieldSetElement).disabled = true); await p.waitForFunction(() => (document.querySelector('#s') as any).trigger.disabled); assert.deepEqual(await p.locator('form').evaluate(el => [...new FormData(el as HTMLFormElement)]), []); await p.locator('fieldset').evaluate(el => (el as HTMLFieldSetElement).disabled = false); await p.locator('#s').evaluate(async (el) => { (el as any).setCustomValidity(''); (el as any).readOnly = true; await (el as any).updateComplete; }); const t = p.getByRole('combobox', { name: 'Fruit' }); await t.click(); await p.waitForTimeout(30); await t.press('ArrowDown'); assert.equal(await isOpen(p), false); assert.deepEqual(await p.locator('form').evaluate(el => [...new FormData(el as HTMLFormElement)]), [['fruit', 'pear']]); await p.close(); });
test('item changes, hidden/inert groups, duplicate values and unavailable selected options stay safe', async () => { const p = await open('<form><sp-select id="s" label="Fruit" name="fruit"><sp-select-group id="g">' + options + '</sp-select-group></sp-select></form>'); await p.locator('#s').evaluate(async (el) => { (el as any).value = 'banana'; await (el as any).updateComplete; }); await p.locator('#s sp-select-item[value=banana]').evaluate(el => el.setAttribute('disabled', '')); await p.waitForTimeout(30); assert.deepEqual(await p.locator('form').evaluate(el => [...new FormData(el as HTMLFormElement)]), []); await p.getByRole('combobox', { name: 'Fruit' }).click(); await p.waitForTimeout(30); await p.getByRole('combobox', { name: 'Fruit' }).press('Home'); assert.equal(await active(p), 'apple'); await p.locator('#g').evaluate(el => el.setAttribute('inert', '')); await p.waitForTimeout(30); assert.equal(await active(p), undefined); await p.locator('#g').evaluate(el => el.removeAttribute('inert')); await p.getByRole('combobox', { name: 'Fruit' }).press('End'); assert.equal(await active(p), 'pear'); await p.locator('#s').evaluate(el => el.insertAdjacentHTML('beforeend', '<sp-select-item value="apple">Duplicate</sp-select-item>')); await p.waitForTimeout(30); assert.equal(await p.locator('#s').evaluate(el => (el as any).validity.customError), true); await p.locator('#s > [value=apple]').evaluate(el => el.remove()); await p.locator('#g').evaluate(el => (el as HTMLElement).hidden = true); await p.waitForTimeout(30); assert.equal(await active(p), undefined); await p.close(); });
test('groups and separators retain roles; slotted/external labels, descriptions and reassociation stay accessible', async () => { const p = await open('<label for="s" id="external">Delivery <span aria-hidden="true">Decoration</span></label><p id="hint">External hint</p><sp-select id="s" described-by="hint"><sp-select-group><sp-select-label>Nearby</sp-select-label><sp-select-item value="home">Home</sp-select-item></sp-select-group><sp-select-separator></sp-select-separator><sp-select-group label="Remote"><sp-select-item value="office">Office</sp-select-item></sp-select-group><span slot="description">Local hint</span></sp-select>'); let t = p.getByRole('combobox', { name: 'Delivery', exact: true }); await p.getByText('Delivery', { exact: false }).click(); assert.equal(await isOpen(p), false); await t.press('ArrowDown'); assert.equal(await p.locator('#s sp-select-group').count(),2); assert.equal(await p.locator('#s sp-select-separator').count(),1); const cdp = await p.context().newCDPSession(p); const tree = await cdp.send('Accessibility.getFullAXTree'); assert.ok(tree.nodes.some(n=>n.role?.value==='group'&&n.name?.value==='Nearby'));assert.ok(tree.nodes.some(n=>n.role?.value==='separator'));assert.ok(tree.nodes.some(n=>n.role?.value==='option'&&n.name?.value==='Home'));const ax = tree.nodes.find(n => n.role?.value === 'combobox' && n.name?.value?.trim() === 'Delivery'); assert.match(ax?.description?.value ?? '', /Local hint.*External hint/,JSON.stringify(tree.nodes.filter(n=>n.role?.value==='combobox').map(n=>({name:n.name,description:n.description})))); assert.ok(ax?.properties?.some(prop => prop.name === 'activedescendant' && prop.value.relatedNodes?.length), 'active option is connected in AX tree'); await t.press('Escape'); await p.locator('#external').evaluate(el => el.textContent = 'Updated delivery'); await p.waitForTimeout(30); t = p.getByRole('combobox', { name: 'Updated delivery', exact: true }); assert.equal(await t.count(), 1); await p.locator('#external').evaluate(el => el.remove()); await p.locator('#s').evaluate(el => el.insertAdjacentHTML('afterbegin', '<span slot="label">Slotted destination</span>')); await p.waitForTimeout(30); assert.equal(await p.getByRole('combobox', { name: 'Slotted destination', exact: true }).count(), 1); await p.close(); });
test('selected labels and description/error slots update over repeated renders without page errors', async () => { const p = await open('<sp-select id="s" label="Fruit" value="apple" description="Hint">' + options + '</sp-select>'); const errors: string[] = []; p.on('pageerror', e => errors.push(e.message)); await p.locator('#s sp-select-item[value=apple]').evaluate(async (el) => { (el as any).label = 'Renamed apple'; await (el as any).updateComplete; }); await p.waitForTimeout(30); assert.equal(await p.getByRole('combobox', { name: 'Fruit' }).textContent().then(s => s?.trim()), 'Renamed apple'); await p.locator('#s sp-select-item[value=apple]').evaluate(el => { (el as any).label = ''; el.textContent = 'Fresh apple'; }); await p.waitForTimeout(30); assert.match(await p.getByRole('combobox', { name: 'Fruit' }).textContent() ?? '', /Fresh apple/); for (let i = 0; i < 8; i++)
    await p.locator('#s').evaluate(async (el, i) => { (el as any).error = 'Error ' + i; await (el as any).updateComplete; }, i); const cdp = await p.context().newCDPSession(p); const tree = await cdp.send('Accessibility.getFullAXTree'); const ax = tree.nodes.find(n => n.role?.value === 'combobox'); assert.equal(ax?.description?.value, 'Hint Error 7'); assert.deepEqual(errors, []); await p.close(); });
test('scroll controls, PageUp/PageDown and active-descendant scrolling keep long lists reachable', async () => { const p = await open('<sp-select id="s" label="Timezone">' + Array.from({ length: 60 }, (_, i) => `<sp-select-item value="${i}">Timezone ${i}</sp-select-item>`).join('') + '</sp-select>'); const t = p.getByRole('combobox', { name: 'Timezone' }); await t.click(); await p.waitForTimeout(30); await t.press('End'); assert.equal(await active(p), '59'); assert.ok(await p.locator('#s').locator('.viewport').evaluate(el => el.scrollTop > 0)); await t.press('PageUp'); assert.equal(await active(p), '49'); await p.locator('#s').locator('.scroll.up').click(); await p.waitForTimeout(30); assert.ok(await p.locator('#s').locator('.viewport').evaluate(el => el.scrollTop < el.scrollHeight - el.clientHeight)); await t.press('Home'); assert.equal(await active(p), '0'); await p.waitForTimeout(40); await p.locator('#s').locator('.scroll:not(.up)').click(); await p.waitForTimeout(30); assert.ok(await p.locator('#s').locator('.viewport').evaluate(el => el.scrollTop > 0)); await t.press('Home'); await p.keyboard.type('Timezone 59'); assert.equal(await active(p),'59'); assert.ok(await p.locator('#s').locator('.viewport').evaluate(el=>el.scrollTop>0)); await t.press('Escape'); await p.close(); });
test('popup escapes clipping, flips at the viewport edge and repositions on resize and scroll', async () => { const p = await open('<div style="height:400px;display:flex;align-items:end;overflow:hidden"><sp-select id="s" label="Fruit">' + options + '</sp-select></div>'); await p.setViewportSize({ width: 390, height: 440 }); await p.getByRole('combobox', { name: 'Fruit' }).click(); await p.waitForTimeout(30); let box = await p.locator('#s').locator('.popup').boundingBox(); let trigger = await p.getByRole('combobox', { name: 'Fruit' }).boundingBox(); assert.ok(box && trigger && box.y + box.height <= trigger.y); assert.ok(box!.x >= 0 && box!.x + box!.width <= 390); await p.setViewportSize({ width: 320, height: 640 }); await p.waitForTimeout(30); box = await p.locator('#s').locator('.popup').boundingBox(); assert.ok(box && box.x + box.width <= 320); assert.equal(await p.locator('#s').locator('.popup').evaluate(el => el.matches(':popover-open')), true); await p.close(); });
test('all 128 theme combinations × three appearances × two sizes preserve Field geometry and System popup states', async () => {
    const p = await open();
    for (const style of ['Atlas', 'Selene', 'Helios', 'Ares'])
        for (const theme of ['Light', 'Dark', 'Light High Contrast', 'Dark High Contrast'])
            for (const primary of ['Blue', 'Purple', 'Orange', 'Sky'])
                for (const density of ['Relaxed', 'Compact']) {
                    await setAttrs(p, { style, primary, density, ...themeAttrs(theme) });
                    for (const appearance of ['default', 'outlined', 'filled'])
                        for (const size of ['sm', 'base']) {
                            await p.locator('#s').evaluate(async (el, v) => { (el as any).appearance = v.appearance; (el as any).size = v.size; await (el as any).updateComplete; }, { appearance, size });
                            const v = await p.locator('#s').evaluate(el => { const field = el.shadowRoot!.querySelector('.field')!, control = el.shadowRoot!.querySelector('.control')!; return { height: field.getBoundingClientRect().height, radius: getComputedStyle(field).borderRadius, font: getComputedStyle(control).fontSize }; });
                            assert.equal(v.height, density === 'Relaxed' ? (size === 'sm' ? 32 : 40) : (size === 'sm' ? 28 : 32));
                            assert.equal(v.radius, ({ Atlas: '8px', Selene: '12px', Helios: '9999px', Ares: '0px' })[style]);
                            assert.equal(v.font, density === 'Relaxed' ? (size === 'sm' ? '14px' : '15px') : (size === 'sm' ? '13px' : '14px'));
                        }
                    await p.getByRole('combobox', { name: 'Fruit' }).click(); await p.waitForTimeout(30); await settle(p);
                    const v = await p.locator('#s ui-select-item[value=apple]').evaluate(el => ({ bg: getComputedStyle(el).backgroundColor, fg: getComputedStyle(el).color, height: el.getBoundingClientRect().height }));
                    const assign = { style, 'semantic-color': theme, primary, density };
                    assert.ok(close(parseColor(v.bg), expectedColor(source, 'semantic-color.color.system.control.default', assign)));
                    assert.ok(close(parseColor(v.fg), expectedColor(source, 'semantic-color.color.system.control.foreground', assign)));
                    assert.equal(v.height, density === 'Relaxed' ? 32 : 28);
                    await p.getByRole('combobox', { name: 'Fruit' }).press('Escape');
                }
    await p.close();
});
test('clear, outside dismissal, readonly and synchronously disabled activation preserve current state rules', async () => { const p = await open('<sp-select id="s" label="Fruit" clearable value="apple">' + options + '</sp-select><button style="position:fixed;right:4px;bottom:4px">After</button>'); const t = p.getByRole('combobox', { name: 'Fruit' }); await t.click(); await p.waitForTimeout(30); await t.press('ArrowDown'); await p.getByRole('button', { name: 'Clear selection' }).click(); await p.waitForTimeout(30); assert.equal(await current(p), ''); assert.equal(await isOpen(p), false); await t.click(); await p.waitForTimeout(30); await t.press('End'); await p.getByRole('button', { name: 'After' }).click(); await p.waitForTimeout(30); assert.equal(await current(p), 'pear'); await p.locator('#s').evaluate(el => { (el as any).disabled = true; (el as HTMLElement).click(); }); assert.equal(await isOpen(p), false); await p.close(); });
test('nested overrides, RTL, forced colors and invalid focus remain legible at narrow widths', async () => { const p = await open(); for (const width of [320, 390]) {
    await p.setViewportSize({ width, height: 680 });
    await setMarkup(p, '<section data-sp-mode-style="Helios" data-sp-mode-color-scheme="Dark" data-sp-mode-contrast="High" data-sp-mode-primary="Purple" dir="rtl"><div data-sp-mode-style="Ares" data-sp-mode-density="Compact"><sp-select id="s" label="A long destination label that wraps" error="Review this setting" value="apple">' + options + '</sp-select></div></section>');
    const t = p.getByRole('combobox', { name: 'A long destination label that wraps' });
    await t.focus();
    await t.press('ArrowDown');
    const v = await p.locator('#s').evaluate(el => { const field = el.shadowRoot!.querySelector('.field')!; return { overflow: document.documentElement.scrollWidth > innerWidth, radius: getComputedStyle(field).borderRadius, dir: getComputedStyle(field).direction, ring: getComputedStyle(field, '::after').borderTopWidth }; });
    assert.deepEqual(v, { overflow: false, radius: '0px', dir: 'rtl', ring: '2px' });
    await t.press('Escape');
    await p.emulateMedia({ forcedColors: 'active' });
    await t.press('ArrowDown');
    const colors = await p.locator('#s ui-select-item[value=apple]').evaluate(el => [getComputedStyle(el).backgroundColor, getComputedStyle(el).color]);
    assert.notEqual(colors[0], colors[1]);
    await t.press('Escape');
    await p.emulateMedia({ forcedColors: 'none' });
} await p.close(); });
test('async options establish an active item and resize/reposition the popup without showing redundant scroll controls', async () => {
    const p = await open('<div style="height:400px;display:flex;align-items:end;overflow:hidden"><sp-select id="s" label="Fruit"></sp-select></div>');
    await p.setViewportSize({ width: 390, height: 440 });
    const t = p.getByRole('combobox', { name: 'Fruit' });
    await t.click(); await p.waitForTimeout(30);
    await p.locator('#s').evaluate(el => el.insertAdjacentHTML('beforeend', '<sp-select-item value="apple">Apple</sp-select-item><sp-select-item value="banana">Banana</sp-select-item>'));
    await p.waitForTimeout(50);
    assert.equal(await active(p), 'apple');
    assert.equal(await p.locator('#s').locator('.scroll.up').isVisible(), false);
    await t.press('Enter');
    assert.equal(await current(p), 'apple');
    await t.click(); await p.waitForTimeout(30);
    await p.locator('#s').evaluate(el => el.insertAdjacentHTML('beforeend', Array.from({ length: 30 }, (_, i) => `<sp-select-item value="${i}">Option ${i}</sp-select-item>`).join('')));
    await p.waitForTimeout(80);
    const box = await p.locator('#s').locator('.popup').boundingBox();
    assert.ok(box && box.y >= 0 && box.y + box.height <= 440);
    assert.equal(await p.locator('#s').locator('.scroll.up').isVisible(), true);
    await t.press('End');
    assert.equal(await active(p), '29');
    await t.press('Escape');
    await p.close();
});

test('canceled option selection, immediate disabled clicks and clear each retain one event contract',async()=>{
 const p=await open('<sp-select id="s" label="Fruit" clearable value="apple">'+options+'</sp-select>');const t=p.getByRole('combobox',{name:'Fruit'});await p.locator('#s').evaluate(el=>{(el as any).events=[];for(const n of ['input','change'])el.addEventListener(n,()=> (el as any).events.push(n));});await t.click();await p.waitForTimeout(30);await p.locator('#s ui-select-item[value=banana]').evaluate(el=>el.addEventListener('click',e=>e.preventDefault(),{once:true}));await p.locator('#s ui-select-item[value=banana]').click();await p.waitForTimeout(30);assert.equal(await current(p),'apple');assert.deepEqual(await p.locator('#s').evaluate(el=>(el as any).events),[]);await t.press('Escape');await p.getByRole('button',{name:'Clear selection'}).click();await p.waitForTimeout(30);assert.equal(await current(p),'');assert.deepEqual(await p.locator('#s').evaluate(el=>(el as any).events),['input','change']);await p.locator('#s').evaluate(el=>{(el as any).disabled=true;(el as HTMLElement).click();});assert.equal(await isOpen(p),false);await p.close();
});

test('dirty current state survives default changes and reconnect preserves state with safe popup cleanup',async()=>{
 const p=await open('<form><sp-select id="s" name="fruit" label="Fruit" value="apple">'+options+'</sp-select></form>');await p.locator('#s').evaluate(async el=>{(el as any).value='banana';el.setAttribute('value','pear');await (el as any).updateComplete;});assert.equal(await current(p),'banana');await p.locator('form').evaluate(el=>(el as HTMLFormElement).reset());assert.equal(await current(p),'pear');const t=p.getByRole('combobox',{name:'Fruit'});await t.click();await p.waitForTimeout(30);await p.locator('#s').evaluate(el=>{const parent=el.parentElement!;el.remove();parent.append(el);});await p.waitForTimeout(30);assert.equal(await isOpen(p),false);assert.equal(await current(p),'pear');await t.press('ArrowDown');assert.equal(await isOpen(p),true);await t.press('Escape');await p.close();
});

test('item descriptions, decorative icons and default slots expose precise accessible option names',async()=>{
 const p=await open('<sp-select id="s" label="Delivery"><sp-select-item value="home" description="Saved address"><span slot="start">Decoration</span>Home</sp-select-item><sp-select-item value="office">Office<span slot="description">Weekdays only</span></sp-select-item></sp-select>');const t=p.getByRole('combobox',{name:'Delivery'});await t.press('ArrowDown');const cdp=await p.context().newCDPSession(p);let tree=await cdp.send('Accessibility.getFullAXTree');const home=tree.nodes.find(n=>n.role?.value==='option'&&n.name?.value==='Home');assert.equal(home?.description?.value,'Saved address');const office=tree.nodes.find(n=>n.role?.value==='option'&&n.name?.value==='Office');assert.equal(office?.description?.value,'Weekdays only');await t.press('Escape');await p.close();
});

// ---- one shadow root: the item, group, label and separator elements are hidden data carriers ----

test('carriers render nothing: item, group, label and separator elements are hidden, and options exist only inside the shadow root', async () => {
 const p = await open('<sp-select id="s" label="Fruit" value="apple"><sp-select-group label="Fresh"><sp-select-item value="apple">Apple</sp-select-item><sp-select-label>Soft</sp-select-label><sp-select-item value="banana">Banana</sp-select-item></sp-select-group><sp-select-separator></sp-select-separator><sp-select-item value="pear">Pear</sp-select-item></sp-select>');
 const carriers = await p.locator('#s').evaluate(el => [...el.querySelectorAll('sp-select-item, sp-select-group, sp-select-label, sp-select-separator')].map(c => ({ tag: c.localName, display: getComputedStyle(c).display, rects: c.getClientRects().length })));
 assert.equal(carriers.length, 6);
 for (const c of carriers) { assert.equal(c.display, 'none', c.tag); assert.equal(c.rects, 0, c.tag); }
 // Page CSS cannot reveal a carrier.
 await p.addStyleTag({ content: 'sp-select-item, sp-select-group, sp-select-separator { display: block }' });
 assert.equal(await p.locator('#s sp-select-item').first().evaluate(el => getComputedStyle(el).display), 'none');
 // Closed, only the field is visible.
 const closed = await p.locator('#s').evaluate(el => ({ text: (el as HTMLElement).innerText.replace(/\s+/g, ' ').trim(), options: el.shadowRoot!.querySelectorAll('ui-select-item').length, popup: el.shadowRoot!.querySelector('.popup')!.matches(':popover-open') }));
 assert.equal(closed.popup, false);
 assert.doesNotMatch(closed.text, /Banana|Pear/);
 assert.equal(closed.options, 3);
 await p.getByRole('combobox', { name: 'Fruit' }).press('ArrowDown');
 for (const name of ['Apple', 'Banana', 'Pear']) { const box = await p.getByRole('option', { name, exact: true }).boundingBox(); assert.ok(box && box.width > 0 && box.height > 0, name); }
 assert.equal(await p.getByRole('option').count(), 3);
 // Every rendered option lives in the shadow root, never in the light DOM.
 assert.equal(await p.locator('#s').evaluate(el => el.querySelectorAll('ui-select-item, [role=option]').length), 0);
 assert.equal(await p.locator('#s').evaluate(el => el.shadowRoot!.querySelectorAll('ui-select-group').length), 1);
 await p.close();
});

test('items data and named slots: groups, separators, disabled, descriptions and start icons render, and the data wins over children', async () => {
 const p = await open('<sp-select id="s" label="Plan" value="pro"><span slot="start-free">F</span><span slot="description-pro">Rich <b>pro</b> text</span><sp-select-item value="child">Child</sp-select-item></sp-select>');
 const errors: string[] = []; p.on('pageerror', e => errors.push(e.message));
 await p.locator('#s').evaluate(async el => { (el as any).items = [{ value: 'free', label: 'Free', description: 'For one' }, { value: 'pro', label: 'Pro' }, { type: 'separator' }, { type: 'group', label: 'Sales', items: [{ value: 'ent', label: 'Enterprise' }, { value: 'edu', label: 'Education', disabled: true }, { value: '', label: 'Broken' }, { value: 'ent', label: 'Duplicate' }] }]; await (el as any).updateComplete; });
 await p.waitForTimeout(30);
 const t = p.getByRole('combobox', { name: 'Plan' });
 assert.match(await t.textContent() ?? '', /Pro/);
 await t.press('ArrowDown');
 assert.deepEqual(await p.locator('#s').evaluate(el => [...el.shadowRoot!.querySelectorAll('ui-select-item')].map(i => i.getAttribute('value'))), ['free', 'pro', 'ent', 'edu']);
 assert.equal(await p.locator('#s').evaluate(el => (el as any).validity.customError), true, 'empty and duplicate values are a configuration error');
 const info = await p.locator('#s').evaluate(el => { const free = el.shadowRoot!.querySelector('ui-select-item[value=free]')!, pro = el.shadowRoot!.querySelector('ui-select-item[value=pro]')!, edu = el.shadowRoot!.querySelector('ui-select-item[value=edu]')!; const start = free.querySelector('[part=item-start]') as HTMLElement; const rich = pro.querySelector('[part=item-description]') as HTMLElement; return { startVisible: !start.hidden && start.getBoundingClientRect().width > 0, startText: (start.querySelector('slot') as HTMLSlotElement).assignedNodes()[0]?.textContent, richVisible: !rich.hidden, richText: (rich.querySelector('slot') as HTMLSlotElement).assignedNodes()[0]?.textContent, disabled: edu.hasAttribute('data-disabled'), selected: pro.hasAttribute('data-selected'), freeDescription: free.getAttribute('aria-description') }; });
 assert.deepEqual(info, { startVisible: true, startText: 'F', richVisible: true, richText: 'Rich pro text', disabled: true, selected: true, freeDescription: 'For one' });
 const cdp = await p.context().newCDPSession(p); const tree = await cdp.send('Accessibility.getFullAXTree');
 const free = tree.nodes.find(n => n.role?.value === 'option' && n.name?.value === 'Free'); assert.equal(free?.description?.value, 'For one');
 const pro = tree.nodes.find(n => n.role?.value === 'option' && n.name?.value === 'Pro'); assert.equal(pro?.description?.value, 'Rich pro text');
 assert.ok(tree.nodes.some(n => n.role?.value === 'group' && n.name?.value === 'Sales'));
 await t.press('End'); assert.equal(await active(p), 'ent'); await t.press('Enter'); assert.equal(await current(p), 'ent');
 assert.deepEqual(errors, []);
 await p.close();
});

test('carrier icons are cloned into the option, comment markers do not leak into labels, and carrier edits update an open list', async () => {
 const p = await open('<sp-select id="s" label="Place" value="home"><sp-select-item value="home"><span slot="start">H</span>Home</sp-select-item><sp-select-item value="work" description="Weekdays">Work</sp-select-item></sp-select>');
 const t = p.getByRole('combobox', { name: 'Place' });
 await p.locator('#s sp-select-item[value=work]').evaluate(el => { el.append(document.createComment('lit marker')); el.prepend(document.createComment('lit marker')); });
 await p.waitForTimeout(30);
 await t.press('ArrowDown');
 assert.equal(await p.locator('#s ui-select-item[value=home] [part=item-start]').evaluate(el => ({ text: el.textContent!.trim(), hidden: (el as HTMLElement).hidden, aria: el.getAttribute('aria-hidden') })).then(v => JSON.stringify(v)), JSON.stringify({ text: 'H', hidden: false, aria: 'true' }));
 assert.equal(await p.locator('#s').evaluate(el => (el.querySelector('sp-select-item[value=home] [slot=start]') as HTMLElement).isConnected), true, 'the original icon stays in the carrier');
 assert.equal(await p.locator('#s ui-select-item[value=work]').getAttribute('aria-label'), 'Work');
 // Edit while open: add, rename, disable and remove carriers.
 await p.locator('#s').evaluate(el => el.insertAdjacentHTML('beforeend', '<sp-select-item value="gym">Gym</sp-select-item>'));
 await p.waitForTimeout(30);
 assert.equal(await p.locator('#s ui-select-item').count(), 3);
 await p.locator('#s sp-select-item[value=work]').evaluate(el => { (el as any).label = 'Office'; el.setAttribute('disabled', ''); });
 await p.waitForTimeout(30);
 assert.equal(await p.locator('#s ui-select-item[value=work]').evaluate(el => ({ text: el.querySelector('[part=item-label]')!.textContent, disabled: el.hasAttribute('data-disabled') })).then(v => JSON.stringify(v)), JSON.stringify({ text: 'Office', disabled: true }));
 await t.press('ArrowDown'); assert.equal(await active(p), 'gym');
 await p.locator('#s sp-select-item[value=gym]').evaluate(el => el.remove());
 await p.waitForTimeout(30);
 assert.equal(await p.locator('#s ui-select-item').count(), 2);
 assert.equal(await isOpen(p), true);
 await t.press('Escape'); await p.close();
});

test('closed Page Up and Page Down open the list, open Page Down moves ten options, and open and show() follow the property', async () => {
 const p = await open('<sp-select id="s" label="Number">' + Array.from({ length: 30 }, (_, i) => `<sp-select-item value="${i}">Number ${i}</sp-select-item>`).join('') + '</sp-select>');
 const t = p.getByRole('combobox', { name: 'Number' });
 await t.focus(); await t.press('PageDown'); await p.waitForTimeout(30);
 assert.equal(await isOpen(p), true); assert.equal(await active(p), '0'); assert.equal(await current(p), '');
 await t.press('PageDown'); assert.equal(await active(p), '10'); await t.press('PageDown'); await t.press('PageDown'); assert.equal(await active(p), '29', 'stops at the last option');
 await t.press('PageUp'); assert.equal(await active(p), '19'); assert.equal(await current(p), '');
 await t.press('Escape'); assert.equal(await isOpen(p), false);
 await p.locator('#s').evaluate(el => ((el as any).open = true)); await p.waitForTimeout(50); assert.equal(await p.locator('#s').evaluate(el => el.shadowRoot!.querySelector('.popup')!.matches(':popover-open')), true);
 await p.locator('#s').evaluate(el => (el as any).hide()); await p.waitForTimeout(50); assert.equal(await isOpen(p), false);
 await p.locator('#s').evaluate(el => (el as any).show()); await p.waitForTimeout(50); assert.equal(await isOpen(p), true);
 assert.equal(await t.evaluate(el => el === (el.getRootNode() as ShadowRoot).activeElement), true, 'show() focuses the trigger');
 await p.close();
});

test('a pointer choice returns focus to the trigger and emits one input and one change; the trigger never gives up focus to the list', async () => {
 const p = await open();
 await p.locator('#s').evaluate(el => { (el as any).events = []; for (const n of ['input', 'change']) el.addEventListener(n, () => (el as any).events.push(n)); });
 const t = p.getByRole('combobox', { name: 'Fruit' });
 await t.click(); await p.waitForTimeout(30);
 assert.equal(await t.evaluate(el => el === (el.getRootNode() as ShadowRoot).activeElement), true);
 await p.locator('#s ui-select-item[value=pear]').click(); await p.waitForFunction(() => (document.querySelector('#s') as any).value === 'pear');
 assert.equal(await t.evaluate(el => el === (el.getRootNode() as ShadowRoot).activeElement), true);
 assert.equal(await isOpen(p), false);
 assert.deepEqual(await p.locator('#s').evaluate(el => (el as any).events), ['input', 'change']);
 // Enter opens with focus still on the trigger, so the keys that follow reach it.
 await t.press('Enter'); assert.equal(await t.evaluate(el => el === (el.getRootNode() as ShadowRoot).activeElement), true); assert.equal(await active(p), 'pear');
 await t.press('Escape'); await p.close();
});

test('side and align place the popup against the trigger, ui-sdk marks the selected option, and invalid sets aria-invalid on the trigger', async () => {
 const p = await open('<div style="padding:260px 40px 0"><sp-select id="s" label="Fruit" side="top" align="end" value="pear" style="inline-size:200px">' + options + '</sp-select></div>');
 const t = p.getByRole('combobox', { name: 'Fruit' });
 assert.equal(await t.getAttribute('aria-invalid'), null);
 await t.click(); await p.waitForTimeout(80);
 const box = await p.locator('#s').locator('.popup').boundingBox(), trigger = await t.boundingBox();
 assert.ok(box && trigger && box.y + box.height <= trigger.y + 0.5, 'side="top" opens above the trigger');
 await p.locator('#s').evaluate(async el => { (el as any).align = 'start'; await (el as any).updateComplete; });
 assert.equal(await p.locator('#s ui-select-item[value=pear]').evaluate(el => el.hasAttribute('data-selected')), true);
 assert.equal(await p.locator('#s ui-select-item[value=apple]').evaluate(el => el.hasAttribute('data-selected')), false);
 await t.press('Escape');
 await p.locator('#s').evaluate(async el => { (el as any).invalid = true; await (el as any).updateComplete; });
 assert.equal(await t.getAttribute('aria-invalid'), 'true');
 await t.press('ArrowDown'); assert.equal(await t.getAttribute('aria-invalid'), 'true', 'stays after ui-sdk renders the open state'); await t.press('Escape');
 await p.close();
});
