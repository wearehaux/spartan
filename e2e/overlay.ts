// Shared helpers for the overlay e2e files (dialog, drawer, popover, tooltip, hover card, toast).
import { readFileSync } from 'node:fs';
import type { Locator } from 'playwright-core';
import { resolveToken, type TokenSourceV2 } from '@spartan/token-tools/figma-tokens';

const source: TokenSourceV2 = JSON.parse(readFileSync('tokens/source.json', 'utf8'));
export const STYLES = ['Atlas', 'Selene', 'Helios', 'Ares'] as const;
// The corner radius a Style gives a surface (dialog, drawer, popover, hover card, toast) or a selection-sized
// element (tooltip), from the authored tokens so the test follows the contract instead of a copy of it.
export const surfaceRadius = (style: string) => `${resolveToken(source, 'style.style.surface.radius', { style })}px`;
export const selectionRadius = (style: string) => `${resolveToken(source, 'style.style.selection.radius', { style })}px`;

export type Look = { radius: string; border: string; shadowed: boolean; background: string };
// What a surface looks like: corner, border width, whether any shadow layer is visible, and the fill. `inner`
// is a selector inside the host's shadow root, or empty for the host itself.
export const look = (host: Locator, inner = ''): Promise<Look> => host.evaluate((el, inner) => {
  const node = (inner ? el.shadowRoot!.querySelector(inner) : el)!, s = getComputedStyle(node);
  const layers = s.boxShadow === 'none' ? [] : s.boxShadow.match(/(?:rgba?|color)\([^)]*\)/g) ?? [];
  const shadowed = layers.some(c => { const n = (c.match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number); return c.startsWith('color(') ? (n[3] ?? 1) > 0 : (n[3] ?? 1) > 0; });
  return { radius: s.borderTopLeftRadius, border: s.borderTopWidth, shadowed, background: s.backgroundColor };
}, inner);

// Prepares a test page. tsx compiles with keepNames, which wraps every named arrow in a page-side `__name(...)`
// call that the page does not have, so define it before running callbacks that declare local functions. Waits
// are bounded at 8 seconds so a real failure reports quickly instead of after Playwright's 30 second default.
export const prep = async (page: import('playwright-core').Page) => { page.setDefaultTimeout(8000); await page.evaluate('globalThis.__name = f => f'); };

// The accessible names Chrome itself computes for every node of a role, read from its accessibility tree over CDP.
// Playwright's own name computation does not follow an aria-labelledby that points at a hidden or slotted title.
export const axNames = async (page: import('playwright-core').Page, role: string): Promise<string[]> => {
  const cdp = await page.context().newCDPSession(page);
  try {
    await cdp.send('Accessibility.enable');
    const { nodes } = await cdp.send('Accessibility.getFullAXTree') as { nodes: { role?: { value: string }; ignored?: boolean; name?: { value: string } }[] };
    return nodes.filter(n => n.role?.value === role && !n.ignored).map(n => n.name?.value ?? '');
  } finally { await cdp.detach(); }
};

// The corner radius a Style gives a button-shaped control (links in a breadcrumb or pagination, stepper
// indicators) and a field-shaped one (progress and meter tracks, before they clamp to the track height).
export const buttonRadius = (style: string) => `${resolveToken(source, 'style.style.button.radius', { style })}px`;
export const fieldRadius = (style: string) => `${resolveToken(source, 'style.style.field.radius', { style })}px`;
