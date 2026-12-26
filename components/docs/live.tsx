'use client';

import { useEffect, useRef, useState, type ComponentProps } from 'react';

// The component library registers every sp-* element. It is loaded once, in the browser only.
let library: Promise<unknown> | undefined;
export const loadLibrary = () => (library ??= import('@iroshandezilva/spartan-components'));

export function useLibrary() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    loadLibrary().then(() => live && setReady(true));
    return () => void (live = false);
  }, []);
  return ready;
}

export type PreviewState = 'hover' | 'active' | 'focus-visible';

/**
 * Shows an interaction state on a real component, for documentation only. It copies the element's own shadow styles and
 * lets a class stand in for the pseudo-class, so what you see is the component's own hover, pressed or focus style.
 */
export async function showState(host: Element, state: PreviewState | null) {
  await (host as Element & { updateComplete?: Promise<unknown> }).updateComplete;
  const root = host.shadowRoot;
  const target = root?.querySelector('button, input, a');
  if (!root || !target) return;
  target.classList.remove('sp-docs-hover', 'sp-docs-active', 'sp-docs-focus-visible');
  if (!state) return;
  const mark = '--sp-docs-states';
  if (!root.adoptedStyleSheets.some(s => s.cssRules[0]?.cssText.includes(mark))) {
    const css = root.adoptedStyleSheets.flatMap(s => [...s.cssRules].map(r => r.cssText)).join('\n');
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(`:host { ${mark}: 1 }\n${css.replace(/:(hover|active|focus-visible)/g, '.sp-docs-$1')}`);
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
  }
  target.classList.add(`sp-docs-${state}`);
}

/**
 * Real components inside a page: tables, guidelines and anatomy. Loads the library and shows the content once it is
 * registered. An element with `data-state="hover"`, `active` or `focus-visible` is shown in that state.
 */
export function Live({ className = '', ...props }: ComponentProps<'div'>) {
  const ref = useRef<HTMLDivElement>(null);
  const ready = useLibrary();
  useEffect(() => {
    if (ready) ref.current?.querySelectorAll<HTMLElement>('[data-state]').forEach(el => void showState(el, el.dataset.state as PreviewState));
  }, [ready]);
  return <div {...props} ref={ref} className={`sp-live not-prose ${className}`} data-ready={ready ? '' : undefined} />;
}
