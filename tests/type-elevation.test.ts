import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveToken, type Rgba, type TokenSourceV2 } from '@spartan/token-tools/figma-tokens';
import { validateTokenOwnership } from '@spartan/token-tools/token-ownership';

const source = () => JSON.parse(readFileSync('tokens/source.json', 'utf8')) as TokenSourceV2;
const s = source();
const roles = ['display', 'title', 'heading', 'subheading', 'body-large', 'body', 'body-small', 'label', 'label-small', 'caption', 'code'];
const props = ['size', 'line-height', 'weight', 'letter-spacing', 'family'];
const levels = ['none', 'xs', 'sm', 'md', 'lg', 'overlay'];
const styles = ['Atlas', 'Selene', 'Helios', 'Ares'];
const schemes = ['Light', 'Dark', 'Light High Contrast', 'Dark High Contrast'];
const alpha = (v: unknown) => (v as { alpha: { opacity: number } }).alpha.opacity;

test('every type role defines size, line-height, weight, letter-spacing and family in Semantic Foundation', () => {
  for (const role of roles) for (const prop of props) {
    const t = s.tokens.find(x => x.key === `semantic-foundation.type.${role}.${prop}`);
    assert.ok(t, `${role}/${prop}`);
    assert.equal(t.collection, 'semantic-foundation');
    assert.ok('alias' in (t.values.Value as object), `${role}/${prop} aliases an existing role`);
  }
  assert.doesNotThrow(() => validateTokenOwnership(s));
});

test('type roles resolve to the intended scale and the existing density typography is unchanged', () => {
  const r = (role: string, prop: string) => resolveToken(s, `semantic-foundation.type.${role}.${prop}`);
  assert.deepEqual(['display', 'title', 'heading', 'subheading', 'body-large', 'body', 'body-small', 'label', 'label-small', 'caption'].map(x => r(x, 'size')), [36, 30, 24, 20, 16, 14, 12, 14, 12, 12]);
  assert.equal(r('code', 'family'), 'IBM Plex Mono');
  assert.equal(r('body', 'family'), 'Inter');
  assert.equal(r('heading', 'letter-spacing'), '-0.02em');
  assert.equal(r('label', 'weight'), 500);
  assert.deepEqual(['Relaxed', 'Compact'].map(density => resolveToken(s, 'density.density.control.font-size.base', { density })), [15, 14]);
  // Avatar initials alias the scale where the value is identical, with no change in value.
  for (const [n, size] of [['32', 12], ['40', 16], ['48', 16], ['64', 20]] as const) {
    assert.equal(resolveToken(s, `component.avatar.initials-font-size.${n}`), size);
  }
});

test('elevation roles have contact and ambient geometry, growing from none to overlay', () => {
  const blur = (role: string, layer: string) => resolveToken(s, `semantic-foundation.elevation.${role}.${layer}.blur`) as number;
  const y = (role: string, layer: string) => resolveToken(s, `semantic-foundation.elevation.${role}.${layer}.offset-y`) as number;
  for (const role of levels) for (const layer of ['contact', 'ambient']) { assert.equal(typeof y(role, layer), 'number'); assert.equal(typeof blur(role, layer), 'number'); }
  assert.deepEqual([y('none', 'contact'), blur('none', 'contact'), blur('none', 'ambient')], [0, 0, 0]);
  const total = (role: string) => blur(role, 'contact') + blur(role, 'ambient');
  for (let i = 1; i < levels.length; i++) assert.ok(total(levels[i]!) > total(levels[i - 1]!), `${levels[i]} is above ${levels[i - 1]}`);
  assert.equal(resolveToken(s, 'semantic-foundation.elevation.focus.width'), 2);
  assert.equal(resolveToken(s, 'semantic-foundation.elevation.focus.offset'), 4);
});

test('shadow colors follow scheme and contrast, and strengthen in high contrast', () => {
  for (const layer of ['contact', 'ambient']) {
    const at = (mode: string) => resolveToken(s, `semantic-color.color.shadow.elevation.${layer}`, { 'semantic-color': mode });
    // Normal contrast reuses the existing overlay shadow roles.
    for (const mode of ['Light', 'Dark']) assert.deepEqual(at(mode), resolveToken(s, `semantic-color.color.shadow.overlay.${layer}`, { 'semantic-color': mode }));
    assert.ok(alpha(at('Light High Contrast')) > alpha(at('Light')), `${layer} light high contrast`);
    assert.ok(alpha(at('Dark High Contrast')) > alpha(at('Dark')), `${layer} dark high contrast`);
  }
});

test('Style selects the elevation role per family and components consume it', () => {
  const geometry = (key: string, style: string) => resolveToken(s, key, { style }) as number;
  for (const family of ['field', 'surface', 'overlay']) for (const style of ['Atlas', 'Selene', 'Ares']) {
    assert.equal(geometry(`style.style.${family}.shadow-blur`, style), 0, `${family} ${style}`);
    assert.equal((resolveToken(s, `style.style.${family}.shadow`, { style }) as Rgba).a, 0, `${family} ${style} color`);
  }
  // Helios keeps the former Field (2/4) and Surface (4/16) recipes; popovers follow Surface.
  assert.deepEqual(['shadow-offset-y', 'shadow-blur'].map(p => geometry(`component.field.${p}`, 'Helios')), [2, 4]);
  assert.deepEqual(['shadow-offset-y', 'shadow-blur'].map(p => geometry(`component.surface.${p}`, 'Helios')), [4, 16]);
  assert.deepEqual(['shadow-offset-y', 'shadow-blur'].map(p => geometry(`component.popover.${p}`, 'Helios')), [4, 16]);
  assert.deepEqual(['shadow-offset-y', 'shadow-blur'].map(p => geometry(`component.dropdown-menu.${p}`, 'Helios')), [4, 16]);
  // Style does not reach back into Component and every Style mode is defined.
  for (const t of s.tokens.filter(x => x.collection === 'style' && x.key.includes('.overlay.'))) assert.deepEqual(Object.keys(t.values), styles);
  for (const mode of schemes) assert.ok(resolveToken(s, 'component.popover.shadow', { style: 'Helios', 'semantic-color': mode }));
});
