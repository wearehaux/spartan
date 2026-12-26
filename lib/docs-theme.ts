/**
 * Constants for the docs site theme. They live outside the client component so the root layout, a server component,
 * can use THEME_SCRIPT: an export of a 'use client' file reaches a server component as a reference, not as its value.
 */
export const STYLES = ['Atlas', 'Selene', 'Helios', 'Ares'] as const;
export const HUES = ['Blue', 'Purple', 'Orange', 'Sky'] as const;
export const DENSITIES = ['Relaxed', 'Compact'] as const;
export type SiteTheme = { style: (typeof STYLES)[number]; hue: (typeof HUES)[number]; density: (typeof DENSITIES)[number]; highContrast: boolean };

export const DEFAULTS: SiteTheme = { style: 'Atlas', hue: 'Blue', density: 'Relaxed', highContrast: false };
export const THEME_KEY = 'sp-docs-theme';

/** Runs in <head> before first paint. Plain JavaScript string: it cannot import anything. Keep it in step with apply(). */
export const THEME_SCRIPT = `(function(){try{var t=JSON.parse(localStorage.getItem('${THEME_KEY}')||'null');if(!t)return;var h=document.documentElement,a=function(k,v,ok){if(ok.indexOf(v)>-1)h.setAttribute(k,v)};a('data-sp-mode-style',t.style,${JSON.stringify(STYLES)});a('data-sp-mode-primary',t.hue,${JSON.stringify(HUES)});a('data-sp-mode-density',t.density,${JSON.stringify(DENSITIES)});if(t.highContrast)h.setAttribute('data-sp-mode-contrast','High')}catch(e){}})();`;

