import type { Page } from 'playwright-core';

// The focused element as a path through shadow roots, e.g. `sp-tabs#t > button[tab]"Account"`, so a test can
// assert where real Tab and arrow keys put focus without reaching into component internals.
export const focusPath = (page: Page) => page.evaluate(() => {
  let el: Element | null | undefined = document.activeElement;
  const path: string[] = [];
  while (el) {
    const role = el.getAttribute('role');
    const text = el.localName === 'button' ? `"${(el.textContent ?? '').replace(/\s+/g, ' ').trim()}"` : '';
    path.push(el.localName + (el.id && !el.id.startsWith('ui-sdk') ? `#${el.id}` : '') + (role ? `[${role}]` : '') + text);
    el = el.shadowRoot?.activeElement;
  }
  return path.join(' > ');
});

// The innermost focused element's accessible name text, for tests that care about which item holds focus.
export const focusLeaf = (page: Page) => page.evaluate(() => {
  let el: Element | null | undefined = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return { tag: el?.localName ?? '', role: el?.getAttribute('role') ?? '', name: el?.getAttribute('aria-label') ?? (el?.textContent ?? '').replace(/\s+/g, ' ').trim(), id: el?.id ?? '' };
});

export const press = async (page: Page, ...keys: string[]) => { for (const key of keys) await page.keyboard.press(key); };
