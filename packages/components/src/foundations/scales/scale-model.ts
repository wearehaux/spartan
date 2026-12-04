// The data behind Foundations / Typography and Foundations / Elevation. Role names and the metrics
// shown beside each specimen are read from the Git-authored token source (tokens/source.json), so the
// pages cannot drift from the contract. The specimens themselves read the live `--sp-*` variables,
// so they follow the Style, Theme, High contrast, Hue and Density toolbar controls.

import tokenSource from '../../../../../tokens/source.json';
import { resolveToken, type TokenSourceV2 } from '../../../../../lib/figma-tokens';

export const SOURCE = tokenSource as unknown as TokenSourceV2;

const FOUNDATION = 'semantic-foundation';

const unique = (values: string[]) => [...new Set(values)];
const rolesOf = (prefix: string) =>
  unique(SOURCE.tokens.filter(t => t.collection === FOUNDATION && t.name.startsWith(prefix)).map(t => t.name.split('/')[1]!));

/** Type roles in authored order, for example display, title, heading. */
export const TYPE_ROLES = rolesOf('type/');
/** Elevation roles in authored order: none, xs, sm, md, lg, overlay (the focus ring is separate). */
export const ELEVATION_ROLES = rolesOf('elevation/').filter(r => r !== 'focus');

const value = (key: string) => resolveToken(SOURCE, key);

export type TypeSpec = { role: string; size: number; lineHeight: number; weight: number; letterSpacing: string; family: string; cssVars: Record<'size' | 'line-height' | 'weight' | 'letter-spacing' | 'family', string> };

export const typeSpec = (role: string): TypeSpec => {
  const key = (prop: string) => `${FOUNDATION}.type.${role}.${prop}`;
  const cssVars = Object.fromEntries(['size', 'line-height', 'weight', 'letter-spacing', 'family'].map(p => [p, `--sp-type-${role}-${p}`])) as TypeSpec['cssVars'];
  return {
    role,
    size: value(key('size')) as number,
    lineHeight: value(key('line-height')) as number,
    weight: value(key('weight')) as number,
    letterSpacing: value(key('letter-spacing')) as string,
    family: value(key('family')) as string,
    cssVars,
  };
};

export type ElevationSpec = { role: string; contact: [number, number]; ambient: [number, number] };

/** Offset-y and blur of both layers, in px. Color comes from the live Semantic Color variables. */
export const elevationSpec = (role: string): ElevationSpec => {
  const px = (layer: string, prop: string) => value(`${FOUNDATION}.elevation.${role}.${layer}.${prop}`) as number;
  return { role, contact: [px('contact', 'offset-y'), px('contact', 'blur')], ambient: [px('ambient', 'offset-y'), px('ambient', 'blur')] };
};

export const focusSpec = () => ({ width: value(`${FOUNDATION}.elevation.focus.width`) as number, offset: value(`${FOUNDATION}.elevation.focus.offset`) as number });
